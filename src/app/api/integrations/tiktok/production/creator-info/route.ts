import { NextRequest } from 'next/server';
import { getCreator, noStore, requireProductionConnection, requirePublishingContext, safeFailure, verifiedVideoUrl } from '@/lib/tiktokProductionR10';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const contentId = request.nextUrl.searchParams.get('contentId') || '';
    const { content, publication, connection } = await requirePublishingContext(contentId);
    if (content.status !== 'PRONTO_PARA_POSTAR' || !publication?.selected)
      return noStore({ error: 'Este vídeo não está selecionado para publicação TikTok.' }, 409);
    if (!content.finalMediaUrl || !String(content.finalMediaType || '').startsWith('video/'))
      return noStore({ error: 'Este conteúdo precisa de um vídeo final para o TikTok.' }, 409);
    const connected = requireProductionConnection(connection);
    // A configuração de URL é conferida antes de oferecer uma publicação que seria rejeitada pelo provedor.
    verifiedVideoUrl(content.finalMediaUrl);
    const creator = await getCreator(connected);
    return noStore({
      account: creator.creator_nickname || connected.accountName || 'Conta TikTok',
      username: creator.creator_username || null,
      privacyOptions: Array.isArray(creator.privacy_level_options) ? creator.privacy_level_options : [],
      maxDuration: creator.max_video_post_duration_sec ?? null,
      commentsDisabled: Boolean(creator.comment_disabled), duetDisabled: Boolean(creator.duet_disabled),
      stitchDisabled: Boolean(creator.stitch_disabled),
      status: publication.status, lastError: publication.lastError,
    });
  } catch (error) { return safeFailure(error); }
}
