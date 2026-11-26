import { NextRequest } from 'next/server';
import { rm } from 'node:fs/promises';
import { prisma } from '@/lib/prisma';
import { decryptSocialSecret, encryptSocialSecret } from '@/lib/socialOAuth';
import { accessToken, categories, confirmChannel, downloadVideo, failure, googleGet, initializeUpload, json, providerState,
  publicationMetadata, publishingContext, queryUploadSession, readyStates, requireConnection, sameOrigin,
  storageVideoUrl, uploadFile, validVideoId, validateForm, YouTubePublishError, type UploadedVideo } from '@/lib/youtubePublishingR12';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const watch = (id: string) => `https://www.youtube.com/watch?v=${id}`;

export async function GET(request: NextRequest) {
  try {
    const contentId = request.nextUrl.searchParams.get('contentId') || '';
    const { content, publication, connection } = await publishingContext(contentId);
    if (!publication?.selected) return json({ status: 'NAO_SELECIONADO' });
    const status = publication.status;
    if (status === 'PUBLICADO') return json({ status, privacy: publication.privacyStatus, videoUrl: validVideoId(publication.externalId) ? watch(publication.externalId) : null });
    if (status === 'ERRO') return json({ status, error: publication.lastError, videoUrl: validVideoId(publication.externalId) ? watch(publication.externalId) : null });
    if (status === 'PUBLICANDO' && publication.lastAttemptAt && Date.now() - publication.lastAttemptAt.getTime() < 6 * 60 * 1000)
      return json({ status, message: 'Transferência em andamento. Não envie novamente.' });
    const connected = requireConnection(connection);
    const token = await accessToken(connected);
    const channel = await confirmChannel(connected, token);
    if (readyStates.includes(status) && !publication.externalId) {
      if (content.status !== 'PRONTO_PARA_POSTAR' || !content.finalMediaUrl || !String(content.finalMediaType || '').startsWith('video/'))
        throw new YouTubePublishError('Este conteúdo não possui um vídeo final pronto para postar.', 409);
      storageVideoUrl(content.finalMediaUrl);
      return json({ status, channel, categories: await categories(token) });
    }
    const meta = publicationMetadata(publication.metadata);
    if (meta.channelId && meta.channelId !== channel.id) throw new YouTubePublishError('Reconecte o mesmo canal usado no envio anterior para consultar o status.', 409);
    let videoId = publication.externalId;
    if (!videoId && typeof meta.sessionEncrypted === 'string' && typeof meta.size === 'number' && meta.size > 0) {
      const recovered = await queryUploadSession(decryptSocialSecret(meta.sessionEncrypted), token, meta.size);
      if (validVideoId(recovered?.id) && recovered?.snippet?.channelId === channel.id) {
        videoId = recovered.id;
        await prisma.socialPublication.updateMany({ where: { id: publication.id, externalId: null, status: { in: ['PUBLICANDO', 'PROCESSANDO'] } },
          data: { status: 'PROCESSANDO', externalId: videoId, permalink: watch(videoId), lastError: null,
            metadata: { channelId: channel.id, requestedPrivacy: String(meta.requestedPrivacy || ''), recovered: true } } });
      }
    }
    if (!validVideoId(videoId)) return json({ status, channel, message: publication.lastError || 'Envio sem confirmação. Confira no YouTube Studio; não envie outra cópia.' });
    const url = 'https://www.googleapis.com/youtube/v3/videos?part=snippet,status,processingDetails&id=' + encodeURIComponent(videoId);
    const result = await googleGet<{ items?: UploadedVideo[] }>(url, token);
    const video = result.items?.find(item => item.id === videoId && item.snippet?.channelId === channel.id);
    if (!video) return json({ status: 'PROCESSANDO', channel, message: 'O YouTube ainda não retornou este vídeo para o canal autorizado.' });
    const next = providerState(video);
    const privacy = video.status?.privacyStatus || publication.privacyStatus;
    const message = next === 'ERRO' ? 'O YouTube recusou ou não concluiu o processamento. Confira no YouTube Studio.' : null;
    await prisma.socialPublication.updateMany({ where: { id: publication.id, externalId: videoId, status: { in: ['PUBLICANDO', 'PROCESSANDO'] } }, data: {
      status: next, privacyStatus: privacy, permalink: watch(videoId), lastError: message,
      ...(next === 'PUBLICADO' ? { publishedAt: new Date() } : {}),
      metadata: { channelId: channel.id, requestedPrivacy: String(meta.requestedPrivacy || ''), providerStatus: video.status?.uploadStatus || '', processingStatus: video.processingDetails?.processingStatus || '' },
    } });
    return json({ status: next, channel, privacy, videoUrl: watch(videoId), message });
  } catch (error) { return failure(error); }
}

