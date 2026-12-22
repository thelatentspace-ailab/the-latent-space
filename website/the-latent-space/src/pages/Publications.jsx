import { Link } from "react-router-dom";
import { ARTICLES } from "../data/articles";
import SectionReveal from "../components/SectionReveal";
import "./../styles/cards.css";

const PUBLISHED_ARTICLES = ARTICLES.filter((article) => article.published);

export default function Publications() {
  return (
    <div className="page">
      <div className="container">
        <SectionReveal className="reveal-stagger">
          <h1 className="section-heading">Publications</h1>
          <p className="section-description">
            Every published article and field guide from The Latent Space.
          </p>
        </SectionReveal>

        <div className="article-grid article-grid--published reveal-stagger">
          {PUBLISHED_ARTICLES.map((article) => (
            <Link
              key={article.id}
              to={article.route}
              className="article-card article-card--published"
              aria-label={article.title}
            >
              <div className="article-card-topline">
                <span className="article-identifier">{article.identifier}</span>
                <span className="article-status article-status--published">
                  <span className="article-status-dot" aria-hidden="true" />
                  Published
                </span>
              </div>
              <span className="article-category">{article.category}</span>
              <h3 className="article-card-title">{article.title}</h3>
              <p className="card-description">{article.description}</p>
              <div className="article-card-bottom">
                <span>{article.readTime ? `${article.readTime} read` : "Read article"}</span>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
