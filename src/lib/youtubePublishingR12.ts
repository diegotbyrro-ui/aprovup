import 'server-only';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { hasPermission } from '@/lib/userAccess';
import { canAccessClient } from '@/lib/clientAccess';
import { decryptSocialSecret, encryptSocialSecret, youtubeOauthConfig } from '@/lib/socialOAuth';
import { mkdtemp, open, rm } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';

const UPLOAD_SCOPE = 'https://www.googleapis.com/auth/youtube.upload';
const READ_SCOPE = 'https://www.googleapis.com/auth/youtube.readonly';
import { MAX_VIDEO_BYTES, YouTubePublishError, safeSessionUrl, type VideoForm, type UploadedVideo } from './youtubePublishingR12Policy';
export { readyStates, YouTubePublishError, publicationMetadata, validVideoId, providerState, validateForm } from './youtubePublishingR12Policy';
export type { UploadedVideo } from './youtubePublishingR12Policy';
export const json = (data: object, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store, max-age=0' } });
export function failure(error: unknown) {
  if (error instanceof YouTubePublishError) return json({ error: error.message }, error.statusCode);
  console.error('APROVUP_YOUTUBE_PUBLISH_FAILURE', error instanceof Error ? error.name : 'unknown');
  return json({ error: 'Não foi possível concluir a operação. Confira o status no AprovUp e no YouTube Studio antes de reenviar.' }, 502);
}
export function sameOrigin(request: Request) {
  return request.headers.get('origin') === youtubeOauthConfig().origin;
}
export async function publishingContext(contentId: string) {
  const user = await getCurrentUser();
  if (!user) throw new YouTubePublishError('Entre novamente no AprovUp.', 401);
  if (user.status !== 'APROVADO' || !user.agencyId || !hasPermission(user, 'social.manage'))
    throw new YouTubePublishError('Você não tem permissão para publicar.', 403);
  const content = await prisma.content.findFirst({
    where: { id: contentId, client: { agencyId: user.agencyId } },
    select: { id: true, clientId: true, status: true, finalMediaUrl: true, finalMediaType: true,
      client: { select: { agencyId: true, internalResponsible: true } },
      socialPublications: { where: { platform: 'YOUTUBE' }, select: { id: true, status: true, selected: true, externalId: true,
        privacyStatus: true, permalink: true, publishedAt: true, lastAttemptAt: true, lastError: true, metadata: true } } },
  });
  if (!content || !canAccessClient(user, content.client)) throw new YouTubePublishError('Conteúdo indisponível.', 404);
  const publication = content.socialPublications[0] ?? null;
  const connection = await prisma.socialConnection.findUnique({ where: { clientId_platform: { clientId: content.clientId, platform: 'YOUTUBE' } },
    select: { id: true, accountId: true, accountName: true, status: true, scopes: true, encryptedAccessToken: true,
      encryptedRefreshToken: true, tokenExpiresAt: true, updatedAt: true } });
  return { content, publication, connection };
}
type Connection = NonNullable<Awaited<ReturnType<typeof publishingContext>>['connection']>;
function scopesGranted(scopes: string | null) {
  const values = String(scopes || '').split(/[\s,]+/);
  return values.includes(UPLOAD_SCOPE) && values.includes(READ_SCOPE);
}
export function requireConnection(connection: Connection | null) {
  if (!youtubeOauthConfig().ready) throw new YouTubePublishError('Integração YouTube indisponível. Solicite a configuração à diretoria.', 503);
  if (!connection || connection.status !== 'ATIVO' || !connection.accountId || !connection.encryptedAccessToken || !scopesGranted(connection.scopes))
    throw new YouTubePublishError('Conecte ou reconecte o canal e autorize a leitura e o envio de vídeos.', 409);
  return connection;
}
async function refresh(connection: Connection): Promise<string> {
  if (!connection.encryptedRefreshToken) throw new YouTubePublishError('Reconecte o YouTube para renovar a autorização.', 401);
  const config = youtubeOauthConfig();
  if (!config.ready) throw new YouTubePublishError('Integração YouTube indisponível.', 503);
  const response = await fetch('https://oauth2.googleapis.com/token', { method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: config.clientId, client_secret: config.clientSecret,
      grant_type: 'refresh_token', refresh_token: decryptSocialSecret(connection.encryptedRefreshToken) }),
    cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(20000) });
  const data = await response.json() as { access_token?: string; expires_in?: number; scope?: string; refresh_token?: string };
  if (!response.ok || !data.access_token || (data.scope && !scopesGranted(data.scope)))
    throw new YouTubePublishError('O Google não renovou as permissões necessárias. Reconecte o YouTube.', 401);
  const updated = await prisma.socialConnection.updateMany({ where: { id: connection.id, updatedAt: connection.updatedAt,
    status: 'ATIVO', accountId: connection.accountId }, data: {
    encryptedAccessToken: encryptSocialSecret(data.access_token), tokenExpiresAt: new Date(Date.now() + Math.max(60, Number(data.expires_in) || 3600) * 1000),
    ...(data.scope ? { scopes: data.scope } : {}), ...(data.refresh_token ? { encryptedRefreshToken: encryptSocialSecret(data.refresh_token) } : {}), lastSyncAt: new Date(),
  } });
  if (updated.count !== 1) throw new YouTubePublishError('A conexão mudou durante a consulta. Atualize a página.', 409);
  return data.access_token;
}
export async function accessToken(connection: Connection) {
  if (!connection.encryptedAccessToken || !connection.tokenExpiresAt || connection.tokenExpiresAt.getTime() < Date.now() + 5 * 60 * 1000)
    return refresh(connection);
  return decryptSocialSecret(connection.encryptedAccessToken);
}
export async function googleGet<T>(url: string, token: string): Promise<T> {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new YouTubePublishError(`YouTube recusou a consulta (HTTP ${res.status}). Verifique a conexão e as permissões.`, res.status === 401 || res.status === 403 ? 401 : 502);
  return await res.json() as T;
}
export async function confirmChannel(connection: Connection, token: string) {
  const payload = await googleGet<{ items?: { id?: string; snippet?: { title?: string } }[] }>('https://www.googleapis.com/youtube/v3/channels?part=id,snippet&mine=true', token);
  const channel = payload.items?.find(item => item.id === connection.accountId);
  // O token deve identificar exatamente o canal escolhido, nunca um canal de outra conexão.
  if (!channel?.id || payload.items?.length !== 1) throw new YouTubePublishError('O canal autorizado não corresponde ao canal conectado. Reconecte a conta correta.', 409);
  return { id: channel.id, name: channel.snippet?.title || connection.accountName || 'Canal do YouTube' };
}
export async function categories(token: string) {
  const payload = await googleGet<{ items?: { id?: string; snippet?: { title?: string; assignable?: boolean } }[] }>('https://www.googleapis.com/youtube/v3/videoCategories?part=snippet&regionCode=BR&hl=pt-BR', token);
  return (payload.items || []).filter(item => item.snippet?.assignable && typeof item.id === 'string' && /^\d+$/.test(item.id))
    .map(item => ({ id: item.id!, title: item.snippet?.title || item.id! }));
}
export function storageVideoUrl(value: string): URL {
  let url: URL; let root: URL;
  try { url = new URL(value); root = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || ''); }
  catch { throw new YouTubePublishError('Endereço do vídeo final inválido.', 409); }
  if (url.protocol !== 'https:' || url.origin !== root.origin || url.username || url.password || url.search || url.hash ||
      !url.pathname.startsWith('/storage/v1/object/public/aprovup-files/'))
    throw new YouTubePublishError('O vídeo precisa estar no Storage autorizado do AprovUp.', 409);
  return url;
}
export async function downloadVideo(value: string) {
  const url = storageVideoUrl(value);
  const dir = await mkdtemp(join(tmpdir(), 'aprovup-youtube-'));
  const filePath = join(dir, 'video');
  let size = 0;
  try {
    const res = await fetch(url.href, { cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(180000) });
    if (!res.ok || !res.body) throw new YouTubePublishError('Não foi possível obter o vídeo final.', 502);
    const expected = Number(res.headers.get('content-length') || 0);
    if (expected > MAX_VIDEO_BYTES) throw new YouTubePublishError('Nesta versão, o vídeo deve ter até 250 MB.', 413);
    const file = await open(filePath, 'wx', 0o600);
    const reader = res.body.getReader();
    try {
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        size += chunk.value.byteLength;
        if (size > MAX_VIDEO_BYTES) throw new YouTubePublishError('Nesta versão, o vídeo deve ter até 250 MB.', 413);
        await file.writeFile(chunk.value);
      }
    } finally { try { await reader.cancel(); } catch { /* done */ } reader.releaseLock(); await file.close(); }
    if (!size || (expected > 0 && expected !== size)) throw new YouTubePublishError('O arquivo está vazio ou incompleto.', 409);
    return { dir, filePath, size };
  } catch (error) { await rm(dir, { recursive: true, force: true }); throw error; }
}
export async function initializeUpload(token: string, body: VideoForm, size: number, mime: string) {
  const res = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status,paidProductPlacementDetails', {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json; charset=UTF-8',
      'X-Upload-Content-Length': String(size), 'X-Upload-Content-Type': mime }, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(30000),
    body: JSON.stringify({ snippet: { title: body.title.trim(), description: body.description, categoryId: body.categoryId },
      status: { privacyStatus: body.privacy, selfDeclaredMadeForKids: body.madeForKids, containsSyntheticMedia: body.syntheticMedia },
      paidProductPlacementDetails: { hasPaidProductPlacement: body.paidPromotion } }),
  });
  // Uma recusa HTTP explícita antes de transferir qualquer byte não criou vídeo publicado.
  if (!res.ok) throw new YouTubePublishError(`YouTube não iniciou o upload (HTTP ${res.status}).`, 502);
  return safeSessionUrl(res.headers.get('location') || '');
}
export async function uploadFile(session: URL, token: string, filePath: string, size: number, mime: string) {
  const stream = createReadStream(filePath);
  try {
    const options: RequestInit & { duplex: 'half' } = { method: 'PUT', duplex: 'half',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': mime, 'Content-Length': String(size), 'Content-Range': `bytes 0-${size - 1}/${size}` },
      body: Readable.toWeb(stream) as unknown as ReadableStream<Uint8Array>, cache: 'no-store', redirect: 'manual', signal: AbortSignal.timeout(240000) };
    const response = await fetch(session, options);
    if (response.status !== 200 && response.status !== 201) throw new YouTubePublishError(`Transferência sem confirmação final (HTTP ${response.status}). Consulte o status; não reenvie.`, 502);
    return await response.json() as UploadedVideo;
  } finally { stream.destroy(); }
}
export async function queryUploadSession(session: string, token: string, size: number) {
  const response = await fetch(safeSessionUrl(session), { method: 'PUT', headers: { Authorization: `Bearer ${token}`, 'Content-Length': '0', 'Content-Range': `bytes */${size}` },
    body: new Uint8Array(0), cache: 'no-store', redirect: 'manual', signal: AbortSignal.timeout(20000) });
  if (response.status === 200 || response.status === 201) return await response.json() as UploadedVideo;
  // Não reiniciar um upload a partir de uma sessão incerta; requer conferência no Studio.
  return null;
}
