import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = file => readFileSync(file, 'utf8');
const page = read('src/app/(dashboard)/pronto-para-postar/page.tsx');
const panel = read('src/components/tiktok/TikTokProductionPublishPanel.tsx');
const lib = read('src/lib/tiktokProductionR10.ts');
const post = read('src/app/api/integrations/tiktok/production/post/route.ts');
const status = read('src/app/api/integrations/tiktok/production/post-status/route.ts');
const creator = read('src/app/api/integrations/tiktok/production/creator-info/route.ts');
const callback = read('src/app/api/integrations/tiktok/callback/route.ts');
test('R10 interface: abandona sandbox no pronto para postar', () => {
  assert.doesNotMatch(page, /TikTokSandboxPublishPanel|Testes privados do TikTok/);
  assert.match(page, /<TikTokProductionPublishPanel/);
});
test('R10 interface: Instagram somente quando selecionado', () => assert.match(page, /\{instagramSelected \? \(/));
test('R10 seleciona TikTok por publicacao, não libera redes não marcadas', () => assert.match(page, /\.some\(p => p\.platform === 'TIKTOK' && p\.selected\)/));
test('R10 exige credenciais live e concessão video.publish', () => {
  assert.match(lib, /tiktokOauthConfig\(\)/); assert.match(lib, /'video\.publish'/); assert.match(lib, /requireProductionConnection/);
});
test('R10 storage privado não é enviado e URL verificada é obrigatória', () => {
  assert.match(lib, /validVideoSource/); assert.match(lib, /TIKTOK_VERIFIED_VIDEO_URL_PREFIX/);
  assert.match(post, /'PULL_FROM_URL'/); assert.doesNotMatch(post, /'FILE_UPLOAD'/);
});
test('R10 protege publicação duplicada com claim atômico', () => {
  assert.match(post, /socialPublication\.updateMany/); assert.match(post, /externalId: null/);
  assert.match(post, /status: 'PUBLICANDO'/); assert.match(post, /status: 'PROCESSANDO'/);
});
test('R10 não considera processando como publicação concluída', () => {
  assert.match(status, /'PUBLISH_COMPLETE'/); assert.match(status, /status: 'PUBLICADO'/);
  assert.match(status, /'FAILED'/);
});
test('R10 escolha manual de privacidade, música e consentimento', () => {
  assert.match(panel, /useState\(''\)/); assert.match(panel, /musicConsent/); assert.match(panel, /setConfirmed/);
  assert.match(post, /privacy_level/); assert.match(post, /creator\.privacy_level_options/);
});
test('R10 acessos protegidos e consultas sem cache', () => {
  assert.match(lib, /canAccessClient/); assert.match(lib, /hasPermission/); assert.match(lib, /private, no-store/);
  assert.match(creator, /requirePublishingContext/); assert.match(status, /requirePublishingContext/);
});

test('R10: OAuth nunca inventa scopes quando o TikTok não os informa', () => {
  assert.doesNotMatch(callback, /'user\.info\.basic,video\.publish'/);
  assert.doesNotMatch(callback, /existing\?\.scopes/);
});
