import { useEffect, useState, useRef } from "react";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";
import { NAV_LINKS, SOCIAL_LINKS } from "../data/social";
import "./../styles/navbar.css";

const Icon = ({ name, size = 16 }) => {
  const icons = {
    github: (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M12 .297a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2.23c-3.34.73-4.04-1.42-4.04-1.42-.55-1.39-1.33-1.76-1.33-1.76-1.09-.75.08-.73.08-.73 1.2.08 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.49 1 .11-.78.42-1.31.76-1.61-2.66-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.12-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.65 1.66.24 2.88.12 3.18.77.84 1.23 1.91 1.23 3.22 0 4.61-2.81 5.63-5.48 5.92.43.37.81 1.1.81 2.22v3.29c0 .32.22.69.83.58A12 12 0 0 0 12 .297Z" />
      </svg>
    ),
    linkedin: (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        <circle cx="4.65" cy="5.05" r="2.05" />
        <path d="M2.9 9.2h3.5v11.5H2.9zM10 9.2h3.4v1.6h.05c.48-.91 1.65-1.87 3.39-1.87 3.63 0 4.3 2.39 4.3 5.49v6.28h-3.55v-5.57c0-1.33-.03-3.03-1.85-3.03-1.85 0-2.13 1.44-2.13 2.93v5.67H10z" />
      </svg>
    ),
  };
  return icons[name] || null;
};

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const toggleMobile = () => setMobileOpen((o) => !o);
  const closeMobile = () => setMobileOpen(false);

  return (
    <>
      <nav ref={navRef} className={`navbar ${scrolled ? "navbar--scrolled" : ""}`} aria-label="Main navigation">
        <div className="navbar-inner">
          <a href="/" className="navbar-brand" onClick={closeMobile}>
            <Logo size={26} />
            <span>The Latent Space</span>
          </a>

          <div className="navbar-nav">
            {NAV_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={closeMobile}
                className={link.href === window.location.pathname ? "active" : ""}
              >
                {link.label}
              </a>
            ))}
          </div>

          <ThemeToggle />

          <div className="navbar-social">
            {SOCIAL_LINKS.map((s) => (
              <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label}>
                <Icon name={s.icon === "github" ? "github" : "linkedin"} size={18} />
              </a>
            ))}
          </div>

          <button className="navbar-toggle" onClick={toggleMobile} aria-label="Toggle menu" aria-expanded={mobileOpen}>
            <span />
            <span />
            <span />
          </button>
        </div>
      </nav>

      <div
        className={`navbar-mobile ${mobileOpen ? "open" : ""}`}
        role="navigation"
        aria-label="Mobile menu"
        aria-hidden={!mobileOpen}
        inert={!mobileOpen}
      >
        <div className="navbar-mobile-inner">
          {NAV_LINKS.map((link) => (
            <a key={link.label} href={link.href} onClick={closeMobile}>
              {link.label}
            </a>
          ))}
        </div>
        <div className="navbar-mobile-social">
          {SOCIAL_LINKS.map((s) => (
            <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label}>
              <Icon name={s.icon === "github" ? "github" : "linkedin"} size={18} />
            </a>
          ))}
        </div>
      </div>
    </>
  );
}
