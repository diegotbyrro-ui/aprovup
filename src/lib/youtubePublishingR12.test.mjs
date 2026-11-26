import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateForm, safeSessionUrl, validVideoId, providerState } from './youtubePublishingR12Policy.ts';
const base = { contentId: 'content', channelId: 'channel', title: 'Teste', description: '', categoryId: '22', privacy: 'unlisted', madeForKids: false, syntheticMedia: false, paidPromotion: false, consent: true };
test('R12: os tres niveis de privacidade sao aceitos', () => {
  for (const privacy of ['private','unlisted','public']) assert.equal(validateForm({ ...base, privacy }).privacy, privacy);
  assert.throws(() => validateForm({ ...base, privacy: '' }));
});
test('R12: exige confirmacao, publico infantil e declaracoes explicitas', () => {
  for (const key of ['consent','madeForKids','syntheticMedia','paidPromotion']) assert.throws(() => validateForm({ ...base, [key]: undefined }));
  assert.throws(() => validateForm({ ...base, consent: false }));
  assert.equal(validateForm({ ...base, madeForKids: true }).madeForKids, true);
});
test('R12: titulo e descricao respeitam limites do YouTube inclusive UTF-8', () => {
  assert.equal(validateForm({ ...base, title: 'a'.repeat(100), description: 'á'.repeat(2500) }).title.length, 100);
  for (const patch of [{ title: 'a'.repeat(101) }, { description: 'á'.repeat(2501) }, { title: '  ' }, { title: '<x>' }, { description: '>' }, { channelId: '' }]) assert.throws(() => validateForm({ ...base, ...patch }));
});
test('R12: sessao de upload restrita ao endpoint HTTPS do Google', () => {
  const url = 'https://www.googleapis.com/upload/youtube/v3/videos?upload_id=test';
  assert.equal(safeSessionUrl(url).href, url);
  for (const invalid of [url.replace('https:', 'http:'), url.replace('www.googleapis.com','evil.example'), url.replace('www.googleapis.com','www.googleapis.com.evil.example'), url.replace('/videos?', '/wrong?'), url.replace('upload_id','other'), url.replace('www.googleapis.com','user@www.googleapis.com')]) assert.throws(() => safeSessionUrl(invalid));
});
test('R12: video ID deve ser valido e so processamento confirmado encerra o envio', () => {
  assert.ok(validVideoId('aBc_123-XYZ'));
  assert.ok(!validVideoId('a/../bad'));
  assert.equal(providerState({ status: { uploadStatus: 'uploaded', privacyStatus: 'private' } }), 'PROCESSANDO');
  assert.equal(providerState({ status: { uploadStatus: 'processed' } }), 'PROCESSANDO');
  assert.equal(providerState({ status: { uploadStatus: 'processed', privacyStatus: 'private' } }), 'PUBLICADO');
  assert.equal(providerState({ processingDetails: { processingStatus: 'succeeded' }, status: { privacyStatus: 'unlisted' } }), 'PUBLICADO');
  assert.equal(providerState({ status: { uploadStatus: 'rejected' } }), 'ERRO');
});
const read = file => readFileSync(file, 'utf8');
const lib = read('src/lib/youtubePublishingR12.ts');
const route = read('src/app/api/integrations/youtube/production/route.ts');
const panel = read('src/components/youtube/YouTubeProductionPublishPanel.tsx');
const page = read('src/app/(dashboard)/pronto-para-postar/page.tsx');
const actions = read('src/app/(dashboard)/pronto-para-postar/actions.ts');
const callback = read('src/app/api/integrations/youtube/callback/route.ts');
test('R12: somente a rede selecionada ganha painel de envio; TikTok e Instagram permanecem', () => {
  assert.match(page, /\.some\(p => p\.platform === 'YOUTUBE' && p\.selected\)/);
  assert.match(page, /<YouTubeProductionPublishPanel/); assert.match(page, /<TikTokProductionPublishPanel/); assert.match(page, /<InstagramPublishButton/);
});
test('R12: usa permissao de social, escopo e cliente, sem enviar token ao navegador', () => {
  for (const needle of ['canAccessClient(user, content.client)', "hasPermission(user, 'social.manage')", 'scopesGranted(connection.scopes)', 'channel.id !== body.channelId']) assert.ok((lib + route).includes(needle));
  assert.match(route, /if \(!sameOrigin\(request\)\)/);
  assert.match(lib, /channel\.id/); assert.match(lib, /private, no-store/);
  assert.match(callback, /existing\?\.accountId === channel\.id/); assert.doesNotMatch(callback, /existing\?\.scopes/);
});
test('R12: storage restrito e upload retomavel sem duplicar', () => {
  assert.match(lib, /url\.origin !== root\.origin/); assert.match(lib, /aprovup-files\//);
  assert.match(lib, /uploadType=resumable/); assert.match(lib, /Content-Range/);
  assert.match(route, /claim\.count !== 1/); assert.match(route, /sessionEncrypted: encryptSocialSecret/);
  assert.match(route, /transferStarted \?/); assert.match(actions, /platform === "YOUTUBE"/);
  assert.match(actions, /status: \{ in: \["SELECIONADO", "NAO_SELECIONADO", "PRONTO"\] \}/);
});
test('R12: painel oferece opcoes e consulta processamento real', () => {
  for (const needle of ['Título do vídeo','Descrição','Visibilidade','destinado a crianças','Termos de Serviço do YouTube','Atualizar status']) assert.ok(panel.includes(needle));
  assert.match(route, /videos\?part=snippet,status,processingDetails/); assert.match(route, /providerState\(video\)/);
  assert.match(lib, /selfDeclaredMadeForKids/); assert.match(lib, /containsSyntheticMedia/);
});
