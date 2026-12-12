import { useEffect, useState } from "react";
import Logo from "./Logo";
import { SOCIAL_LINKS } from "../data/social";
import "./../styles/cards.css";

const Icon = ({ name, size = 16 }) => {
  const icons = {
    github: (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-0.94-2.61c3.14-.35 6.44-1.54 6.44-4.75 0-0.84-0.21-1.58-0.59-2.22M10 9H4a4 4 0 0 0-4 4c0 3.38 3.16 6.86 7 9.12" />
      </svg>
    ),
    linkedin: (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
        <rect width="4" height="12" x="2" y="9" rx="2" ry="2" />
        <circle cx="4" cy="4" r="2" stroke="none" />
      </svg>
    ),
  };
  return icons[name] || null;
};

export default function Footer() {
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 600);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <button
        className={`back-to-top ${showBackToTop ? "visible" : ""}`}
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        aria-label="Back to top"
        aria-hidden={!showBackToTop}
        tabIndex={showBackToTop ? 0 : -1}
      >
        ↑
      </button>

      <footer className="footer">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-brand">
              <Logo size={30} />
              <div>
                <div className="footer-name">The Latent Space</div>
                <div className="footer-tagline">
                  Exploring Intelligence.<br />One Experiment at a Time.
                </div>
              </div>
            </div>

            <div className="footer-section">
              <div className="footer-section-title">Explore</div>
              <ul>
                <li><a href="/experiments">Experiments</a></li>
                <li><a href="/#domains">AI Fundamentals</a></li>
                <li><a href="/articles/ml-development-lifecycle">Foundations: ML Development Life Cycle</a></li>
                <li><a href="/security">AI Security</a></li>
                <li><a href="/build">Projects</a></li>
                <li><a href="/products">Products</a></li>
              </ul>
            </div>

            <div className="footer-section">
              <div className="footer-section-title">Connect</div>
              <ul>
                {SOCIAL_LINKS.map((s) => (
                  <li key={s.label}>
                    <a href={s.href} target="_blank" rel="noopener noreferrer">
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="footer-section">
              <div className="footer-section-title">Resources</div>
              <ul>
                <li><a href="https://colab.research.google.com/" target="_blank" rel="noopener noreferrer">Google Colab</a></li>
                <li><a href="/#discoveries">Publications</a></li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <div className="footer-copy">© 2026 The Latent Space.</div>
            <div className="footer-social">
              {SOCIAL_LINKS.map((s) => (
                <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label}>
                  <Icon name={s.icon === "github" ? "github" : "linkedin"} size={18} />
                </a>
              ))}
            </div>
          </div>
        </div>
      </footer>

      <style>
        {`
          .back-to-top {
            position: fixed;
            right: 1.5rem;
            bottom: 1.5rem;
            width: 44px;
            height: 44px;
            border-radius: 50%;
            background: var(--bg-card);
            border: 1px solid var(--border-subtle);
            color: var(--text-primary);
            font-size: 1.2rem;
            font-weight: 700;
            line-height: 1;
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 90;
            transition: bottom 0.4s ease, transform 0.3s ease, border-color 0.3s ease;
            opacity: 0;
            visibility: hidden;
            pointer-events: none;
            transition: opacity 0.25s ease, visibility 0s linear 0.25s, transform 0.25s ease;
          }
          .back-to-top.visible {
            opacity: 0.9;
            visibility: visible;
            pointer-events: auto;
            transition-delay: 0s;
          }
          .back-to-top:hover {
            border-color: var(--accent-primary);
            color: var(--accent-primary);
            transform: translateY(-2px);
          }
          .footer {
            border-top: 1px solid var(--border-subtle);
            background: var(--bg-secondary);
            padding: 4rem 0 3rem;
            margin-top: 4rem;
          }
          .footer-grid {
            display: grid;
            grid-template-columns: 1fr 2fr 1fr 1fr;
            gap: 2rem;
            margin-bottom: 3rem;
          }
          .footer-brand {
            display: flex;
            align-items: flex-start;
            gap: 0.75rem;
            max-width: 320px;
          }
          .footer-name {
            font-family: var(--font-heading);
            font-size: 1.25rem;
            font-weight: 500;
            letter-spacing: -0.02em;
          }
          .footer-tagline {
            color: var(--text-secondary);
            font-size: 0.9rem;
            line-height: 1.5;
            margin-top: 0.25rem;
          }
          .footer-section-title {
            font-family: var(--font-mono);
            font-size: 0.7rem;
            font-weight: 600;
            letter-spacing: 0.16em;
            text-transform: uppercase;
            color: var(--text-secondary);
            margin-bottom: 1.25rem;
          }
          .footer-section ul {
            list-style: none;
            padding: 0;
            margin: 0;
            display: flex;
            flex-direction: column;
            gap: 0.75rem;
          }
          .footer-section a {
            color: var(--text-primary);
            font-size: 0.9rem;
            transition: color 0.2s ease;
          }
          .footer-section a:hover {
            color: var(--accent-primary);
          }
          .footer-bottom {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding-top: 2rem;
            border-top: 1px solid var(--border-subtle);
            color: var(--text-secondary);
            font-size: 0.8rem;
          }
          .footer-social {
            display: flex;
            gap: 1rem;
          }
          .footer-social a {
            display: grid;
            width: 36px;
            height: 36px;
            place-items: center;
            color: var(--text-secondary);
            border-radius: var(--radius-sm);
            transition: color 0.2s ease;
          }
          .footer-social svg {
            display: block;
          }
          .footer-social a:hover {
            color: var(--accent-primary);
          }
          .footer-social a:focus-visible {
            outline: 2px solid var(--accent-primary);
            outline-offset: 3px;
          }
          @media (max-width: 960px) {
            .footer-grid {
              grid-template-columns: repeat(2, minmax(0, 1fr));
              gap: 2.5rem 1.5rem;
            }
            .footer-brand {
              max-width: none;
            }
          }
          @media (max-width: 560px) {
            .footer {
              padding: 3rem 0 2rem;
            }
            .footer-grid {
              grid-template-columns: 1fr;
              gap: 1.75rem;
            }
            .footer-bottom {
              align-items: flex-start;
              flex-direction: column;
              gap: 1rem;
            }
            .back-to-top {
              right: 1rem;
              bottom: 1rem;
            }
          }
        `}
      </style>
    </>
  );
}
