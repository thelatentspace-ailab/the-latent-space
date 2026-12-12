import { useState } from "react";
import { Link } from "react-router-dom";
import SectionReveal from "./SectionReveal";
import { ARTICLES } from "../data/articles";
import "./../styles/cards.css";

const UPCOMING_ARTICLES = ARTICLES.filter((article) => !article.published);
const CATEGORIES = ["All topics", ...new Set(UPCOMING_ARTICLES.map((article) => article.category))];

export default function LatestDiscoveries() {
  const [activeCategory, setActiveCategory] = useState("All topics");
  const articles = activeCategory === "All topics"
    ? UPCOMING_ARTICLES
    : UPCOMING_ARTICLES.filter((article) => article.category === activeCategory);

  return (
    <section className="section latest-discoveries" id="discoveries" aria-labelledby="discoveries-heading">
      <div className="container">
        <SectionReveal className="section-header reveal-stagger">
          <span className="section-label">NEXT FROM THE LAB</span>
          <h2 className="section-heading" id="discoveries-heading">Good questions deserve great explanations.</h2>
          <p className="section-description">
            Explore the topics we’re currently researching. The featured lifecycle guide is ready to read; these are in progress.
          </p>
        </SectionReveal>

        <div className="article-filters" role="group" aria-label="Filter upcoming articles by topic">
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              className={`article-filter ${activeCategory === category ? "active" : ""}`}
              onClick={() => setActiveCategory(category)}
              aria-pressed={activeCategory === category}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="article-grid article-grid--upcoming">
          {articles.map((article, index) => (
            <Link
              key={article.id}
              to={article.route}
              className="article-card article-card--upcoming"
              aria-label={`${article.title}, coming soon`}
            >
              <div className="article-card-topline">
                <span className="article-identifier">{article.identifier}</span>
                <span className="article-status">
                  <span className="article-status-dot" aria-hidden="true" />
                  In the lab
                </span>
              </div>
              <span className="article-category">{article.category}</span>
              <h3 className="article-card-title">{article.title}</h3>
              <p className="card-description">{article.description}</p>
              <div className="article-card-bottom">
                <span>Explore the idea</span>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </div>
              <span className="article-card-index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
