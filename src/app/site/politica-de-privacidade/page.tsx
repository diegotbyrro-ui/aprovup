import Link from 'next/link';

import type {
  ReactNode,
} from 'react';

import {
  AprovUpLogo,
} from '@/components/brand/AprovUpLogo';


const PRIVACY_EMAIL =
  'mktlevelup1@gmail.com';


function PolicySection({
  title,
  children,
}: {
  title:
    string;

  children:
    ReactNode;
}) {

  return (

    <section>

      <h2 className="text-xl font-black text-slate-900">
        {title}
      </h2>

      <div className="mt-3 space-y-3">
        {children}
      </div>

    </section>
  );
}


export default function PoliticaDePrivacidadePage() {

  return (

    <main className="min-h-screen bg-[#F7F8FC] px-6 py-10 text-[#111827]">

      <section className="mx-auto max-w-4xl rounded-[40px] bg-white p-8 shadow-2xl shadow-slate-200 md:p-14">

        <AprovUpLogo
          size="sm"
          showTagline={false}
        />


        <p className="mt-10 text-sm font-black uppercase tracking-[0.24em] text-[#7554F7]">
          Política de Privacidade
        </p>


        <h1 className="mt-4 text-4xl font-black tracking-[-0.05em] md:text-5xl">
          Como o AprovUp utiliza e protege dados.
        </h1>


        <p className="mt-5 text-sm font-semibold text-slate-400">
          Última atualização: novembro de 2026.
          {' '}
          <Link
            href="/site/privacy-policy"
            className="text-[#7554F7] underline"
          >
            Read in English
          </Link>
        </p>


        <div className="mt-10 space-y-9 text-base leading-relaxed text-slate-600">

          <PolicySection title="1. Sobre o AprovUp">
            <p>
              O AprovUp é uma plataforma destinada à organização da operação de agências, incluindo planejamento, aprovação, produção de conteúdo, integrações, publicação e análise de resultados.
            </p>
          </PolicySection>


          <PolicySection title="2. Dados de cadastro e contato">
            <p>
              Podemos tratar informações como nome, e-mail, agência, telefone, WhatsApp, dados de clientes cadastrados e informações necessárias para operação e suporte da plataforma.
            </p>
          </PolicySection>


          <PolicySection title="3. Integração com Meta e Instagram">
            <p>
              Quando um usuário autorizado conecta uma conta profissional do Instagram ao AprovUp, a autenticação acontece diretamente nos ambientes oficiais da Meta. O AprovUp não solicita, recebe nem armazena a senha do Facebook ou do Instagram.
            </p>

            <p>
              Conforme as permissões autorizadas pelo usuário, podemos receber e armazenar identificadores da conta profissional do Instagram, identificadores e nomes de Páginas do Facebook vinculadas, nome de usuário, nome de exibição, tokens de acesso, validade dos tokens, permissões concedidas e informações necessárias para manter a integração.
            </p>

            <p>
              Os tokens de acesso utilizados pelo AprovUp são armazenados de forma protegida e são utilizados exclusivamente para executar as funcionalidades autorizadas.
            </p>

            <p>
              Quando autorizado, o AprovUp pode consultar métricas disponibilizadas pela Meta para contas profissionais, como seguidores, alcance, visualizações, interações e desempenho de conteúdos. Esses dados podem ser armazenados em históricos e snapshots para dashboards, comparações entre períodos e relatórios solicitados pela agência.
            </p>

            <p>
              Quando a agência utiliza recursos de publicação ou agendamento, o AprovUp envia à Meta conteúdos, legendas e demais informações necessárias para publicar na conta profissional escolhida pelo usuário autorizado.
            </p>
          </PolicySection>


          <PolicySection title="4. Integração com o Google (Google Agenda, Google Meet e YouTube)">
            <p>
              O AprovUp só acessa serviços do Google quando um usuário autorizado da agência escolhe conectá-los. A autenticação acontece nas telas oficiais do Google; o AprovUp não recebe a senha da conta Google.
            </p>

            <p>
              <strong>Dados acessados e finalidade:</strong>
            </p>

            <ul className="list-disc space-y-2 pl-6">
              <li>
                <strong>E-mail da conta Google</strong> (openid, email): mostrar qual conta está conectada.
              </li>
              <li>
                <strong>Eventos do Google Agenda</strong> (calendar.events.owned): criar e remarcar eventos na agenda principal quando o usuário agenda uma captação ou pede à assistente Liv para criar ou remarcar um compromisso (pedidos de diretores são executados imediatamente; os dos demais perfis exigem confirmação), e consultar os próximos eventos quando o usuário pergunta sobre a agenda.
              </li>
              <li>
                <strong>Google Meet</strong> (meetings.space.created, meetings.space.settings): criar salas do Meet, ativar a transcrição automática dessas salas e ler a transcrição e os nomes dos participantes apenas das salas criadas pelo AprovUp, para gerar o resumo da reunião.
              </li>
              <li>
                <strong>YouTube</strong> (youtube.readonly, youtube.upload, yt-analytics.readonly): identificar o canal autorizado, enviar os vídeos aprovados com o título, a descrição e a privacidade escolhidos pelo usuário e exibir métricas do canal.
              </li>
            </ul>

            <p>
              O AprovUp utiliza os Serviços de API do YouTube. Ao conectar um canal, o usuário concorda com os
              {' '}
              <a href="https://www.youtube.com/t/terms" className="text-[#7554F7] underline">Termos de Serviço do YouTube</a>
              . Consulte também a
              {' '}
              <a href="https://policies.google.com/privacy" className="text-[#7554F7] underline">Política de Privacidade do Google</a>
              .
            </p>

            <p>
              <strong>Armazenamento:</strong> os tokens de acesso do Google são criptografados (AES-256-GCM) e vinculados à agência. Transcrições e resumos de reuniões ficam na conta da agência até que a reunião seja excluída no AprovUp. Conversas com a Liv, que podem conter detalhes de eventos consultados, ficam na conta da agência enquanto ela estiver ativa e podem ser excluídas mediante solicitação. Métricas do YouTube são consultadas no momento em que o painel é aberto e não são armazenadas. O AprovUp não baixa arquivos do Google Drive.
            </p>
          </PolicySection>


          <PolicySection title="5. Inteligência artificial">
            <p>
              O AprovUp utiliza a API da OpenAI como provedor de inteligência artificial. Dados do Google são enviados à OpenAI somente quando o usuário solicita uma destas funções:
            </p>

            <ul className="list-disc space-y-2 pl-6">
              <li>
                ao perguntar à Liv sobre a agenda ou pedir para criar ou remarcar um compromisso, os dados dos eventos relacionados (título, descrição, local e horários) são enviados para gerar a resposta;
              </li>
              <li>
                ao sincronizar uma reunião, a transcrição do Google Meet é enviada para gerar o resumo com decisões, pendências e ações.
              </li>
            </ul>

            <p>
              Nenhum dado do YouTube é enviado a serviços de inteligência artificial. O AprovUp não utiliza dados de usuários do Google para desenvolver, melhorar ou treinar modelos generalizados de inteligência artificial ou aprendizado de máquina. As solicitações à OpenAI são feitas com armazenamento de respostas desativado e, conforme a política de dados da API da OpenAI, os dados enviados pela API não são usados para treinar os modelos da OpenAI.
            </p>
          </PolicySection>


          <PolicySection title="6. Finalidades do tratamento">
            <p>
              Os dados são utilizados para fornecer as funcionalidades contratadas, autenticar usuários, manter integrações autorizadas, gerar relatórios, realizar publicações, prestar suporte, manter segurança e prevenir abuso.
            </p>
          </PolicySection>


          <PolicySection title="7. Compartilhamento">
            <p>
              O AprovUp não vende dados pessoais e não utiliza dados do Google para publicidade. Informações podem ser processadas por provedores de infraestrutura (hospedagem e banco de dados) estritamente necessários à operação da plataforma, pela OpenAI nas funções descritas na seção 5, e pelas plataformas que o próprio usuário optar por integrar, como Meta e Google. Também podemos compartilhar dados quando exigido por lei.
            </p>

            <p>
              A equipe do AprovUp não lê dados do Google dos usuários, exceto com o consentimento do usuário, por motivos de segurança ou para cumprir a lei.
            </p>
          </PolicySection>


          <PolicySection title="8. Segurança">
            <p>
              Adotamos medidas técnicas e organizacionais destinadas a proteger credenciais, tokens, informações dos usuários e dados operacionais contra acesso, alteração, divulgação ou destruição não autorizados, incluindo criptografia dos tokens de acesso e isolamento dos dados por agência.
            </p>
          </PolicySection>


          <PolicySection title="9. Revogação de acesso, retenção e exclusão">
            <p>
              O usuário pode desconectar o Google a qualquer momento pelo botão Desconectar em Configurações › Integrações (Google Agenda e Meet) ou na página do YouTube do cliente. O AprovUp revoga a autorização junto ao Google e apaga o token armazenado. O acesso também pode ser removido em
              {' '}
              <a href="https://myaccount.google.com/permissions" className="text-[#7554F7] underline">myaccount.google.com/permissions</a>
              .
            </p>

            <p>
              Mantemos os demais dados pelo período necessário para fornecer o serviço, cumprir obrigações legais, resolver disputas e proteger a plataforma. Mediante solicitação válida de exclusão, os dados associados serão removidos ou anonimizados, respeitadas obrigações legais de retenção. As instruções estão na página de Exclusão de Dados.
            </p>
          </PolicySection>


          <PolicySection title="10. Uso Limitado (Google API Services User Data Policy)">
            <p>
              O uso e a transferência, pelo AprovUp, de informações recebidas das APIs do Google seguem a Política de Dados do Usuário dos Serviços de API do Google, incluindo os requisitos de Uso Limitado.
            </p>

            <p lang="en" className="rounded-2xl bg-slate-50 p-4 text-slate-700">
              AprovUp&apos;s use and transfer to any other app of information received from Google APIs will adhere to the
              {' '}
              <a href="https://developers.google.com/terms/api-services-user-data-policy" className="text-[#7554F7] underline">Google API Services User Data Policy</a>
              , including the Limited Use requirements. The use of raw or derived user data received from Google Workspace APIs will adhere to the Google API Services User Data Policy, including the Limited Use requirements.
            </p>
          </PolicySection>


          <PolicySection title="11. Direitos e contato">
            <p>
              O titular pode solicitar informações, correção ou exclusão de seus dados, observadas as hipóteses legais aplicáveis.
            </p>

            <p>
              Para solicitações de privacidade e exclusão, entre em contato pelo e-mail
              {' '}
              <strong>{PRIVACY_EMAIL}</strong>
              {' '}
              ou pelo WhatsApp
              {' '}
              <strong>(82) 98112-2022</strong>.
            </p>
          </PolicySection>

        </div>


        <div className="mt-12 flex flex-wrap gap-3">

          <Link
            href="/site/exclusao-de-dados"
            className="inline-flex rounded-full bg-[#111827] px-6 py-3 text-sm font-black text-white"
          >
            Exclusão de dados
          </Link>


          <Link
            href="/site/termos"
            className="inline-flex rounded-full border border-slate-200 bg-white px-6 py-3 text-sm font-black text-slate-700"
          >
            Termos de uso
          </Link>


          <Link
            href="/site"
            className="inline-flex rounded-full bg-gradient-to-r from-[#8B3DFF] to-[#2563EB] px-6 py-3 text-sm font-black text-white"
          >
            Voltar para o site
          </Link>

        </div>

      </section>

    </main>
  );
}
