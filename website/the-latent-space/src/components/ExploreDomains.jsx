import SectionReveal from "./SectionReveal";
import { DOMAINS } from "../data/domains";
import "./../styles/cards.css";

export default function ExploreDomains() {
  return (
    <section className="section explore-domains" id="domains" aria-label="Explore knowledge domains">
      <div className="container">
        <SectionReveal className="section-header reveal-stagger">
          <span className="section-label">EXPLORE KNOWLEDGE DOMAINS</span>
          <h2 className="section-heading">What would you like to explore?</h2>
          <p className="section-description">
            Each domain is a self-contained area of study with experiments,
            articles and practical implementations.
          </p>
        </SectionReveal>

        <div className="domain-grid reveal-stagger">
          {DOMAINS.map((domain) => (
            <div key={domain.id} className="domain-card card reveal">
              <div className="domain-icon" aria-hidden="true">{domain.icon}</div>
              <div className="card-tag">{domain.category}</div>
              <h3 className="card-title">{domain.title}</h3>
              <p className="card-description">{domain.description}</p>
              <div className="card-topics">
                {domain.topics.map((topic) => (
                  <span key={topic} className="badge">
                    {topic}
                  </span>
                ))}
              </div>
              <a href={domain.route} className="card-arrow">
                Explore {domain.title}<svg viewBox="0 0 24 24"><path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
