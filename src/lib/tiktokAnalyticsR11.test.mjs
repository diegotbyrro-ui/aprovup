import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const root = process.cwd();
const page = readFileSync(resolve(root, 'src/app/(dashboard)/clientes/[id]/tiktok/page.tsx'), 'utf8');
const dashboard = readFileSync(resolve(root, 'src/lib/tiktokDashboard.ts'), 'utf8');
test('R11: painel de cliente nao oferece Sandbox nem instrucoes de homologacao', () => {
  assert.doesNotMatch(page, /tiktok-sandbox|Ambiente de homologação|TIKTOK_DISPLAY_API_ENABLED|Aguardando autorização para analisar/);
});
test('R11: falta de permissao tem aviso compacto e nao simula metricas', () => {
  assert.match(page, /!dashboard\.scopeReady \? <p role="status"/);
  assert.match(page, /dashboard\?\.scopeReady && !error/);
  assert.match(dashboard, /hasTikTokScope\(connection\.scopes, 'video\.list'\)/);
});
test('R11: conexao, periodo, abas e lista de videos permanecem', () => {
  for (const name of ['SocialConnectionManagement', 'SocialPeriodPicker', 'SocialInsightsTabs', 'VideoList']) assert.ok(page.includes('<' + name));
  assert.match(page, /getTikTokDashboard\(client\.id, days, customRange\)/);
});