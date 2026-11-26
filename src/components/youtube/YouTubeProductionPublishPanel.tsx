'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

type State = { status?: string; channel?: { id: string; name: string }; categories?: { id: string; title: string }[];
  privacy?: string | null; videoUrl?: string | null; error?: string | null; message?: string | null };
const privacyNames: Record<string, string> = { private: 'Privado', unlisted: 'Não listado', public: 'Público' };
const inputClass = 'mt-1 block w-full rounded-lg border border-slate-200 bg-white p-2 text-sm font-normal text-slate-900';
const stateNames: Record<string, string> = { PUBLICANDO: 'Enviando', PROCESSANDO: 'Processando', PUBLICADO: 'Concluído', ERRO: 'Verificar falha' };

export function YouTubeProductionPublishPanel({ contentId, clientId, initialTitle, caption, initialStatus }: {
  contentId: string; clientId: string; initialTitle: string; caption: string; initialStatus: string;
}) {
  const [state, setState] = useState<State>({ status: initialStatus });
  const [title, setTitle] = useState([...initialTitle].slice(0, 100).join(''));
  const [description, setDescription] = useState(caption);
  const [privacy, setPrivacy] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [kids, setKids] = useState('');
  const [synthetic, setSynthetic] = useState('');
  const [promotion, setPromotion] = useState('');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const url = `/api/integrations/youtube/production?contentId=${encodeURIComponent(contentId)}`;
  const refresh = useCallback(async () => {
    const res = await fetch(url, { cache: 'no-store' });
    const data = await res.json() as State;
    if (!res.ok) throw new Error(data.error || 'Não foi possível consultar o YouTube.');
    setState(data);
  }, [url]);
  useEffect(() => {
    let active = true;
    fetch(url, { cache: 'no-store' }).then(async res => {
      const data = await res.json() as State;
      if (active) setState(res.ok ? data : { status: initialStatus, error: data.error || 'Canal indisponível.' });
    }).catch(() => { if (active) setState({ status: initialStatus, error: 'Não foi possível consultar o YouTube.' }); });
    return () => { active = false; };
  }, [url, initialStatus]);
  const blocked = !['SELECIONADO', 'PRONTO'].includes(state.status || '');
  const descBytes = new TextEncoder().encode(description).length;
  const ready = Boolean(!blocked && !busy && !state.error && state.channel?.id && title.trim() && [...title].length <= 100 && !/[<>]/.test(title) &&
    descBytes <= 5000 && !/[<>]/.test(description) && state.categories?.some(item => item.id === categoryId) && privacy && kids && synthetic && promotion && consent);
  async function check() {
    setBusy(true); setMessage('');
    try { await refresh(); } catch (error) { setMessage(error instanceof Error ? error.message : 'Consulta indisponível.'); }
    finally { setBusy(false); }
  }
  async function send() {
    if (!ready || !state.channel) return;
    if (!window.confirm(`Enviar para ${state.channel.name} como ${privacyNames[privacy]}?`)) return;
    setBusy(true); setMessage('');
    try {
      const res = await fetch('/api/integrations/youtube/production', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contentId, channelId: state.channel.id, title, description, categoryId, privacy,
          madeForKids: kids === 'yes', syntheticMedia: synthetic === 'yes', paidPromotion: promotion === 'yes', consent }) });
      const data = await res.json() as State;
      if (!res.ok) throw new Error(data.error || 'O YouTube não confirmou o envio.');
      setState(data);
      setMessage(data.message || 'Envio recebido. Confira o processamento.');
      try { await refresh(); } catch { /* manter PROCESSANDO, sem repetir */ }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Falha no envio.');
      try { await refresh(); } catch { setState({ status: 'PROCESSANDO' }); }
    } finally { setBusy(false); }
  }
  return <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
    <div className="flex items-start justify-between gap-2"><div><p className="text-sm font-black text-slate-950">YouTube</p>
      <p className="text-[11px] text-slate-500">{state.channel?.name || 'Publicação de vídeo'}</p></div>
      <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-700">{stateNames[state.status || ''] || 'Preparar'}</span></div>
    {state.error ? <div role="alert" className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">{state.error}
      <Link href={`/clientes/${encodeURIComponent(clientId)}/youtube`} className="mt-2 block font-bold underline">Conectar ou reconectar YouTube</Link></div> : null}
    {blocked ? <div className="space-y-2 text-xs text-slate-600">
      <p>{state.status === 'PUBLICADO' ? 'Processamento confirmado pelo YouTube.' : state.status === 'ERRO' ? 'Confira a falha no YouTube Studio.' : 'Envio em andamento ou aguardando confirmação. Não envie outra cópia.'}</p>
      {state.privacy ? <p>{state.status === 'PUBLICADO' ? 'Visibilidade confirmada:' : 'Visibilidade informada:'} {privacyNames[state.privacy] || state.privacy}</p> : null}
      {state.videoUrl ? <a href={state.videoUrl} target="_blank" rel="noopener noreferrer" className="block font-bold text-red-700 underline">Abrir vídeo no YouTube</a> : null}
      <a href="https://studio.youtube.com/" target="_blank" rel="noopener noreferrer" className="block font-bold underline">YouTube Studio</a>
      <button type="button" disabled={busy} onClick={() => void check()} className="w-full rounded-lg border border-slate-200 px-3 py-2 font-bold disabled:opacity-40">{busy ? 'Consultando...' : 'Atualizar status'}</button>
    </div> : <>
      <p className="text-xs text-slate-500">Revise o vídeo da prévia antes de enviar. Limite inicial: 250 MB.</p>
      <label className="block text-xs font-bold text-slate-700">Título do vídeo<input className={inputClass} value={title} maxLength={100} onChange={e => setTitle(e.target.value)} disabled={busy}/></label>
      <label className="block text-xs font-bold text-slate-700">Descrição<textarea rows={3} className={inputClass} value={description} onChange={e => setDescription(e.target.value)} disabled={busy}/>
        <span className="text-[10px] font-normal text-slate-500">{descBytes}/5000 bytes</span></label>
      <label className="block text-xs font-bold text-slate-700">Categoria<select className={inputClass} value={categoryId} onChange={e => setCategoryId(e.target.value)} disabled={busy}>
        <option value="">Selecione</option>{(state.categories || []).map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
      <label className="block text-xs font-bold text-slate-700">Visibilidade<select className={inputClass} value={privacy} onChange={e => setPrivacy(e.target.value)} disabled={busy}>
        <option value="">Selecione</option>{Object.entries(privacyNames).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      {([{ label: 'O vídeo é destinado a crianças?', value: kids, set: setKids },
        { label: 'Contém conteúdo realista alterado ou sintético?', value: synthetic, set: setSynthetic },
        { label: 'Contém promoção paga?', value: promotion, set: setPromotion }]).map(field => <label className="block text-xs font-bold text-slate-700" key={field.label}>{field.label}
          <select className={inputClass} value={field.value} onChange={e => field.set(e.target.value)} disabled={busy}><option value="">Selecione</option><option value="yes">Sim</option><option value="no">Não</option></select></label>)}
      <label className="flex items-start gap-2 text-xs text-slate-700"><input type="checkbox" className="mt-1" checked={consent} onChange={e => setConsent(e.target.checked)} disabled={busy}/><span>Ao enviar, certifico que o conteúdo está em conformidade com os <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer" className="font-bold underline">Termos de Serviço do YouTube</a> (incluindo as diretrizes da comunidade). Não viole direitos autorais ou de privacidade de terceiros. Autorizo o envio para <b>{state.channel?.name || 'o canal conectado'}</b>.</span></label>
      <button type="button" disabled={!ready} onClick={() => void send()} className="w-full rounded-lg bg-red-600 px-4 py-3 text-xs font-bold text-white disabled:opacity-40">{busy ? 'Enviando...' : 'Enviar ao YouTube'}</button>
      <p className="text-[10px] text-slate-500">O YouTube classifica Shorts automaticamente conforme seus critérios.</p>
      {promotion === 'yes' ? <p className="text-[10px] text-amber-800">Confira a identificação de promoção paga no YouTube Studio após o envio.</p> : null}
    </>}
    {state.message || message ? <p role="status" className="rounded-lg bg-slate-50 p-2 text-xs text-slate-700">{message || state.message}</p> : null}
  </section>;
}
