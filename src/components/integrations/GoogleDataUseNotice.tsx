import Link from 'next/link';

import {
  getLocale,
} from '@/lib/i18n-server';


type Variant =
  | 'calendar'
  | 'youtube';


const copy = {
  'pt-BR': {
    title:
      'Como o AprovUp usa os dados do Google',

    calendar:
      'Ao conectar, o AprovUp poderá criar, remarcar e consultar eventos da agenda principal e criar salas do Google Meet com transcrição automática, lendo apenas as transcrições das salas que ele mesmo criou. Quando você pergunta à Liv sobre a agenda ou sincroniza uma reunião, os eventos ou a transcrição são enviados à OpenAI para gerar a resposta ou o resumo. Esses dados não são usados para treinar modelos de IA.',

    youtube:
      'Ao conectar, o AprovUp poderá identificar o canal, enviar os vídeos que você aprovar e exibir as métricas do YouTube Analytics. Nenhum dado do YouTube é enviado a serviços de inteligência artificial. Ao conectar, você concorda com os Termos de Serviço do YouTube.',

    revoke:
      'Você pode desconectar a qualquer momento; o AprovUp revoga a autorização junto ao Google.',

    policy:
      'Política de privacidade',
  },

  'en-US': {
    title:
      'How AprovUp uses Google data',

    calendar:
      'When you connect, AprovUp can create, reschedule and read events on your primary calendar, and create Google Meet rooms with automatic transcription, reading only the transcripts of rooms it created. When you ask Liv about your agenda or sync a meeting, the events or the transcript are sent to OpenAI to generate the answer or the summary. This data is not used to train AI models.',

    youtube:
      'When you connect, AprovUp can identify the channel, upload the videos you approve and show YouTube Analytics metrics. No YouTube data is sent to AI services. By connecting, you agree to the YouTube Terms of Service.',

    revoke:
      'You can disconnect at any time; AprovUp revokes the authorization with Google.',

    policy:
      'Privacy policy',
  },
} as const;


export async function GoogleDataUseNotice({
  variant,
}: {
  variant:
    Variant;
}) {

  const locale =
    await getLocale();

  const text =
    copy[locale] ||
    copy['pt-BR'];

  const policyHref =
    locale === 'en-US'
      ? '/site/privacy-policy'
      : '/site/politica-de-privacidade';


  return (

    <div className="rounded-xl border border-blue-100 bg-blue-50/60 px-4 py-3 text-xs leading-relaxed text-slate-600">

      <p className="font-bold text-slate-800">
        {text.title}
      </p>

      <p className="mt-1">
        {text[variant]}
        {' '}
        {text.revoke}
        {' '}
        <Link
          href={policyHref}
          target="_blank"
          className="font-bold text-blue-700 underline"
        >
          {text.policy}
        </Link>
        {variant === 'youtube' ? (
          <>
            {' · '}
            <a
              href="https://www.youtube.com/t/terms"
              target="_blank"
              rel="noreferrer"
              className="font-bold text-blue-700 underline"
            >
              YouTube Terms of Service
            </a>
          </>
        ) : null}
      </p>

    </div>
  );
}
