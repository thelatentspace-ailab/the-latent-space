import ReadingProgress from "./ReadingProgress";
import ArticleTableOfContents from "./ArticleTableOfContents";

export default function ArticleLayout({ children, sections }) {
  return (
    <article className="article-page" aria-label="Article content">
      <ReadingProgress />
      <div className="article-body">
        <aside className="article-toc-wrap-desktop">
          <ArticleTableOfContents sections={sections} />
        </aside>

        <div className="article-main">{children}</div>
      </div>
    </article>
  );
}
