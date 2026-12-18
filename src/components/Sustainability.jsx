import Translate from "./Translate";

import LegalLayout from "../components/LegalLayout";

export default function Sustainability() {
  return (
    <LegalLayout
      eyebrow="OUR ENVIRONMENT"
      title="A considered relationship with nature."
      intro="The landscape is central to the Franci.T Hills experience. Our sustainability approach should reflect care for the environment and the surrounding community."
    >
      <article className="legal-content">
        <h2><Translate>01. Landscape and Nature</Translate></h2>
        <p><Translate>The resort's long-term approach should consider the protection of local habitats and the character of the landscape.</Translate></p>

        <h2><Translate>02. Responsible Resource Use</Translate></h2>
        <p><Translate>Water, energy, and materials are important areas to consider when developing responsible hospitality practices.</Translate></p>

        <h2><Translate>03. Community</Translate></h2>
        <p><Translate>Respect for local communities and regional heritage can help shape a more thoughtful visitor experience.</Translate></p>

        <h2><Translate>04. Our Commitments</Translate></h2>
        <p><Translate>Specific targets, environmental certifications, and completed initiatives should only be published once verified.</Translate></p>
      </article>
    </LegalLayout>
  );
}
