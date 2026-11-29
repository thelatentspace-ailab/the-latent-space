import SectionReveal from "./SectionReveal";
import { SOCIAL_LINKS } from "../data/social";
import "./../styles/cards.css";

export default function AboutSection() {
  return (
    <section className="section about" id="about" aria-labelledby="about-heading">
      <div className="container">
        <SectionReveal className="section-header reveal-stagger">
          <span className="section-label">ABOUT THE BUILDER</span>
          <h2 className="section-heading" id="about-heading">
            Curiosity, turned into experiments.
          </h2>
          <p className="section-description">
            A software engineer exploring how intelligent systems learn, behave,
            and shape the world we build with them.
          </p>
        </SectionReveal>

        <SectionReveal delay={150}>
          <article className="about-content card reveal">
            <div className="about-profile-aside">
              <div className="about-brandline">
                <span className="about-brand-mark" aria-hidden="true">
                  <svg viewBox="0 0 32 32" fill="none">
                    <path
                      d="M8 8 16 16 24 8M16 16 8 24M16 16l8 8"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    <circle cx="8" cy="8" r="2.5" fill="currentColor" />
                    <circle cx="24" cy="8" r="2.5" fill="currentColor" />
                    <circle cx="16" cy="16" r="2.5" fill="currentColor" />
                    <circle cx="8" cy="24" r="2.5" fill="currentColor" />
                    <circle cx="24" cy="24" r="2.5" fill="currentColor" />
                  </svg>
                </span>
                <span className="about-brand-name">The Latent Space</span>
              </div>

              <div className="about-aside-copy">
                <span className="about-index">INDEPENDENT · HANDS-ON</span>
                <h3>
                  A lab for
                  <br />
                  learning out loud.
                </h3>
              </div>

              <div className="about-aside-footer">
                <span className="about-status-dot" aria-hidden="true" />
                <span>Ideas are better when tested.</span>
              </div>
            </div>

            <div className="about-profile-main">
              <div className="about-copy">
                <p className="about-lede">
                  I’m a software engineer fascinated by{" "}
                  <strong>
                    how intelligent systems learn, where they fall short, and
                    how we can make them safer.
                  </strong>
                </p>
                <p className="about-bio">
                  The Latent Space is my hands-on notebook: clear explanations,
                  small experiments, and practical builds that make complex AI
                  ideas easier to explore.
                </p>
                <p className="about-bio">
                  I learn by asking questions, testing assumptions, and sharing
                  what I find—one experiment at a time.
                </p>
              </div>

              <div className="about-details">
                <div className="about-detail-group">
                  <span className="about-detail-label">AREAS I EXPLORE</span>
                  <div className="about-focus">
                    <span className="badge">Software Engineering</span>
                    <span className="badge">Generative AI</span>
                    <span className="badge">AI Security</span>
                  </div>
                </div>

                <nav className="about-connect" aria-label="Connect with me">
                  <span className="about-detail-label">FIND ME AROUND THE WEB</span>
                  <div className="about-social-links">
                    {SOCIAL_LINKS.map((social) => (
                      <a
                        key={social.label}
                        href={social.href}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <span>{social.label}</span>
                        <svg viewBox="0 0 20 20" aria-hidden="true">
                          <path
                            d="M6 14 14 6M7 6h7v7"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </a>
                    ))}
                  </div>
                </nav>
              </div>
            </div>
          </article>
        </SectionReveal>
      </div>
    </section>
  );
}
