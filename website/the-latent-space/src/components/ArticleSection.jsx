export default function ArticleSection({ children, index, title, description, id }) {
  return (
    <section className="article-section" id={id} aria-labelledby={id ? `${id}-heading` : undefined}>
      <div className="article-section-header">
        {index && <span className="article-section-index">{index}</span>}
        <h2 id={id ? `${id}-heading` : undefined} className="article-section-title">
          {title}
        </h2>
      </div>
      {description && <p className="article-section-description">{description}</p>}
      <div className="article-body-content">{children}</div>
    </section>
  );
}
