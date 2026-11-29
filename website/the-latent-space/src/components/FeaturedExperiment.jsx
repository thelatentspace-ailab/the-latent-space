import SectionReveal from "./SectionReveal";
import { EXPERIMENTS } from "../data/experiments";
import "./../styles/cards.css";

export default function FeaturedExperiment() {
  const exp = EXPERIMENTS[0];

  return (
    <section className="section featured-experiment" id="explore" aria-label="Featured experiment">
      <div className="container">
        <SectionReveal className="section-header reveal-stagger">
          <span className="section-label">START EXPLORING</span>
          <h2 className="section-heading">Don&#8217;t just read about AI. Experiment with it.</h2>
        </SectionReveal>

        <div className="featured-card card reveal">
          <div className="featured-media">
            <svg
              viewBox="0 0 700 300"
              preserveAspectRatio="xMidYMid slice"
              role="img"
              aria-label="Tokenization illustration"
            >
              <defs>
                <linearGradient id="token-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#5685FF" />
                  <stop offset="100%" stopColor="#A78BFA" />
                </linearGradient>
              </defs>
              {/* Sentence tokens as blocks */}
              <g fill="none" stroke="var(--border-subtle)" strokeWidth="1.5">
                <rect x="60" y="120" width="90" height="60" rx="6" />
                <rect x="160" y="120" width="80" height="60" rx="6" />
                <rect x="250" y="120" width="70" height="60" rx="6" />
                <rect x="330" y="120" width="100" height="60" rx="6" />
                <rect x="440" y="120" width="60" height="60" rx="6" />
                <rect x="510" y="120" width="70" height="60" rx="6" />
              </g>
              <text x="105" y="160" fontFamily="JetBrains Mono, monospace" fontSize="16" style={{ fill: 'var(--text-primary)' }} textAnchor="middle">The</text>
              <text x="200" y="160" fontFamily="JetBrains Mono, monospace" fontSize="16" style={{ fill: 'var(--text-primary)' }} textAnchor="middle">latent</text>
              <text x="285" y="160" fontFamily="JetBrains Mono, monospace" fontSize="16" style={{ fill: 'var(--text-primary)' }} textAnchor="middle">space</text>
              <text x="380" y="160" fontFamily="JetBrains Mono, monospace" fontSize="16" style={{ fill: 'var(--text-primary)' }} textAnchor="middle">is vast.</text>
              <text x="470" y="160" fontFamily="JetBrains Mono, monospace" fontSize="16" style={{ fill: 'var(--text-primary)' }} textAnchor="middle">ID:</text>
              <text x="545" y="160" fontFamily="JetBrains Mono, monospace" fontSize="16" style={{ fill: 'var(--text-primary)' }} textAnchor="middle">001</text>
              {/* Arrows between tokens */}
              <line x1="150" y1="150" x2="160" y2="150" stroke="var(--accent-cyan)" strokeWidth="1.5" markerEnd="url(#tok-arrow)" />
              <line x1="240" y1="150" x2="250" y2="150" stroke="var(--accent-cyan)" strokeWidth="1.5" markerEnd="url(#tok-arrow)" />
              <line x1="320" y1="150" x2="330" y2="150" stroke="var(--accent-cyan)" strokeWidth="1.5" markerEnd="url(#tok-arrow)" />
              <line x1="430" y1="150" x2="440" y2="150" stroke="var(--accent-cyan)" strokeWidth="1.5" markerEnd="url(#tok-arrow)" />
              <line x1="500" y1="150" x2="510" y2="150" stroke="var(--accent-cyan)" strokeWidth="1.5" markerEnd="url(#tok-arrow)" />
              <defs>
                <marker id="tok-arrow" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto">
                  <polygon points="0 0, 8 4, 0 8" style={{ fill: 'var(--accent-cyan)' }} />
                </marker>
              </defs>
            </svg>
            <div className="featured-experiment-id">{exp.id}</div>
          </div>
          <div className="card-body">
            <div className="card-tag">EXPERIMENT {exp.id}</div>
            <h3 className="card-title">{exp.title}</h3>
            <p className="card-description">{exp.description}</p>
            <div className="card-topics">
              {exp.tags.map((tag) => (
                <span key={tag} className="badge badge-accent">
                  {tag}
                </span>
              ))}
            </div>
            <div className="btn-group" style={{ gap: "0.75rem" }}>
              <a href={exp.colabUrl} className="btn btn--outline btn--sm">
                Launch Experiment
              </a>
              <a href={exp.githubUrl} className="btn btn--ghost btn--sm" target="_blank" rel="noopener noreferrer">
                View Source Code
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
