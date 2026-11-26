export const MAX_VIDEO_BYTES = 250 * 1024 * 1024;
export const readyStates = ['SELECIONADO', 'PRONTO'];
export class YouTubePublishError extends Error {
  readonly statusCode: number;
  constructor(message: string, statusCode = 400) { super(message); this.statusCode = statusCode; }
}
export type VideoForm = { contentId: string; channelId: string; title: string; description: string; categoryId: string;
  privacy: string; madeForKids: boolean; syntheticMedia: boolean; paidPromotion: boolean; consent: boolean };
export function validateForm(value: unknown): VideoForm {
  if (!value || typeof value !== 'object') throw new YouTubePublishError('Revise os dados do vídeo.');
  const body = value as Partial<VideoForm>;
  if (typeof body.contentId !== 'string' || !body.contentId || typeof body.channelId !== 'string' || !body.channelId ||
      typeof body.title !== 'string' || !body.title.trim() || [...body.title].length > 100 || /[<>]/.test(body.title) ||
      typeof body.description !== 'string' || Buffer.byteLength(body.description, 'utf8') > 5000 || /[<>]/.test(body.description) ||
      typeof body.categoryId !== 'string' || !/^\d+$/.test(body.categoryId) || !['private', 'unlisted', 'public'].includes(body.privacy || '') ||
      typeof body.madeForKids !== 'boolean' || typeof body.syntheticMedia !== 'boolean' || typeof body.paidPromotion !== 'boolean' || body.consent !== true)
    throw new YouTubePublishError('Informe título (até 100 caracteres), descrição (até 5.000 bytes), categoria, privacidade, público infantil e declarações. Confirme o envio.');
  return body as VideoForm;
}
export function safeSessionUrl(value: string): URL {
  let url: URL;
  try { url = new URL(value); } catch { throw new YouTubePublishError('O YouTube não retornou uma sessão de upload válida.', 502); }
  if (url.protocol !== 'https:' || url.hostname !== 'www.googleapis.com' || (url.port && url.port !== '443') || url.username || url.password || url.hash ||
      url.pathname !== '/upload/youtube/v3/videos' || !url.searchParams.has('upload_id')) throw new YouTubePublishError('Sessão de upload não reconhecida.', 502);
  return url;
}
export type UploadedVideo = { id?: string; snippet?: { channelId?: string }; status?: { uploadStatus?: string; privacyStatus?: string }; processingDetails?: { processingStatus?: string } };
export function publicationMetadata(value: unknown) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
export function validVideoId(id: unknown): id is string { return typeof id === 'string' && /^[A-Za-z0-9_-]{11}$/.test(id); }
export function providerState(video: UploadedVideo) {
  const state = video.status?.uploadStatus;
  const processing = video.processingDetails?.processingStatus;
  if (state === 'failed' || state === 'rejected' || state === 'deleted' || processing === 'failed' || processing === 'terminated') return 'ERRO';
  return (state === 'processed' || processing === 'succeeded') && ['private', 'unlisted', 'public'].includes(video.status?.privacyStatus || '') ? 'PUBLICADO' : 'PROCESSANDO';
}
