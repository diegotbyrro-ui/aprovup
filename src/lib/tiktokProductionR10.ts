import 'server-only';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { hasPermission } from '@/lib/userAccess';
import { canAccessClient } from '@/lib/clientAccess';
import { decryptSocialSecret, encryptSocialSecret, tiktokOauthConfig } from '@/lib/socialOAuth';

export class TikTokPublishError extends Error {
  constructor(message: string, public readonly statusCode = 400) { super(message); }
}

type TikTokConn = {
  id: string;
  clientId: string;
  status: string;
  accountName: string | null;
  encryptedAccessToken: string | null;
  encryptedRefreshToken: string | null;
  tokenExpiresAt: Date | null;
  scopes: string | null;
};

export const noStore = (data: object, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });

export function safeFailure(error: unknown) {
  if (error instanceof TikTokPublishError) return noStore({ error: error.message }, error.statusCode);
  console.error('APROVUP_TIKTOK_PRODUCTION_FAILURE', error instanceof Error ? error.name : 'unknown');
  return noStore({ error: 'Não foi possível concluir a operação no TikTok. Verifique o status e a conexão antes de tentar novamente.' }, 502);
}

export async function requirePublishingContext(contentId: string) {
  const user = await getCurrentUser();
  if (!user) throw new TikTokPublishError('Entre novamente no AprovUp.', 401);
  if (user.status !== 'APROVADO' || !user.agencyId || !hasPermission(user, 'social.manage'))
    throw new TikTokPublishError('Sem permissão para publicar nesta conta.', 403);
  const content = await prisma.content.findFirst({
    where: { id: contentId, client: { agencyId: user.agencyId } },
    select: {
      id: true, status: true, clientId: true, finalMediaUrl: true, finalMediaType: true,
      client: { select: { agencyId: true, internalResponsible: true, name: true } },
      socialPublications: { where: { platform: 'TIKTOK' }, select: {
        id: true, selected: true, status: true, externalId: true, lastError: true, publishedAt: true,
      } },
    },
  });
  if (!content || !canAccessClient(user, content.client))
    throw new TikTokPublishError('Conteúdo indisponível para esta agência.', 404);
  const publication = content.socialPublications[0] ?? null;
  const connection = await prisma.socialConnection.findUnique({
    where: { clientId_platform: { clientId: content.clientId, platform: 'TIKTOK' } },
    select: { id: true, clientId: true, status: true, accountName: true, encryptedAccessToken: true,
      encryptedRefreshToken: true, tokenExpiresAt: true, scopes: true },
  });
  return { content, publication, connection };
}

export function requireProductionConnection(connection: TikTokConn | null) {
  const config = tiktokOauthConfig();
  if (!config.ready) throw new TikTokPublishError('Configure a Client Key e o Client Secret LIVE do TikTok na hospedagem.', 503);
  if (!connection || connection.status !== 'ATIVO' || !connection.encryptedAccessToken)
    throw new TikTokPublishError('Conecte a conta TikTok do cliente em produção.', 409);
  if (!String(connection.scopes || '').split(/[\s,]+/).includes('video.publish'))
    throw new TikTokPublishError('A conta não autorizou video.publish. Reconecte o TikTok com o aplicativo LIVE.', 403);
  return connection;
}

async function refreshAccessToken(connection: TikTokConn): Promise<string> {
  if (!connection.encryptedRefreshToken) throw new TikTokPublishError('Sessão TikTok expirada. Reconecte a conta.', 401);
  const config = tiktokOauthConfig();
  if (!config.ready) throw new TikTokPublishError('Credenciais TikTok LIVE indisponíveis.', 503);
  const response = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_key: config.clientKey, client_secret: config.clientSecret,
      grant_type: 'refresh_token', refresh_token: decryptSocialSecret(connection.encryptedRefreshToken) }),
    cache: 'no-store', signal: AbortSignal.timeout(20000),
  });
  const payload = await response.json() as { access_token?: string; refresh_token?: string; expires_in?: number; scope?: string };
  if (!response.ok || !payload.access_token) throw new TikTokPublishError('TikTok não renovou o acesso. Reconecte a conta LIVE.', 401);
  await prisma.socialConnection.update({ where: { id: connection.id }, data: {
    encryptedAccessToken: encryptSocialSecret(payload.access_token),
    ...(payload.refresh_token ? { encryptedRefreshToken: encryptSocialSecret(payload.refresh_token) } : {}),
    ...(payload.scope ? { scopes: payload.scope } : {}),
    tokenExpiresAt: new Date(Date.now() + Math.max(60, Number(payload.expires_in) || 86400) * 1000),
    lastSyncAt: new Date(), status: 'ATIVO',
  } });
  return payload.access_token;
}

