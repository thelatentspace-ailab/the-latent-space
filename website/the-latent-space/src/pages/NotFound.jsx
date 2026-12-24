import { Link, useLocation } from "react-router-dom";
import "../styles/not-found.css";

const SUGGESTIONS = [
  { to: "/experiments", title: "Experiments", hint: "Hands-on notebooks" },
  { to: "/publications", title: "Publications", hint: "Field guides & articles" },
  { to: "/products", title: "Products", hint: "Tools built in public" },
  { to: "/security", title: "Security", hint: "AI security notes" },
];

export default function NotFound() {
  const { pathname } = useLocation();
  const attempted = pathname && pathname !== "/" ? pathname : "/404";

  return (
    <div className="not-found">
      <div className="not-found-grid" aria-hidden="true" />
      <div className="not-found-glow not-found-glow--blue" aria-hidden="true" />
      <div className="not-found-glow not-found-glow--cyan" aria-hidden="true" />

      <div className="container not-found-inner">
        <span className="not-found-kicker">Signal lost · Page not found</span>

        <div className="not-found-code" role="img" aria-label="404">
          <span className="not-found-digit">4</span>
          <span className="not-found-zero" aria-hidden="true">
            <span className="not-found-zero-orbit" />
          </span>
          <span className="not-found-digit">4</span>
        </div>

        <h1 className="not-found-title">This page drifted out of the latent space.</h1>
        <p className="not-found-description">
          We couldn&apos;t find
          <code className="not-found-path">{attempted}</code>
          It may have moved, or the link points to something that hasn&apos;t been built yet.
        </p>

        <div className="not-found-actions">
          <Link to="/" className="btn btn--primary">
            Back to home <span aria-hidden="true">→</span>
          </Link>
          <Link to="/experiments" className="btn btn--outline">
            Explore experiments
          </Link>
        </div>

        <nav className="not-found-suggestions" aria-label="Suggested pages">
          {SUGGESTIONS.map((item) => (
            <Link key={item.to} to={item.to} className="not-found-suggestion">
              <strong>
                {item.title}
                <span aria-hidden="true">↗</span>
              </strong>
              <span>{item.hint}</span>
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
