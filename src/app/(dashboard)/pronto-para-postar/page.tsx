import { requireSaasFeature } from '@/lib/saasAccess';
import { prisma } from '@/lib/prisma';
import { requireAgencyContext } from '@/lib/tenant';
import { requirePermission } from '@/lib/userAccess';
import { canAccessClient } from '@/lib/clientAccess';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { markContentAsPublished } from './actions';
import { InstagramPublishButton } from '@/components/instagram/InstagramPublishButton';
import { InstagramScheduleControl } from '@/components/instagram/InstagramScheduleControl';
import { ReadyPostComposer } from '@/components/content/ReadyPostComposer';
import { SocialAnalyticsNavigation } from '@/components/social/SocialAnalyticsNavigation';
import { TikTokProductionPublishPanel } from '@/components/tiktok/TikTokProductionPublishPanel';
import { YouTubeProductionPublishPanel } from '@/components/youtube/YouTubeProductionPublishPanel';

import {
    MultiPlatformSelector,
} from './MultiPlatformSelector';

const priorityLabels: Record<string, string> = {
    BAIXA: 'Baixa',
    MEDIA: 'Média',
    ALTA: 'Alta',
    URGENTE: 'Urgente',
};

const priorityClasses: Record<string, string> = {
    BAIXA: 'bg-slate-100 text-slate-600 border-slate-200',
    MEDIA: 'bg-blue-50 text-blue-700 border-blue-100',
    ALTA: 'bg-orange-100 text-orange-700 border-orange-200',
    URGENTE: 'bg-red-100 text-red-700 border-red-200',
};

const areaLabels: Record<string, string> = {
    GERAL: 'Geral',
    SOCIAL_MEDIA: 'Social Media',
    SOCIAL_DESIGN: 'Design',
    DESIGN: 'Design',
    AUDIOVISUAL: 'Filmmaker',
    FILMMAKER: 'Filmmaker',
};

function formatDate(date: Date | null) {
    if (!date) return 'Sem data';

    return new Date(date).toLocaleDateString('pt-BR', {
        weekday: 'short',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    });
}

function formatShortDate(date: Date | null) {
    if (!date) return 'Sem data';

    return new Date(date).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
    });
}

function getDateKey(date: Date | null) {
    if (!date) return 'sem-data';
    return new Date(date).toISOString().split('T')[0];
}

function isLate(date: Date | null) {
    if (!date) return false;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const current = new Date(date);
    current.setHours(0, 0, 0, 0);

    return current < today;
}

