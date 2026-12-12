import { useEffect, useState, useRef } from "react";

export default function ArticleTableOfContents({ sections }) {
  const [activeId, setActiveId] = useState(null);
  const containerRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        });
      },
      { threshold: 0.25, rootMargin: "-120px 0% -65% 0%" }
    );

    document.querySelectorAll("section[id], div[id]").forEach((el) => {
      observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  if (!sections || sections.length === 0) return null;

  return (
    <nav className="article-toc-wrap" aria-label="Table of contents" ref={containerRef}>
      <div className="article-toc">
        <h2 className="article-toc-title">Contents</h2>
        <ul className="article-toc-list">
          {sections.map((section) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(section.id);
                }}
                className={activeId === section.id ? "active" : ""}
              >
                {section.title}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
