'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';

type Creator = {
  account?: string; username?: string | null; privacyOptions?: string[]; maxDuration?: number | null;
  commentsDisabled?: boolean; duetDisabled?: boolean; stitchDisabled?: boolean; error?: string;
};
type Publication = { status?: string; providerStatus?: string; error?: string; message?: string };
const names: Record<string, string> = {
  PUBLIC_TO_EVERYONE: 'Público', MUTUAL_FOLLOW_FRIENDS: 'Amigos',
  FOLLOWER_OF_CREATOR: 'Seguidores', SELF_ONLY: 'Somente eu',
};
export function TikTokProductionPublishPanel({ contentId, clientId, caption, videoUrl, initialStatus }: {
  contentId: string; clientId: string; caption: string; videoUrl: string; initialStatus: string;
}) {
  const [creator, setCreator] = useState<Creator | null>(null);
  const [status, setStatus] = useState<Publication>({ status: initialStatus });
  const [title, setTitle] = useState(caption);
  const [privacy, setPrivacy] = useState('');
  const [duration, setDuration] = useState<number | null>(null);
  const [allowComment, setAllowComment] = useState(false);
  const [allowDuet, setAllowDuet] = useState(false);
  const [allowStitch, setAllowStitch] = useState(false);
  const [commercialDisclosure, setCommercialDisclosure] = useState(false);
  const [ownBrand, setOwnBrand] = useState(false);
  const [brandedContent, setBrandedContent] = useState(false);
  const [musicConsent, setMusicConsent] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const statusUrl = `/api/integrations/tiktok/production/post-status?contentId=${encodeURIComponent(contentId)}`;
  const creatorUrl = `/api/integrations/tiktok/production/creator-info?contentId=${encodeURIComponent(contentId)}`;

  const refreshStatus = useCallback(async () => {
    const res = await fetch(statusUrl, { cache: 'no-store' });
    const data = await res.json() as Publication;
    if (!res.ok) throw new Error(data.error || 'Falha ao consultar status do TikTok.');
    setStatus(data);
  }, [statusUrl]);

  useEffect(() => {
    let mounted = true;
    fetch(creatorUrl, { cache: 'no-store' })
      .then(async res => { const data = await res.json() as Creator; if (!res.ok) throw new Error(data.error || 'Não foi possível consultar a conta TikTok.'); return data; })
      .then(data => { if (mounted) setCreator(data); })
      .catch(error => { if (mounted) setCreator({ error: error instanceof Error ? error.message : 'Conta indisponível.' }); });
    if (['PUBLICANDO', 'PROCESSANDO', 'PUBLICADO', 'ERRO'].includes(initialStatus)) {
      fetch(statusUrl, { cache: 'no-store' }).then(res => res.json()).then((data: Publication) => {
        if (mounted) setStatus(data);
      }).catch(() => {});
    }
    return () => { mounted = false; };
  }, [creatorUrl, initialStatus, statusUrl]);

  const blockedStatus = ['PUBLICANDO', 'PROCESSANDO', 'PUBLICADO', 'ERRO'].includes(status.status || '');
  const commercialValid = commercialDisclosure ? (ownBrand || brandedContent) : (!ownBrand && !brandedContent);
  const privacyValid = Boolean(privacy && creator?.privacyOptions?.includes(privacy) && !(brandedContent && privacy === 'SELF_ONLY'));
  const durationValid = duration !== null && Number.isFinite(duration) && duration > 0 && (!creator?.maxDuration || duration <= creator.maxDuration);
  const ready = Boolean(!busy && !blockedStatus && !creator?.error && creator?.account && privacyValid && durationValid && commercialValid && title.length <= 2200 && musicConsent && confirmed);

  async function publish() {
    if (!ready) return;
    if (!window.confirm(`Enviar este vídeo para o TikTok de ${creator?.account} com visibilidade ${names[privacy] || privacy}?`)) return;
    setBusy(true); setMessage('');
    try {
      const res = await fetch('/api/integrations/tiktok/production/post', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contentId, title, privacy, durationSec: duration, consent: confirmed,
          musicConsent, allowComment, allowDuet, allowStitch, commercialDisclosure, ownBrand, brandedContent }),
      });
      const data = await res.json() as Publication;
      if (!res.ok) throw new Error(data.error || 'O TikTok não confirmou o envio.');
      setStatus({ status: 'PROCESSANDO' });
      setMessage(data.message || 'Envio iniciado. Aguarde a confirmação do TikTok.');
      await refreshStatus();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Não foi possível publicar.');
      // Resultado remoto possivelmente incerto: consultar status, nunca reenviar automaticamente.
      try { await refreshStatus(); } catch { setStatus({ status: 'PROCESSANDO' }); }
    } finally { setBusy(false); }
  }

  async function check() {
    setBusy(true); setMessage('');
    try { await refreshStatus(); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Falha na verificação.'); }
    finally { setBusy(false); }
  }

  return <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
    <div className="flex items-start justify-between gap-2">
      <div><p className="text-sm font-black text-slate-950">TikTok</p>
        <p className="text-[11px] text-slate-500">Publicação oficial · {creator?.account || 'Verificando conta...'}</p></div>
      <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-700">{status.status === 'PUBLICADO' ? 'Publicado' : status.status === 'PROCESSANDO' ? 'Processando' : status.status === 'PUBLICANDO' ? 'Enviando' : status.status === 'ERRO' ? 'Verificar falha' : 'Preparar'}</span>
    </div>
    {creator?.error ? <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
      {creator.error}<div className="mt-2"><Link className="font-bold underline" href={`/clientes/${encodeURIComponent(clientId)}/tiktok`}>Conectar ou reconectar TikTok Live</Link></div></div> : null}
    {status.status === 'PUBLICADO' ? <p className="text-xs font-bold text-emerald-700">O TikTok confirmou a publicação do vídeo.</p> : null}
    {blockedStatus ? <div className="space-y-2">
      <p className="text-xs text-slate-600">{status.status === 'ERRO' ? 'Houve falha. Confira o vídeo na conta antes de solicitar um novo envio.' : status.status === 'PUBLICADO' ? 'Publicação concluída.' : 'A publicação foi iniciada. Não envie outra cópia enquanto o TikTok não responder.'}</p>
      <button type="button" disabled={busy} onClick={() => void check()} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-800">{busy ? 'Consultando...' : 'Atualizar status no TikTok'}</button>
    </div> : <>
      <p className="text-xs text-slate-500">Confira o vídeo e escolha as opções de publicação. O TikTok exige confirmação antes do envio.</p>
      <video src={videoUrl} controls playsInline preload="metadata" className="aspect-video max-h-56 w-full rounded-lg bg-slate-950 object-contain"
        onLoadedMetadata={e => { const d = e.currentTarget.duration; setDuration(Number.isFinite(d) && d > 0 ? d : null); }}
        onError={() => setDuration(null)} />
      <p className="text-[11px] text-slate-500">{duration == null ? 'Conferindo duração...' : `Duração: ${Math.ceil(duration)} s`}{creator?.maxDuration ? ` · Máximo: ${creator.maxDuration} s` : ''}</p>
      <label className="block text-xs font-bold text-slate-700">Legenda do TikTok
        <textarea value={title} onChange={e => setTitle(e.target.value)} maxLength={2200} rows={3} className="mt-1 w-full resize-y rounded-lg border border-slate-200 p-2 text-sm font-normal text-slate-900" /></label>
      <label className="block text-xs font-bold text-slate-700">Quem pode assistir?
        <select value={privacy} onChange={e => setPrivacy(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2 text-sm font-normal text-slate-900">
          <option value="">Escolher privacidade</option>
          {(creator?.privacyOptions || []).map(v => <option key={v} value={v} disabled={brandedContent && v === 'SELF_ONLY'}>{names[v] || v}</option>)}
        </select></label>
      <div className="space-y-2 text-xs text-slate-700"><b>Permissões de interação</b>
        {([{ text: 'Permitir comentários', value: allowComment, set: setAllowComment, disabled: Boolean(creator?.commentsDisabled) },
           { text: 'Permitir Dueto', value: allowDuet, set: setAllowDuet, disabled: Boolean(creator?.duetDisabled) },
           { text: 'Permitir Costura', value: allowStitch, set: setAllowStitch, disabled: Boolean(creator?.stitchDisabled) }]).map(x =>
          <label key={x.text} className={`flex items-center gap-2 ${x.disabled ? 'text-slate-400' : ''}`}><input type="checkbox" checked={x.value} onChange={e => x.set(e.target.checked)} disabled={x.disabled}/>{x.text}{x.disabled ? ' (indisponível na conta)' : ''}</label>)}</div>
      <div className="space-y-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
        <label className="flex items-center gap-2"><input type="checkbox" checked={commercialDisclosure} onChange={e => { setCommercialDisclosure(e.target.checked); if (!e.target.checked) { setOwnBrand(false); setBrandedContent(false); } }} />O vídeo promove marca, produto ou serviço</label>
        {commercialDisclosure ? <div className="ml-5 space-y-2">
          <label className="flex items-center gap-2"><input type="checkbox" checked={ownBrand} onChange={e => setOwnBrand(e.target.checked)}/>Minha marca (conteúdo promocional)</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={brandedContent} onChange={e => { setBrandedContent(e.target.checked); if (e.target.checked && privacy === 'SELF_ONLY') setPrivacy(''); }}/>Marca de terceiros / parceria paga</label>
          {brandedContent ? <p>Parceria paga não pode ser publicada como “Somente eu”.</p> : null}
        </div> : null}
      </div>
      <label className="flex items-start gap-2 text-xs text-slate-700"><input className="mt-1" type="checkbox" checked={musicConsent} onChange={e => setMusicConsent(e.target.checked)}/><span>Ao publicar, concordo com a <a className="font-bold underline" target="_blank" rel="noopener noreferrer" href="https://www.tiktok.com/legal/page/global/music-usage-confirmation/en">Confirmação de uso de música</a> do TikTok{brandedContent ? ' e com a política de conteúdo comercial' : ''}.</span></label>
      <label className="flex items-start gap-2 text-xs text-slate-700"><input className="mt-1" type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)}/><span>Revisei a prévia e a legenda. Autorizo o envio para <b>{creator?.account || 'a conta conectada'}</b> na privacidade selecionada.</span></label>
      <button type="button" disabled={!ready} onClick={() => void publish()} className="w-full rounded-lg bg-slate-950 px-4 py-3 text-xs font-bold text-white disabled:opacity-40">{busy ? 'Enviando...' : 'Publicar no TikTok'}</button>
      <p className="text-[10px] text-slate-500">A publicação depende da autorização LIVE e da verificação do endereço de vídeo pelo TikTok. Pode levar alguns minutos para aparecer na conta.</p>
    </>}
    {message ? <p role="status" className="rounded-lg bg-slate-50 p-2 text-xs text-slate-700">{message}</p> : null}
  </section>;
}
