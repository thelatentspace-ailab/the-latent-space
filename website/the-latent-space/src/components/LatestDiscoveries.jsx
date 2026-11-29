import SectionReveal from "./SectionReveal";
import { ARTICLES } from "../data/articles";
import "./../styles/cards.css";

export default function LatestDiscoveries() {
  return (
    <section className="section latest-discoveries" id="discoveries" aria-label="Latest discoveries">
      <div className="container">
        <SectionReveal className="section-header reveal-stagger">
          <span className="section-label">FRESH FROM THE LAB</span>
          <h2 className="section-heading">Ideas, discoveries and concepts worth exploring.</h2>
          <p className="section-description">
            Technical articles breaking down complex AI topics into clear,
            practical explanations.
          </p>
        </SectionReveal>

        <div className="article-grid reveal-stagger">
          {ARTICLES.map((article) => (
            <div key={article.id} className="article-card card reveal">
              <span className="article-identifier">{article.identifier}</span>
              <span className="article-category">{article.category}</span>
              <h3 className="article-title">{article.title}</h3>
              <p className="card-description">{article.description}</p>
              <div className="article-meta">
                <span>Read</span>
                <span>{article.readTime}</span>
              </div>
              <a href={article.route} className="card-arrow">
                Explore article<svg viewBox="0 0 24 24"><path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
