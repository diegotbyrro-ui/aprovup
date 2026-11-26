import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.env.APROVUP_R9_ROOT || process.cwd();
const page = fs.readFileSync(path.join(root, 'src/app/(dashboard)/pronto-para-postar/page.tsx'), 'utf8');
const selector = fs.readFileSync(path.join(root, 'src/app/(dashboard)/pronto-para-postar/MultiPlatformSelector.tsx'), 'utf8');
const oauth = fs.readFileSync(path.join(root, 'src/lib/socialOAuth.ts'), 'utf8');

test('R9: o cabecalho da central e compacto', () => {
 assert.match(page, /Revise o conteúdo, selecione as redes e publique/);
 assert.doesNotMatch(page, /Tudo que a Social Media precisa para publicar/);
});
test('R9: cada demanda tem abertura manual e titulo visivel', () => {
 assert.match(page, /<details key=\{content\.id\}/);
 assert.match(page, /<summary className="flex cursor-pointer/);
 assert.match(page, /\{content\.title\}/);
});
test('R9: mantem visualizacao e editor de legenda', () => {
 assert.match(page, /<ReadyPostComposer/);
});
test('R9: mantem os controles reais de publicacao e agendamento do Instagram', () => {
 assert.match(page, /<InstagramPublishButton/);
 assert.match(page, /<InstagramScheduleControl/);
 assert.match(page, /Mais opções/);
});
test('R9/R10: central de producao nao exibe o painel Sandbox', () => {
 assert.doesNotMatch(page, /Testes privados do TikTok|TikTokSandboxPublishPanel/);
 assert.match(page, /<TikTokProductionPublishPanel/);
});
test('R9: publico nao recebe botao de publicar no TikTok sem fluxo aprovado', () => {
 assert.doesNotMatch(page, /Publicar agora no TikTok|Publicar no YouTube agora/);
});
test('R9: selecao Instagram TikTok YouTube continua existente', () => {
 for (const net of ['INSTAGRAM', 'TIKTOK', 'YOUTUBE']) assert.ok(selector.includes(net));
 assert.match(selector, /updateSocialPlatformSelection/);
});
test('R9: a configuracao de producao nao aceita a mesma chave do Sandbox', () => {
 const ix=oauth.indexOf('export function tiktokOauthConfig()');
 const end=oauth.indexOf('export function createSocialOauthState()',ix);
 assert.ok(ix>=0&&end>ix);
 const production=oauth.slice(ix,end);
 assert.match(production,/TIKTOK_CLIENT_KEY/);
 assert.match(production,/TIKTOK_CLIENT_SECRET/);
 assert.match(production,/TIKTOK_SANDBOX_CLIENT_KEY/);
});
