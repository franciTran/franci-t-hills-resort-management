import Translate from "./Translate";

import LegalLayout from "../components/LegalLayout";

export default function Careers() {
  return (
    <LegalLayout
      eyebrow="WORK WITH US"
      title="Build something thoughtful."
      intro="Hospitality begins with people who care about the details, the landscape, and the experience of every guest."
    >
      <article className="legal-content">
        <h2><Translate>Careers at Franci.T</Translate></h2>
        <p><Translate>We believe exceptional hospitality is shaped by thoughtful service, teamwork, and respect for the place we work in.</Translate></p>

        <h2><Translate>Opportunities</Translate></h2>
        <p><Translate>Current vacancies have not been published on this demonstration website. Please check back when recruitment information becomes available.</Translate></p>

        <h2><Translate>Interested in joining us?</Translate></h2>
        <p><Translate>You can use the inquiry page to express general interest. Please do not include sensitive personal information.</Translate></p>

        <a
          href="/inquire"
          className="mt-6 inline-block border-b border-[#1B2B21] pb-2 text-xs font-semibold uppercase tracking-widest"
        >
          <Translate>Contact the team ↗</Translate>
        </a>
      </article>
    </LegalLayout>
  );
}
