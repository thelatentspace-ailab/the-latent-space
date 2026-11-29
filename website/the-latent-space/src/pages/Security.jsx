import SectionReveal from "../components/SectionReveal";
import "./../styles/cards.css";

export default function Security() {
  return (
    <div className="page">
      <div className="container">
        <SectionReveal className="reveal-stagger">
          <h1 className="section-heading">AI Security</h1>
          <p className="section-description">
            Understanding vulnerabilities, adversarial attacks and responsible
            AI. Prompt injection, jailbreaks, guardrails and red teaming.
          </p>
        </SectionReveal>

        <div className="card reveal page-card page-card--narrow">
          <span className="card-tag">AI SECURITY</span>
          <h2 className="card-title">Coming soon</h2>
          <p className="card-description">
            The AI Security section is under construction. It will cover prompt
            injection, jailbreak techniques, AI guardrails, agent security and
            red teaming methodology.
          </p>
          <p className="card-description" style={{ marginTop: "1rem", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
            Subscribe or check back for the first security experiment.
          </p>
        </div>
      </div>
    </div>
  );
}
