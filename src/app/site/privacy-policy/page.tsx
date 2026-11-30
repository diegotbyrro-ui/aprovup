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


export const metadata = {
  title:
    'Privacy Policy | AprovUp',
};


export default function PrivacyPolicyPage() {

  return (

    <main
      lang="en"
      className="min-h-screen bg-[#F7F8FC] px-6 py-10 text-[#111827]"
    >

      <section className="mx-auto max-w-4xl rounded-[40px] bg-white p-8 shadow-2xl shadow-slate-200 md:p-14">

        <AprovUpLogo
          size="sm"
          showTagline={false}
        />


        <p className="mt-10 text-sm font-black uppercase tracking-[0.24em] text-[#7554F7]">
          Privacy Policy
        </p>


        <h1 className="mt-4 text-4xl font-black tracking-[-0.05em] md:text-5xl">
          How AprovUp uses and protects data.
        </h1>


        <p className="mt-5 text-sm font-semibold text-slate-400">
          Last updated: November 2026.
          {' '}
          <Link
            href="/site/politica-de-privacidade"
            className="text-[#7554F7] underline"
          >
            Versão em português
          </Link>
        </p>


        <div className="mt-10 space-y-9 text-base leading-relaxed text-slate-600">

          <PolicySection title="1. About AprovUp">
            <p>
              AprovUp is a platform for running marketing agencies: content planning, client approval, production, integrations, publishing and performance analysis.
            </p>
          </PolicySection>


          <PolicySection title="2. Account and contact data">
            <p>
              We may process information such as name, email address, agency, phone number, WhatsApp number, registered clients and other information needed to operate and support the platform.
            </p>
          </PolicySection>


          <PolicySection title="3. Meta and Instagram integration">
            <p>
              When an authorized user connects an Instagram professional account, authentication happens on Meta&apos;s official pages. AprovUp never asks for, receives or stores Facebook or Instagram passwords.
            </p>

            <p>
              Depending on the permissions granted, we may receive and store Instagram professional account identifiers, linked Facebook Page identifiers and names, username, display name, access tokens, token expiry, granted permissions, account metrics, and the information needed to publish content the agency chooses to publish.
            </p>
          </PolicySection>


          <PolicySection title="4. Google integration (Google Calendar, Google Meet and YouTube)">
            <p>
              AprovUp accesses Google services only when an authorized user of the agency chooses to connect them. Authentication happens on Google&apos;s official pages; AprovUp never receives the Google account password.
            </p>

            <p>
              <strong>Data we access and why:</strong>
            </p>

            <ul className="list-disc space-y-2 pl-6">
              <li>
                <strong>Google account email address</strong> (openid, email): to show which Google account is connected.
              </li>
              <li>
                <strong>Google Calendar events</strong> (calendar.events.owned): to create and reschedule events on the primary calendar when a user schedules a production shoot or asks the Liv assistant to create or reschedule an appointment (requests from agency directors run immediately; other roles must confirm), and to read upcoming events when the user asks about the agenda.
              </li>
              <li>
                <strong>Google Meet</strong> (meetings.space.created, meetings.space.settings): to create Google Meet rooms, turn on automatic transcription for them, and read the transcript and participant names only of rooms created by AprovUp, in order to produce a meeting summary.
              </li>
              <li>
                <strong>YouTube</strong> (youtube.readonly, youtube.upload, yt-analytics.readonly): to identify the authorized channel, upload approved videos with the title, description and privacy chosen by the user, and display channel analytics.
              </li>
            </ul>

            <p>
              AprovUp uses YouTube API Services. By connecting a YouTube channel, you agree to the
              {' '}
              <a href="https://www.youtube.com/t/terms" className="text-[#7554F7] underline">YouTube Terms of Service</a>
              . See also the
              {' '}
              <a href="https://policies.google.com/privacy" className="text-[#7554F7] underline">Google Privacy Policy</a>
              .
            </p>

            <p>
              <strong>Storage:</strong> Google access tokens are encrypted (AES-256-GCM) and tied to the agency. Meeting transcripts and summaries are stored in the agency&apos;s account until the meeting is deleted in AprovUp. Conversations with Liv, which may include details of calendar events the user asked about, are kept in the agency&apos;s account while it is active and can be deleted on request. YouTube analytics are fetched when the dashboard is opened and are not stored. AprovUp does not download files from Google Drive.
            </p>
          </PolicySection>


          <PolicySection title="5. Artificial intelligence">
            <p>
              AprovUp uses the OpenAI API as its artificial intelligence provider. Google data is sent to OpenAI only when the user requests one of these features:
            </p>

            <ul className="list-disc space-y-2 pl-6">
              <li>
                when the user asks Liv about the agenda, or asks Liv to create or reschedule an appointment, the related event details (title, description, location and times) are sent to generate the answer;
              </li>
              <li>
                when the user syncs a meeting, its Google Meet transcript is sent to generate a summary with decisions, open items and action items.
              </li>
            </ul>

            <p>
              No YouTube data is sent to AI services. AprovUp does not use Google user data to develop, improve or train generalized artificial intelligence or machine learning models. Requests to OpenAI are made with response storage turned off and, under OpenAI&apos;s API data policy, data sent through the API is not used to train OpenAI models.
            </p>
          </PolicySection>


          <PolicySection title="6. Purposes">
            <p>
              Data is used to provide the contracted features, authenticate users, maintain authorized integrations, generate reports, publish content, provide support, keep the platform secure and prevent abuse.
            </p>
          </PolicySection>


          <PolicySection title="7. Sharing">
            <p>
              AprovUp does not sell personal data and does not use Google user data for advertising. Data may be processed by infrastructure providers (hosting and database) strictly necessary to run the platform, by OpenAI for the features described in section 5, and by the platforms the user chooses to integrate, such as Meta and Google. We may also share data when required by law.
            </p>

            <p>
              AprovUp staff do not read users&apos; Google data, except with the user&apos;s consent, for security purposes, or to comply with the law.
            </p>
          </PolicySection>


          <PolicySection title="8. Security">
            <p>
              We use technical and organizational measures to protect credentials, tokens, user information and operational data against unauthorized access, change, disclosure or destruction, including encryption of access tokens and separation of data by agency.
            </p>
          </PolicySection>


          <PolicySection title="9. Revoking access, retention and deletion">
            <p>
              Users can disconnect Google at any time with the Disconnect button in Settings › Integrations (Google Calendar and Meet) or on the client&apos;s YouTube page. AprovUp revokes the authorization with Google and deletes the stored token. Access can also be removed at
              {' '}
              <a href="https://myaccount.google.com/permissions" className="text-[#7554F7] underline">myaccount.google.com/permissions</a>
              .
            </p>

            <p>
              Other data is kept for as long as needed to provide the service, meet legal obligations, resolve disputes and protect the platform. After a valid deletion request, the related data is deleted or anonymized, subject to legal retention obligations. Instructions are on the Data Deletion page.
            </p>
          </PolicySection>


          <PolicySection title="10. Limited Use">
            <p>
              AprovUp&apos;s use and transfer to any other app of information received from Google APIs will adhere to the
              {' '}
              <a href="https://developers.google.com/terms/api-services-user-data-policy" className="text-[#7554F7] underline">Google API Services User Data Policy</a>
              , including the Limited Use requirements.
            </p>

            <p>
              The use of raw or derived user data received from Google Workspace APIs will adhere to the Google API Services User Data Policy, including the Limited Use requirements.
            </p>
          </PolicySection>


          <PolicySection title="11. Rights and contact">
            <p>
              You may request access to, correction of or deletion of your data, subject to applicable law.
            </p>

            <p>
              For privacy and deletion requests, contact us at
              {' '}
              <strong>{PRIVACY_EMAIL}</strong>
              {' '}
              or on WhatsApp at
              {' '}
              <strong>+55 82 98112-2022</strong>.
            </p>
          </PolicySection>

        </div>


        <div className="mt-12 flex flex-wrap gap-3">

          <Link
            href="/site/exclusao-de-dados"
            className="inline-flex rounded-full bg-[#111827] px-6 py-3 text-sm font-black text-white"
          >
            Data deletion
          </Link>


          <Link
            href="/site/termos"
            className="inline-flex rounded-full border border-slate-200 bg-white px-6 py-3 text-sm font-black text-slate-700"
          >
            Terms of use
          </Link>


          <Link
            href="/site"
            className="inline-flex rounded-full bg-gradient-to-r from-[#8B3DFF] to-[#2563EB] px-6 py-3 text-sm font-black text-white"
          >
            Back to website
          </Link>

        </div>

      </section>

    </main>
  );
}
