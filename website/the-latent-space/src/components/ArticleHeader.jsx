import { Link } from "react-router-dom";

export default function ArticleHeader({ article, startId = "why-lifecycle" }) {
  return (
    <header className="article-header">
      <div className="article-header-bg">
        <div className="article-header-glow article-header-glow-1" />
        <div className="article-header-glow article-header-glow-2" />
      </div>

      <div className="article-header-content">
        <nav className="article-breadcrumb" aria-label="Breadcrumb">
          <Link to="/publications">Publications</Link>
          <span aria-hidden="true">/</span>
          <span>{article.identifier}</span>
        </nav>
        <div className="article-publication-meta">
          <span className="article-category-badge">{article.category}</span>
          <span className="article-guide-label">FIELD GUIDE</span>
        </div>

        <h1 className="article-title">{article.title}</h1>
        <p className="article-subtitle">{article.subtitle}</p>

        <div className="article-meta-bar">
          <span className="article-meta-item">
            <span className="value">{article.difficulty}</span>
            <span>Level</span>
          </span>
          <span className="article-meta-item">
            <span className="dot" aria-hidden="true" />
            <span className="value">{article.readTime}</span>
            <span>Reading time</span>
          </span>
        </div>
        <a className="article-start-link" href={`#${startId}`}>
          Start reading
          <span aria-hidden="true">↓</span>
        </a>
      </div>
    </header>
  );
}