export default async function ProntoParaPostarPage({
    searchParams,
}: {
    searchParams: Promise<{
        cliente?: string;
    }>;
}) {
  await requireSaasFeature('socialPosting');

    const socialUser =
        await requirePermission(
            'social.manage'
        );

    const {
        agencyId,
    } =
        await requireAgencyContext();

    const params = await searchParams;

    const selectedClient =
        String(
            params.cliente ||
            ''
        ).trim();

    const agencyClients = await prisma.client.findMany({
        where: {
            agencyId,
        },

        orderBy: {
            name: 'asc',
        },
    });


    const clients =
        agencyClients.filter(
            (client) =>
                canAccessClient(
                    socialUser,
                    client
                )
        );


    const accessibleClientIds =
        clients.map(
            (client) =>
                client.id
        );


    if (
        !selectedClient ||
        !accessibleClientIds.includes(
            selectedClient
        )
    ) {
        redirect(
            '/clientes'
        );
    }


    const selectedClientName =
        clients.find(
            (client) =>
                client.id ===
                selectedClient
        )?.name ||
        'Cliente';

    const contents = await prisma.content.findMany({
        where: {
            client: {
                agencyId,

                id: {
                    in:
                        accessibleClientIds,
                },
            },

            status: 'PRONTO_PARA_POSTAR',
            NOT: {
                format: {
                    contains: 'STORY',
                    mode: 'insensitive',
                },
            },
            clientId:
                selectedClient,
        },
        include: {
            client: {
                include: {
                    instagramConnection: true,
                },
            },

            instagramPublication: true,

            socialPublications: {
                orderBy: {
                    platform:
                        'asc',
                },
            },

            instagramMediaAssets: {
                orderBy: {
                    position: 'asc',
                },
            },
        },
        orderBy: [
            {
                plannedDate: 'asc',
            },
            {
                createdAt: 'desc',
            },
        ],
    });

    const urgentContents = contents.filter(
        (content) => (content.priority || 'MEDIA') === 'URGENTE'
    );

    const highPriorityContents = contents.filter(
        (content) => (content.priority || 'MEDIA') === 'ALTA'
    );

    const lateContents = contents.filter((content) => isLate(content.plannedDate));

    const designContents = contents.filter(
        (content) =>
            ['DESIGN', 'SOCIAL_DESIGN'].includes(
                content.area || ''
            )
    );

    const filmmakerContents = contents.filter(
        (content) =>
            ['FILMMAKER', 'AUDIOVISUAL'].includes(
                content.area || ''
            )
    );

    const contentsByDate = contents.reduce<Record<string, typeof contents>>(
        (acc, content) => {
            const key = getDateKey(content.plannedDate);

            if (!acc[key]) {
                acc[key] = [];
            }

            acc[key].push(content);

            return acc;
        },
        {}
    );

    const dateKeys = Object.keys(contentsByDate).sort();

    const hasActiveFilters = true;

    return (
        <div className="space-y-6">
            <SocialAnalyticsNavigation clientId={selectedClient} />
            <section className="rounded-2xl border border-slate-200 bg-white px-5 py-5 shadow-sm sm:px-6">
 <div className="flex flex-wrap items-center justify-between gap-3">
   <div>
     <p className="text-[10px] font-black uppercase tracking-[0.16em] text-indigo-600">Central de publicação</p>
     <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">Pronto para Postar</h1>
     <p className="mt-1 text-sm text-slate-500">Revise o conteúdo, selecione as redes e publique.</p>
   </div>
   <div className="flex flex-wrap gap-2">
      <details className="relative"><summary className="cursor-pointer list-none rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700">Configurações ▾</summary>
        <div className="absolute right-0 z-20 mt-2 flex min-w-44 flex-col rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
          <Link href={'/clientes/' + encodeURIComponent(selectedClient) + '/tiktok'} className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Conectar TikTok</Link>
          <Link href={'/clientes/' + encodeURIComponent(selectedClient) + '/youtube'} className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Conectar YouTube</Link>
          <Link href="/conteudos/kanban" className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Produção geral</Link>
        </div>
      </details>
      <Link href="/conteudos/novo" className="rounded-lg bg-slate-950 px-4 py-2 text-xs font-bold text-white">+ Novo conteúdo</Link>
   </div>
 </div>
</section>
            <section className="grid grid-cols-2 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1 shadow-sm">
                <Link
                    href={
`/pronto-para-postar?cliente=${encodeURIComponent(selectedClient)}`
                    }
                    className="rounded-xl bg-slate-950 px-4 py-3 text-center text-sm font-black text-white shadow-sm"
                >
                    Feed
                </Link>

                <Link
                    href={
`/pronto-para-postar/stories?cliente=${encodeURIComponent(selectedClient)}`
                    }
                    className="rounded-xl px-4 py-3 text-center text-sm font-black text-slate-500 hover:bg-fuchsia-50 hover:text-fuchsia-700"
                >
                    Stories
                </Link>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
  <form action="/pronto-para-postar" method="GET" className="flex flex-col gap-3 sm:flex-row sm:items-end">
   <label className="min-w-0 flex-1 text-xs font-semibold text-slate-600">Cliente
    <select name="cliente" defaultValue={selectedClient} className="mt-1 block h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900">
      {clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
    </select>
   </label>
   <button type="submit" className="h-10 rounded-lg bg-slate-950 px-5 text-xs font-bold text-white">Aplicar</button>
  </form>
 </section>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-1 text-xs font-semibold text-slate-500">
    <span><strong className="text-slate-900">{contents.length}</strong> prontos</span>
    <span className="text-red-600"><strong>{lateContents.length}</strong> com data vencida</span>
    <span>{urgentContents.length} urgentes</span>
    <span className="ml-auto">{selectedClientName}</span>
 </div>
            {contents.length === 0 ? (
                <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                    <h2 className="text-lg font-bold text-slate-900">
                        Nenhum conteúdo pronto para postar.
                    </h2>

                    <p className="mt-2 text-sm text-slate-500">
                        Quando uma peça final for aprovada pelo cliente, ela aparecerá aqui.
                    </p>

                    <div className="mt-5 flex justify-center">
                        <Link
                            href="/conteudos/kanban"
                            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800"
                        >
                            Ver Produção Geral
                        </Link>
                    </div>
                </section>
            ) : (
                <section className="space-y-5">
                    {dateKeys.map((dateKey) => {
                        const dayContents = contentsByDate[dateKey];
                        const dayDate =
                            dateKey === 'sem-data' ? null : new Date(`${dateKey}T12:00:00`);

                        return (
                            <div
                                key={dateKey}
                                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                            >
                                <div className="flex flex-col gap-2 border-b border-slate-100 bg-slate-50 p-5 sm:flex-row sm:items-center sm:justify-between">
                                    <div>
                                        <h2 className="text-xl font-bold text-slate-900">
                                            {formatDate(dayDate)}
                                        </h2>

                                        <p className="mt-1 text-sm text-slate-500">
                                            {dayContents.length} conteúdo(s) pronto(s) para publicação.
                                        </p>
                                    </div>

                                    {dayDate && isLate(dayDate) && (
                                        <span className="w-fit rounded-full border border-red-200 bg-red-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-red-700">
                                            Data vencida
                                        </span>
                                    )}
                                </div>

                                <div className="divide-y divide-slate-100">
                                    {dayContents.map((content) => {
                                        const priority = content.priority || 'MEDIA';
                                        const area = content.area || 'GERAL';
                                        const late = isLate(content.plannedDate);
                                        const publishAction = markContentAsPublished.bind(
                                            null,
                                            content.id
                                        );

                                        const instagramConnection =
                                            content.client
                                                ?.instagramConnection;

                                        const hasFinalMedia =
                                            Boolean(
                                                content.finalMediaUrl ||
                                                content.instagramMediaAssets.length >= 2
                                            );

                                        const hasCaption =
                                            Boolean(
                                                content.caption
                                                    ?.trim()
                                            );

                                        const instagramReady =
                                            Boolean(
                                                instagramConnection &&
                                                hasFinalMedia
                                            );

                                        const publicationStatus =
                                            content.instagramPublication
                                                ?.status ||
                                            'NAO_PREPARADO';


                                        const instagramPlatformSelection =
                                            content.socialPublications.find(
                                                (
                                                    publication
                                                ) =>
                                                    publication.platform ===
                                                    'INSTAGRAM'
                                            );


                                        const instagramSelected =
                                            instagramPlatformSelection
                                                ? instagramPlatformSelection.selected
                                                : true;


                                        const normalizedFormat =
                                            String(
                                                content.format ||
                                                ''
                                            )
                                                .trim()
                                                .toUpperCase();

                                        const isCarousel =
                                            normalizedFormat.includes(
                                                'CARROSSEL'
                                            ) ||
                                            normalizedFormat.includes(
                                                'CAROUSEL'
                                            ) ||
                                            normalizedFormat.includes(
                                                'ALBUM'
                                            ) ||
                                            content.finalMediaType ===
                                                'carousel/image' ||
                                            content
                                                .instagramMediaAssets
                                                .length >
                                                1;

                                        const isImageMedia =
                                            String(
                                                content.finalMediaType ||
                                                ''
                                            ).startsWith(
                                                'image/'
                                            );

                                        const isReel =
                                            normalizedFormat.includes(
                                                'REEL'
                                            ) ||
                                            normalizedFormat ===
                                                'VIDEO' ||
                                            normalizedFormat ===
                                                'VÍDEO';

                                        const isStory =
                                            normalizedFormat.includes(
                                                'STORY'
                                            );

                                        const isVideoMedia =
                                            String(
                                                content.finalMediaType ||
                                                ''
                                            ).startsWith(
                                                'video/'
                                            );

                                        const previewImageUrl =
                                            isCarousel
                                                ? content.instagramMediaAssets[0]?.url || null
                                                : content.finalCoverUrl ||
                                                  (isImageMedia
                                                      ? content.finalMediaUrl
                                                      : null);

                                        const previewVideoUrl =
                                            !isCarousel &&
                                            isVideoMedia
                                                ? content.finalMediaUrl
                                                : null;

                                        const carouselMediaCount =
                                            content
                                                .instagramMediaAssets
                                                .length;

                                        const canPublishInstagram =
                                            Boolean(
                                                instagramSelected &&
                                                instagramConnection &&
                                                (
                                                    isCarousel
                                                        ? carouselMediaCount >= 2
                                                        : isReel
                                                            ? Boolean(
                                                                content.finalMediaUrl &&
                                                                isVideoMedia
                                                            )
                                                            : isStory
                                                                ? Boolean(
                                                                    content.finalMediaUrl &&
                                                                    (
                                                                        isImageMedia ||
                                                                        isVideoMedia
                                                                    )
                                                                )
                                                                : Boolean(
                                                                    content.finalMediaUrl &&
                                                                    isImageMedia
                                                                )
                                                )
                                            );

                                        const publishDisabledReason =
                                            !instagramSelected
                                                ? 'Instagram não foi selecionado para este conteúdo.'
                                                : !instagramConnection
                                                    ? 'Instagram não conectado.'
                                                : isCarousel &&
                                                  carouselMediaCount < 2
                                                    ? 'Envie pelo menos 2 imagens do carrossel.'
                                                    : isStory &&
                                                      !Boolean(
                                                          content.finalMediaUrl &&
                                                          (
                                                              isImageMedia ||
                                                              isVideoMedia
                                                          )
                                                      )
                                                        ? 'Story precisa de arquivo final de imagem ou vídeo.'
                                                        : !hasFinalMedia
                                                            ? 'Material final ausente.'
                                                            : isReel &&
                                                              !isVideoMedia
                                                                ? 'Reel precisa de arquivo final de vídeo.'
                                                                : !isCarousel &&
                                                                  !isReel &&
                                                                  !isStory &&
                                                                  !isImageMedia
                                                                    ? 'Formato de mídia ainda não suportado.'
                                                                    : undefined;

                                        return (
                                            <details key={content.id} className="group border-b border-slate-100 bg-white last:border-b-0 open:bg-slate-50/40">
  <summary className="flex cursor-pointer list-none items-center gap-4 px-5 py-4 hover:bg-slate-50">
    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100 text-[10px] font-black text-slate-500">
       {previewImageUrl ? <img src={previewImageUrl} alt="" className="h-full w-full object-cover" /> : isVideoMedia ? 'VÍDEO' : 'ARTE'}
    </div>
    <div className="min-w-0 flex-1"><h3 className="truncate text-sm font-bold text-slate-950">{content.title}</h3>
      <p className="mt-1 truncate text-xs text-slate-500">{content.client?.name || 'Cliente'} · {content.format || 'Publicação'} · {formatShortDate(content.plannedDate)}</p>
    </div>
    {late ? <span className="hidden rounded-md bg-red-50 px-2 py-1 text-[10px] font-bold text-red-700 sm:inline">Vencido</span> : null}
    <span className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-900 group-open:bg-slate-950 group-open:text-white">Preparar ▾</span>
  </summary>
  <div className="border-t border-slate-100 p-5">
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
                                                    <div className="space-y-4">
                                                        <div className="hidden">
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <Link
                                                                    href={`/conteudos/${content.id}`}
                                                                    className="text-lg font-bold text-slate-900 hover:text-blue-600 hover:underline"
                                                                >
                                                                    {content.title}
                                                                </Link>

                                                                <StatusBadge status={content.status} />

                                                                {late && (
                                                                    <span className="rounded-full border border-red-200 bg-red-100 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-red-700">
                                                                        Atrasado
                                                                    </span>
                                                                )}

                                                                <span
                                                                    className={`rounded-full border px-2 py-1 text-[10px] font-bold uppercase tracking-wide ${priorityClasses[priority] ||
                                                                        priorityClasses.MEDIA
                                                                        }`}
                                                                >
                                                                    {priorityLabels[priority] || priority}
                                                                </span>
                                                            </div>

                                                            <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-500">
                                                                <span>
                                                                    Cliente:{' '}
                                                                    <strong className="text-slate-700">
                                                                        {content.client?.name || 'Não informado'}
                                                                    </strong>
                                                                </span>

                                                                <span>•</span>

                                                                <span>
                                                                    Área:{' '}
                                                                    <strong className="text-slate-700">
                                                                        {areaLabels[area] || area}
                                                                    </strong>
                                                                </span>

                                                                <span>•</span>

                                                                <span>
                                                                    Data:{' '}
                                                                    <strong
                                                                        className={
                                                                            late ? 'text-red-700' : 'text-slate-700'
                                                                        }
                                                                    >
                                                                        {formatShortDate(content.plannedDate)}
                                                                    </strong>
                                                                </span>

                                                                {content.responsible && (
                                                                    <>
                                                                        <span>•</span>
                                                                        <span>
                                                                            Responsável:{' '}
                                                                            <strong className="text-slate-700">
                                                                                {content.responsible}
                                                                            </strong>
                                                                        </span>
                                                                    </>
                                                                )}

                                                                {content.format && (
                                                                    <>
                                                                        <span>•</span>
                                                                        <span>
                                                                            Formato:{' '}
                                                                            <strong className="text-slate-700">
                                                                                {content.format}
                                                                            </strong>
                                                                        </span>
                                                                    </>
                                                                )}

                                                                {content.platform && (
                                                                    <>
                                                                        <span>•</span>
                                                                        <span>
                                                                            Plataforma:{' '}
                                                                            <strong className="text-slate-700">
                                                                                {content.platform}
                                                                            </strong>
                                                                        </span>
                                                                    </>
                                                                )}
                                                            </div>
                                                        </div>


                                                        <ReadyPostComposer
                                                            contentId={content.id}
                                                            clientName={
                                                                content.client?.name ||
                                                                'Cliente'
                                                            }
                                                            username={
                                                                instagramConnection?.username ||
                                                                null
                                                            }
                                                            format={
                                                                content.format ||
                                                                'Publicação'
                                                            }
                                                            initialCaption={
                                                                content.caption ||
                                                                ''
                                                            }
                                                            isCarousel={
                                                                isCarousel
                                                            }
                                                            assets={
                                                                content.instagramMediaAssets.map(
                                                                    (asset) => ({
                                                                        id:
                                                                            asset.id,

                                                                        url:
                                                                            asset.url,

                                                                        mimeType:
                                                                            asset.mimeType ||
                                                                            '',

                                                                        position:
                                                                            asset.position,
                                                                    })
                                                                )
                                                            }
                                                            previewImageUrl={
                                                                previewImageUrl
                                                            }
                                                            previewVideoUrl={
                                                                previewVideoUrl
                                                            }
                                                            hasFinalMedia={
                                                                hasFinalMedia
                                                            }
                                                            canReplaceVideo={
                                                                Boolean(
                                                                    previewVideoUrl
                                                                )
                                                            }
                                                        />
                                                        {content.fileLinks && (
                                                            <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                                                                <p className="text-xs font-bold uppercase tracking-wider text-blue-500">
                                                                    Material / Anexo
                                                                </p>

                                                                <p className="mt-2 break-all text-sm text-blue-700">
                                                                    {content.fileLinks}
                                                                </p>

                                                                <a
                                                                    href={content.fileLinks}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="mt-3 inline-flex rounded-md bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700"
                                                                >
                                                                    Abrir material
                                                                </a>
                                                            </div>
                                                        )}
                                                    </div>

                                                    <aside className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">

                                                        <MultiPlatformSelector
                                                            contentId={
                                                                content.id
                                                            }
                                                            hasVideo={
                                                                Boolean(
                                                                    content.finalMediaUrl &&
                                                                    isVideoMedia
                                                                )
                                                            }
                                                            instagramLegacyStatus={
                                                                publicationStatus
                                                            }
                                                            publications={
                                                                content.socialPublications.map(
                                                                    (
                                                                        publication
                                                                    ) => ({
                                                                        platform:
                                                                            publication.platform,

                                                                        selected:
                                                                            publication.selected,

                                                                        status:
                                                                            publication.status,

                                                                        lastError:
                                                                            publication.lastError,
                                                                    })
                                                                )
                                                            }
                                                        />

                                                        {content.socialPublications.some(p => p.platform === 'TIKTOK' && p.selected) ? (
    <TikTokProductionPublishPanel contentId={content.id} clientId={content.clientId}
      caption={content.caption || ''} videoUrl={content.finalMediaUrl || ''}
      initialStatus={content.socialPublications.find(p => p.platform === 'TIKTOK')?.status || 'SELECIONADO'} />
  ) : null}

                                                        {content.socialPublications.some(p => p.platform === 'YOUTUBE' && p.selected) ? (
    <YouTubeProductionPublishPanel contentId={content.id} clientId={content.clientId}
      initialTitle={content.title || ''} caption={content.caption || ''}
      initialStatus={content.socialPublications.find(p => p.platform === 'YOUTUBE')?.status || 'SELECIONADO'} />
  ) : null}

                                                        {instagramSelected ? (
  <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><p className="text-sm font-black text-slate-950">Instagram</p>
           <p className="mt-0.5 text-[11px] text-slate-500">{instagramConnection?.username ? '@' + instagramConnection.username : 'Conecte uma conta para publicar'}</p>
        </div>
        <span className={instagramConnection ? 'text-[10px] font-bold text-emerald-700' : 'text-[10px] font-bold text-amber-700'}>{instagramConnection ? 'Conectado' : 'Pendente'}</span>
      </div>
      <div className="mt-3 grid gap-2">
        <InstagramPublishButton contentId={content.id} enabled={canPublishInstagram} disabledReason={publishDisabledReason} scheduled={publicationStatus === 'AGENDADO'} />
        <InstagramScheduleControl contentId={content.id} enabled={canPublishInstagram} disabledReason={publishDisabledReason} scheduledFor={content.instagramPublication?.scheduledFor?.toISOString() || null} publicationStatus={publicationStatus} />
      </div>
      <p className="mt-2 text-[10px] text-slate-500">{instagramReady ? (hasCaption ? 'Material e legenda prontos.' : 'Material pronto. Legenda opcional.') : publishDisabledReason || 'Confira o material e a conexão.'}</p>
   </div>
) : null}

                                                        <details className="rounded-xl border border-slate-200 bg-white p-3">
       <summary className="cursor-pointer text-xs font-bold text-slate-700">Mais opções ▾</summary>
       <div className="mt-3 grid gap-2">
          <Link href={'/conteudos/' + content.id} className="rounded-lg border border-slate-200 px-3 py-2 text-center text-xs font-bold text-slate-700">Abrir conteúdo</Link>
          <Link href={'/clientes/' + content.clientId + '/visao'} className="rounded-lg border border-slate-200 px-3 py-2 text-center text-xs font-bold text-slate-700">Visão do cliente</Link>
          <form action={publishAction}>
              <button type="submit" className="w-full rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700">Marcar como publicado</button>
          </form>
       </div>
   </details>
                                                    </aside>
    </div>
  </div>
</details>
);
})}
                                </div>
                            </div>
                        );
                    })}
                </section>
            )}
        </div>
    );
}
