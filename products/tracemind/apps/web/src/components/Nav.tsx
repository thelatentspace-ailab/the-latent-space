import { Link, useLocation } from "react-router-dom"

export default function Nav() {
  const location = useLocation()
  const links = [
    { href: "/", label: "Overview" },
    { href: "/traces", label: "Traces" },
    { href: "/investigations", label: "Investigations" },
    { href: "/analytics", label: "Analytics" },
    { href: "/settings", label: "Settings" },
  ]

  return (
    <nav className="tracemind-nav">
      <div className="tracemind-brand">
        <Link to="/">TraceMind</Link>
      </div>
      <div className="tracemind-nav-links">
        {links.map((link) => (
          <Link
            key={link.href}
            to={link.href}
            className={`tracemind-nav-link ${
              location.pathname === link.href ? "active" : ""
            }`}
          >
            {link.label}
          </Link>
        ))}
      </div>
      <div className="tracemind-nav-status">
        <span className="status-dot" /> API Connected
      </div>
    </nav>
  )
}