export async function POST(request: NextRequest) {
  let publicationId: string | null = null;
  let dir: string | null = null;
  let transferStarted = false;
  let videoId: string | null = null;
  try {
    if (!sameOrigin(request)) throw new YouTubePublishError('Origem não autorizada.', 403);
    const body = validateForm(await request.json().catch(() => null));
    const { content, publication, connection } = await publishingContext(body.contentId);
    if (!publication?.selected || !readyStates.includes(publication.status) || publication.externalId || content.status !== 'PRONTO_PARA_POSTAR')
      throw new YouTubePublishError('Este conteúdo não está disponível para um novo envio. Consulte o status.', 409);
    const mime = String(content.finalMediaType || '');
    if (!content.finalMediaUrl || !/^video\/[a-zA-Z0-9.+-]+$/.test(mime)) throw new YouTubePublishError('Selecione um conteúdo com vídeo final.', 409);
    const connected = requireConnection(connection);
    const token = await accessToken(connected);
    const channel = await confirmChannel(connected, token);
    if (channel.id !== body.channelId) throw new YouTubePublishError('O canal mudou. Atualize a tela e confirme novamente.', 409);
    const allowed = await categories(token);
    if (!allowed.some(category => category.id === body.categoryId)) throw new YouTubePublishError('Selecione uma categoria válida do YouTube.', 400);
    const downloaded = await downloadVideo(content.finalMediaUrl);
    dir = downloaded.dir;
    // Revalidar material, conta e seleção antes de qualquer operação externa de escrita.
    const fresh = await publishingContext(body.contentId);
    if (fresh.content.status !== 'PRONTO_PARA_POSTAR' || fresh.content.finalMediaUrl !== content.finalMediaUrl || fresh.content.finalMediaType !== content.finalMediaType ||
        fresh.publication?.id !== publication.id || fresh.connection?.id !== connected.id || fresh.connection?.accountId !== channel.id || fresh.connection?.status !== 'ATIVO')
      throw new YouTubePublishError('O conteúdo ou a conta mudou. Atualize a tela e confirme novamente.', 409);
    const claim = await prisma.socialPublication.updateMany({
      where: { id: publication.id, platform: 'YOUTUBE', selected: true, externalId: null, status: { in: readyStates } },
      data: { status: 'PUBLICANDO', attemptCount: { increment: 1 }, lastAttemptAt: new Date(), lastError: null,
        titleOverride: body.title.trim(), descriptionOverride: body.description, privacyStatus: body.privacy,
        metadata: { channelId: channel.id, requestedPrivacy: body.privacy, requestedAt: new Date().toISOString() } },
    });
    if (claim.count !== 1) throw new YouTubePublishError('Outro envio já foi iniciado. Consulte o status.', 409);
    publicationId = publication.id;
    const session = await initializeUpload(token, body, downloaded.size, mime);
    // Persistir a sessão criptografada antes de transferir bytes para permitir recuperação sem duplicar.
    await prisma.socialPublication.update({ where: { id: publicationId }, data: { status: 'PUBLICANDO',
      metadata: { channelId: channel.id, requestedPrivacy: body.privacy, size: downloaded.size, sessionEncrypted: encryptSocialSecret(session.href) } } });
    transferStarted = true;
    const video = await uploadFile(session, token, downloaded.filePath, downloaded.size, mime);
    if (!validVideoId(video.id) || video.snippet?.channelId !== channel.id) throw new YouTubePublishError('O YouTube não confirmou um vídeo do canal esperado. Não reenvie.', 502);
    videoId = video.id;
    // Envio aceito não é processamento concluído: consultar videos.list para confirmar.
    await prisma.socialPublication.update({ where: { id: publicationId }, data: {
      status: 'PROCESSANDO', externalId: videoId, permalink: watch(videoId), privacyStatus: video.status?.privacyStatus || body.privacy,
      lastError: null, metadata: { channelId: channel.id, requestedPrivacy: body.privacy, providerStatus: video.status?.uploadStatus || '' },
    } });
    return json({ status: 'PROCESSANDO', videoUrl: watch(videoId), privacy: video.status?.privacyStatus || body.privacy, message: 'Vídeo recebido pelo YouTube. Atualize o status para confirmar o processamento.' });
  } catch (error) {
    if (publicationId) {
      try {
        // Nenhum byte foi enviado antes de transferStarted. Se o resultado da transferência é incerto,
        // manter a sessão e bloquear novo envio para recuperar o ID ou conferir manualmente.
        await prisma.socialPublication.updateMany({ where: { id: publicationId, status: { in: ['PUBLICANDO', 'PROCESSANDO'] } }, data: transferStarted ? {
          status: 'PROCESSANDO', ...(videoId ? { externalId: videoId, permalink: watch(videoId) } : {}),
          lastError: 'Confirmação pendente do YouTube. Não reenvie antes de verificar o Studio.',
        } : { status: 'SELECIONADO', lastError: 'O envio não chegou à transferência do vídeo.', metadata: {} } });
      } catch { /* não ocultar a falha original nem tentar reenviar */ }
    }
    return failure(error);
  } finally { if (dir) await rm(dir, { recursive: true, force: true }).catch(() => {}); }
}
