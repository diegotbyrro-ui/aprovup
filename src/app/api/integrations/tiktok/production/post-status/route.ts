import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { noStore, requestTikTok, requireProductionConnection, requirePublishingContext, safeFailure } from '@/lib/tiktokProductionR10';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
type TikTokStatus = { status?: string; fail_reason?: string; publicaly_available_post_id?: string[]; uploaded_bytes?: number };

export async function GET(request: NextRequest) {
  try {
    const contentId = request.nextUrl.searchParams.get('contentId') || '';
    const { publication, connection } = await requirePublishingContext(contentId);
    if (!publication) return noStore({ status: 'NAO_SELECIONADO' });
    if (publication.status === 'PUBLICADO') return noStore({ status: 'PUBLICADO', publishedAt: publication.publishedAt?.toISOString() || null });
    if (!publication.externalId) return noStore({ status: publication.status, error: publication.lastError || null });
    const connected = requireProductionConnection(connection);
    const status = await requestTikTok<TikTokStatus>(connected, '/v2/post/publish/status/fetch/', { publish_id: publication.externalId });
    const state = String(status.status || '');
    if (state === 'PUBLISH_COMPLETE') {
      await prisma.socialPublication.updateMany({ where: { id: publication.id, externalId: publication.externalId },
        data: { status: 'PUBLICADO', publishedAt: new Date(), lastError: null,
          metadata: { providerStatus: state, publicPostIds: status.publicaly_available_post_id || [] } } });
      return noStore({ status: 'PUBLICADO', providerStatus: state });
    }
    if (state === 'FAILED') {
      await prisma.socialPublication.updateMany({ where: { id: publication.id, externalId: publication.externalId },
        data: { status: 'ERRO', lastError: 'TikTok recusou o processamento. Revise o aplicativo antes de tentar outro envio.' } });
      return noStore({ status: 'ERRO', providerStatus: state });
    }
    return noStore({ status: 'PROCESSANDO', providerStatus: state || 'INDEFINIDO' });
  } catch (error) { return safeFailure(error); }
}
