/**
 * R8: atraso de producao (Design e Audiovisual).
 * Publicacao confirmada em qualquer plataforma comprova que o material foi feito.
 * Nenhuma escrita no banco. Pendencias de postagem seguem na Social Media.
 */
export type ProductionPublicationSnapshot = {
  status: string;
  productionDeadline?: Date | string | null;
  plannedDate?: Date | string | null;
  instagramPublication?: { status: string } | null;
  instagramStoryPublication?: { status: string } | null;
  socialPublications?: { status: string; selected?: boolean }[];
};

const completedStages = new Set([
  'DESIGN_ANALISE',
  'FILMMAKER_ANALISE',
  'ENVIADO_CLIENTE',
  'ALTERACAO_SOLICITADA',
  'PRONTO_PARA_POSTAR',
  'PUBLICADO',
  'PUBLICADO_MANUALMENTE',
]);

/** Aprovacao de pauta (APROVADO) nao e comprovante de entrega. */
export function isProductionCompleted(content: ProductionPublicationSnapshot): boolean {
  if (completedStages.has(content.status)) return true;
  if (content.instagramPublication?.status === 'PUBLICADO') return true;
  if (content.instagramStoryPublication?.status === 'PUBLICADO') return true;
  // Uma plataforma ja publicada comprova a entrega da producao, mesmo se
  // ainda existirem publicacoes pendentes em outras plataformas.
  return Boolean(content.socialPublications?.some((post) => post.status === 'PUBLICADO'));
}

/** Considera somente o prazo interno; plannedDate e de responsabilidade editorial. */
export function isProductionOverdue(
  content: ProductionPublicationSnapshot,
  now: Date = new Date(),
): boolean {
  if (isProductionCompleted(content) || !content.productionDeadline) return false;
  const due = new Date(content.productionDeadline).getTime();
  return Number.isFinite(due) && due < now.getTime();
}
