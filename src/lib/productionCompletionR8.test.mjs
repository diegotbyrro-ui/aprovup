import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const root = process.env.APROVUP_R8_ROOT || process.cwd();
const source = readFileSync(resolve(root, 'src/lib/productionCompletionR8.ts'), 'utf8');
const transpiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const moduleInstance = { exports: {} };
new Function('module', 'exports', transpiled)(moduleInstance, moduleInstance.exports);
const { isProductionCompleted, isProductionOverdue } = moduleInstance.exports;

const now = new Date('2026-11-23T12:00:00Z');
const base = {
  status: 'APROVADO',
  productionDeadline: '2026-10-16T12:00:00Z',
  plannedDate: '2026-10-20T12:00:00Z',
};

test('R8: APROVADO sozinho nao comprova producao entregue', () => {
  assert.equal(isProductionCompleted(base), false);
  assert.equal(isProductionOverdue(base, now), true);
});

test('R8: Social Media marcou PUBLICADO_MANUALMENTE', () => {
  assert.equal(isProductionOverdue({ ...base, status: 'PUBLICADO_MANUALMENTE' }, now), false);
});

test('R8: Diretoria marcou PUBLICADO', () => {
  assert.equal(isProductionOverdue({ ...base, status: 'PUBLICADO' }, now), false);
});

test('R8: Instagram confirmou publicacao, mesmo com status principal APROVADO', () => {
  assert.equal(isProductionOverdue({ ...base, instagramPublication: { status: 'PUBLICADO' } }, now), false);
});

test('R8: Story confirmou publicacao, mesmo com status principal APROVADO', () => {
  assert.equal(isProductionOverdue({ ...base, instagramStoryPublication: { status: 'PUBLICADO' } }, now), false);
});

test('R8: video publicado em YouTube comprova producao concluida', () => {
  assert.equal(isProductionOverdue({ ...base, socialPublications: [{ status: 'PUBLICADO', selected: true }] }, now), false);
});

test('R8: uma plataforma publicada basta para encerrar atraso de producao', () => {
  assert.equal(isProductionOverdue({ ...base, socialPublications: [{ status: 'PUBLICADO', selected: true }, { status: 'ERRO', selected: true }] }, now), false);
});

test('R8: agendado, processando, aprovado e selecionado NAO comprovam publicacao', () => {
  for (const status of ['AGENDADO', 'PUBLICANDO', 'PROCESSANDO', 'SELECIONADO', 'APROVADO', 'ERRO']) {
    assert.equal(isProductionOverdue({ ...base, socialPublications: [{ status, selected: true }] }, now), true, status);
  }
});

test('R8: entrega a analise de Design/Audiovisual encerra atraso de producao', () => {
  for (const status of ['DESIGN_ANALISE', 'FILMMAKER_ANALISE', 'ENVIADO_CLIENTE', 'PRONTO_PARA_POSTAR']) {
    assert.equal(isProductionOverdue({ ...base, status }, now), false, status);
  }
});

test('R8: prazo editorial vencido, sem prazo de producao, nao gera atraso no setor', () => {
  assert.equal(isProductionOverdue({ ...base, productionDeadline: null }, now), false);
});

test('R8: prazo de producao futuro nao gera atraso', () => {
  assert.equal(isProductionOverdue({ ...base, productionDeadline: '2026-12-01T12:00:00Z' }, now), false);
});

test('R8: prazo invalido nao gera atraso', () => {
  assert.equal(isProductionOverdue({ ...base, productionDeadline: 'data-invalida' }, now), false);
});

test('R8: auditoria estatica de Design e Audiovisual - mesmo criterio de atrasos', () => {
  for (const area of ['design', 'filmmaker']) {
    const page = readFileSync(resolve(root, `src/app/(dashboard)/${area}/page.tsx`), 'utf8');
    assert.match(page, /isProductionOverdue\(content\)/);
    assert.match(page, /const overdueContents = allContents\.filter\(\(content\) => isLate\(content\)\)/);
    assert.match(page, /instagramPublication:\s*\{\s*select:\s*\{\s*status:\s*true\s*\}\s*\}/);
    assert.match(page, /instagramStoryPublication:\s*\{\s*select:\s*\{\s*status:\s*true\s*\}\s*\}/);
    assert.match(page, /socialPublications:\s*\{\s*select:\s*\{\s*status:\s*true,\s*selected:\s*true\s*\}\s*\}/);
  }
});
