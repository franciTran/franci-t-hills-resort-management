import Translate from "./Translate";

import LegalLayout from "../components/LegalLayout";

export default function Terms() {
  return (
    <LegalLayout
      eyebrow="LEGAL · WEBSITE USE"
      title="Terms & Conditions"
      intro="These terms outline the intended use of the Franci.T Hills Golf & Resort website."
    >
      <article className="legal-content">
        <h2><Translate>01. Website Information</Translate></h2>
        <p><Translate>Website content is provided for general informational and demonstration purposes. Details may change as the project develops.</Translate></p>

        <h2><Translate>02. Inquiries and Reservations</Translate></h2>
        <p><Translate>Submitting an inquiry or reservation request saves it for review. A request does not confirm availability or create a booking confirmation.</Translate></p>

        <h2><Translate>03. Accuracy of Information</Translate></h2>
        <p><Translate>Property descriptions, facilities, rates, availability, and services must be verified with the resort before being relied upon for a booking.</Translate></p>

        <h2><Translate>04. Website Content</Translate></h2>
        <p><Translate>Website text, design, and imagery should not be copied or reused without appropriate permission.</Translate></p>

        <h2><Translate>05. Updates</Translate></h2>
        <p><Translate>These terms should be reviewed and completed before the website is launched as a live commercial service.</Translate></p>
      </article>
    </LegalLayout>
  );
}
