import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCreator, noStore, requestTikTok, requireProductionConnection, requirePublishingContext, safeFailure, sameOrigin, selectedReady, verifiedVideoUrl, TikTokPublishError } from '@/lib/tiktokProductionR10';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Form = { contentId?: string; title?: string; privacy?: string; durationSec?: number; consent?: boolean; musicConsent?: boolean;
  allowComment?: boolean; allowDuet?: boolean; allowStitch?: boolean;
  commercialDisclosure?: boolean; ownBrand?: boolean; brandedContent?: boolean };

export async function POST(request: NextRequest) {
  let publicationId: string | null = null;
  let initialized = false;
  let providerPublishId: string | null = null;
  try {
    if (!sameOrigin(request)) throw new TikTokPublishError('Origem não autorizada.', 403);
    const body = await request.json() as Form;
    if (!body || typeof body.contentId !== 'string' || !body.contentId)
      throw new TikTokPublishError('Conteúdo inválido.', 400);
    if (!body.consent || !body.musicConsent) throw new TikTokPublishError('Confirme a publicação e as condições de uso de música do TikTok.', 400);
    const title = String(body.title || '').trim();
    if (title.length > 2200) throw new TikTokPublishError('A legenda deve ter até 2.200 caracteres.', 400);
    const controls = ['allowComment','allowDuet','allowStitch','commercialDisclosure','ownBrand','brandedContent'] as const;
    if (controls.some(key => typeof body[key] !== 'boolean')) throw new TikTokPublishError('Revise todas as opções de publicação.', 400);
    if (body.commercialDisclosure ? !body.ownBrand && !body.brandedContent : Boolean(body.ownBrand || body.brandedContent))
      throw new TikTokPublishError('Confira a classificação de conteúdo comercial.', 400);
    if (body.brandedContent && body.privacy === 'SELF_ONLY')
      throw new TikTokPublishError('Parceria paga não pode usar a opção Somente eu.', 400);
    if (typeof body.durationSec !== 'number' || !Number.isFinite(body.durationSec) || body.durationSec <= 0)
      throw new TikTokPublishError('A duração do vídeo precisa ser confirmada na prévia.', 400);
    const { content, publication, connection } = await requirePublishingContext(body.contentId);
    if (content.status !== 'PRONTO_PARA_POSTAR' || !publication?.selected || !selectedReady(publication.status) || publication.externalId)
      throw new TikTokPublishError('Esta publicação já foi iniciada ou não está pronta. Consulte o status antes de tentar novamente.', 409);
    if (!content.finalMediaUrl || !String(content.finalMediaType || '').startsWith('video/'))
      throw new TikTokPublishError('É necessário um vídeo final.', 409);
    const connected = requireProductionConnection(connection);
    const videoUrl = verifiedVideoUrl(content.finalMediaUrl);
    const creator = await getCreator(connected); // consultar novamente no momento da publicação
    const allowed = Array.isArray(creator.privacy_level_options) ? creator.privacy_level_options : [];
    if (!body.privacy || !allowed.includes(body.privacy))
      throw new TikTokPublishError('Escolha uma privacidade permitida pela conta TikTok.', 400);
    if ((body.allowComment && creator.comment_disabled) || (body.allowDuet && creator.duet_disabled) || (body.allowStitch && creator.stitch_disabled))
      throw new TikTokPublishError('A conta desativou uma das permissões de interação escolhidas. Atualize as opções.', 400);
    if (creator.max_video_post_duration_sec && body.durationSec > creator.max_video_post_duration_sec)
      throw new TikTokPublishError('Este vídeo excede o limite de duração autorizado pelo TikTok.', 400);
    // Claim atômico: evita dois cliques/dispositivos criarem dois posts para o mesmo conteúdo.
    const claim = await prisma.socialPublication.updateMany({
      where: { id: publication.id, selected: true, externalId: null, status: { in: ['SELECIONADO', 'PRONTO'] } },
      data: { status: 'PUBLICANDO', attemptCount: { increment: 1 }, lastAttemptAt: new Date(), lastError: null },
    });
    if (claim.count !== 1) throw new TikTokPublishError('Publicação já iniciada em outra aba. Atualize o status.', 409);
    publicationId = publication.id;
    initialized = true; // a partir daqui resposta incerta não permite repetição automática
    const init = await requestTikTok<{ publish_id?: string }>(connected, '/v2/post/publish/video/init/', {
      post_info: { title, privacy_level: body.privacy,
        disable_comment: !body.allowComment, disable_duet: !body.allowDuet, disable_stitch: !body.allowStitch,
        brand_organic_toggle: Boolean(body.commercialDisclosure && body.ownBrand),
        brand_content_toggle: Boolean(body.commercialDisclosure && body.brandedContent) },
      source_info: { source: 'PULL_FROM_URL', video_url: videoUrl },
    });
    if (!init.publish_id) throw new TikTokPublishError('TikTok não confirmou o início. Não tente duplicar este envio.', 502);
    providerPublishId = String(init.publish_id);
    await prisma.socialPublication.update({ where: { id: publication.id }, data: {
      status: 'PROCESSANDO', externalId: providerPublishId, lastError: null,
      privacyStatus: body.privacy,
      metadata: { delivery: 'PULL_FROM_URL', requestedAt: new Date().toISOString(),
        accountId: connection?.clientId, commercialDisclosure: Boolean(body.commercialDisclosure) },
    } });
    return noStore({ status: 'PROCESSANDO', message: 'TikTok recebeu a solicitação. Consulte o status até confirmar a publicação.' });
  } catch (error) {
    if (publicationId && initialized) {
      // Ambiguidade após iniciar a operação: manter bloqueado até checagem humana ou status remoto.
      try { await prisma.socialPublication.update({ where: { id: publicationId }, data: {
        status: 'PROCESSANDO', ...(providerPublishId ? { externalId: providerPublishId } : {}),
        lastError: 'Envio iniciado, confirmação pendente. Não reenviar sem verificar no TikTok.',
      } }); } catch { /* preservar erro original */ }
    }
    return safeFailure(error);
  }
}