export async function requestTikTok<T>(connection: TikTokConn, endpoint: string, body: object): Promise<T> {
  let token = connection.encryptedAccessToken ? decryptSocialSecret(connection.encryptedAccessToken) : '';
  if (!token || (connection.tokenExpiresAt && connection.tokenExpiresAt.getTime() < Date.now() + 120000))
    token = await refreshAccessToken(connection);
  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await fetch('https://open.tiktokapis.com' + endpoint, {
      method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify(body), cache: 'no-store', signal: AbortSignal.timeout(25000),
    });
    const result = await response.json() as { data?: T; error?: { code?: string; message?: string } };
    if (response.status === 401 && attempt === 0) { token = await refreshAccessToken(connection); continue; }
    if (!response.ok || (result.error?.code && result.error.code !== 'ok') || !result.data) {
      const code = String(result.error?.code || response.status).replace(/[^a-zA-Z0-9_]/g, '').slice(0, 55);
      throw new TikTokPublishError(`TikTok recusou a solicitação (${code}). Confira as permissões, privacidade e o status da integração.`, 409);
    }
    return result.data;
  }
  throw new TikTokPublishError('TikTok não confirmou a conexão. Reconecte a conta.', 401);
}

export type Creator = {
  creator_nickname?: string; creator_username?: string; privacy_level_options?: string[];
  comment_disabled?: boolean; duet_disabled?: boolean; stitch_disabled?: boolean;
  max_video_post_duration_sec?: number;
};

export async function getCreator(connection: TikTokConn) {
  return requestTikTok<Creator>(connection, '/v2/post/publish/creator_info/query/', {});
}

function validVideoSource(value: string): URL {
  const storageUrl = String(process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  if (!storageUrl) throw new TikTokPublishError('Storage do AprovUp não está configurado.', 503);
  let url: URL; let root: URL;
  try { url = new URL(value); root = new URL(storageUrl); }
  catch { throw new TikTokPublishError('Endereço de vídeo final inválido.', 400); }
  if (url.protocol !== 'https:' || url.origin !== root.origin || url.username || url.password || url.search || url.hash ||
      !url.pathname.startsWith('/storage/v1/object/public/'))
    throw new TikTokPublishError('O vídeo final precisa estar no Storage público autorizado do AprovUp.', 409);
  return url;
}

/** TikTok exige URL verificada para vídeos armazenados no servidor. Sem prefixo verificado: bloquear. */
export function verifiedVideoUrl(source: string): string {
  const url = validVideoSource(source); // HTTPS + mesmo Storage Supabase + mídia pública, sem query ou credenciais.
  const configured = String(process.env.TIKTOK_VERIFIED_VIDEO_URL_PREFIX || '').trim();
  if (!configured) throw new TikTokPublishError('Falta verificar a URL do Storage no TikTok Developers e configurar TIKTOK_VERIFIED_VIDEO_URL_PREFIX.', 503);
  let prefix: URL;
  try { prefix = new URL(configured); }
  catch { throw new TikTokPublishError('Prefixo de URL verificado do TikTok inválido.', 503); }
  if (prefix.protocol !== 'https:' || prefix.origin !== url.origin || prefix.username || prefix.password || prefix.search || prefix.hash ||
      !url.href.startsWith(prefix.href) || !prefix.pathname.startsWith('/storage/v1/object/public/'))
    throw new TikTokPublishError('O vídeo não pertence ao prefixo público verificado no TikTok. Verifique o domínio antes de publicar.', 409);
  return url.href;
}

export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  return Boolean(origin && origin === tiktokOauthConfig().origin);
}

export function selectedReady(status: string): boolean {
  return ['SELECIONADO', 'PRONTO'].includes(status);
}
