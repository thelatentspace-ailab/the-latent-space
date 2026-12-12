export default function NextArticleCard({ nextArticle }) {
  return (
    <section className="next-article-card" aria-labelledby="next-article-heading">
      <div className="next-article-header">
        <span className="next-article-number">THE READING LIST</span>
        <span className="next-article-divider">·</span>
        <h2 id="next-article-heading" className="next-article-title">
          {nextArticle.title}
        </h2>
      </div>
      <p className="next-article-description">{nextArticle.description}</p>
      <a
        href={nextArticle.route}
        className="next-article-btn"
      >
        Browse upcoming guides
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </a>
    </section>
  );
}
