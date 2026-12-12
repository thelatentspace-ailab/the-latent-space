import { useEffect, useRef, useState, useCallback } from "react";

const STORAGE_KEY_PREFIX = "tls_highlights_";
const HIGHLIGHT_CLASS = "article-highlight";

const HIGHLIGHT_ICON = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
    <polyline points="13 2 13 9 20 9" />
  </svg>
);

function unwrapHighlights(container) {
  container.querySelectorAll(`.${HIGHLIGHT_CLASS}`).forEach((el) => {
    const parent = el.parentNode;
    if (!parent) return;
    parent.replaceChild(document.createTextNode(el.textContent), el);
  });
  container.normalize();
}

function collectTextNodes(container) {
  const nodes = [];
  const walker = document.createTreeWalker(
    container,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode: (node) => {
        if (!node.textContent.trim()) return NodeFilter.FILTER_SKIP;
        const parent = node.parentNode;
        if (!parent) return NodeFilter.FILTER_SKIP;
        if (parent.classList && parent.classList.contains(HIGHLIGHT_CLASS)) {
          return NodeFilter.FILTER_SKIP;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    }
  );
  let current;
  while ((current = walker.nextNode())) nodes.push(current);
  return nodes;
}

function applyHighlights(container, highlights) {
  if (!container) return;
  unwrapHighlights(container);

  highlights.forEach(({ id, text }) => {
    if (!text) return;
    let textNodes = collectTextNodes(container);
    textNodes.forEach((node) => {
      const parent = node.parentNode;
      if (!parent) return;
      const index = node.textContent.indexOf(text);
      if (index === -1) return;

      const before = node.textContent.slice(0, index);
      const match = node.textContent.slice(index, index + text.length);
      const after = node.textContent.slice(index + text.length);

      const mark = document.createElement("mark");
      mark.className = HIGHLIGHT_CLASS;
      mark.dataset.id = id;
      mark.textContent = match;

      if (before) parent.insertBefore(document.createTextNode(before), node);
      parent.insertBefore(mark, node);
      if (after) parent.insertBefore(document.createTextNode(after), node);
      parent.removeChild(node);
    });
  });
}

export default function ArticleHighlighter({ children, articleSlug }) {
  const contentRef = useRef(null);
  const [isActive, setIsActive] = useState(false);
  const [highlights, setHighlights] = useState([]);
  const storageKey = `${STORAGE_KEY_PREFIX}${articleSlug}`;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) setHighlights(JSON.parse(raw));
    } catch {}
  }, [storageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(highlights));
    } catch {}
  }, [highlights, storageKey]);

  useEffect(() => {
    const container = contentRef.current;
    if (!container) return;
    applyHighlights(container, highlights);
  }, [highlights]);

  const handleSelection = useCallback(() => {
    if (!isActive) return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    const selectedText = range.toString().trim();
    if (!selectedText) return;

    const id = `hl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    const contents = range.extractContents();
    const mark = document.createElement("mark");
    mark.className = HIGHLIGHT_CLASS;
    mark.dataset.id = id;
    mark.appendChild(contents);
    range.insertNode(mark);

    setHighlights((prev) => [...prev, { id, text: selectedText }]);
    sel.removeAllRanges();
  }, [isActive]);

  const handleContentClick = useCallback(
    (event) => {
      const mark = event.target.closest(`.${HIGHLIGHT_CLASS}`);
      if (!mark) return;
      event.preventDefault();
      const id = mark.dataset.id;
      const parent = mark.parentNode;
      if (!parent) return;
      parent.replaceChild(document.createTextNode(mark.textContent), mark);
      parent.normalize();
      setHighlights((prev) => prev.filter((h) => h.id !== id));
    },
    []
  );

  const handleMouseUp = useCallback(() => {
    setTimeout(handleSelection, 50);
  }, [handleSelection]);

  useEffect(() => {
    const container = contentRef.current;
    if (!container) return;
    container.addEventListener("click", handleContentClick);
    container.addEventListener("mouseup", handleMouseUp);
    return () => {
      container.removeEventListener("click", handleContentClick);
      container.removeEventListener("mouseup", handleMouseUp);
    };
  }, [handleContentClick, handleMouseUp]);

  const toggleHighlighter = () => {
    setIsActive((prev) => {
      const next = !prev;
      if (!next) {
        window.getSelection()?.removeAllRanges();
      }
      return next;
    });
  };

  const clearHighlights = () => {
    const container = contentRef.current;
    if (container) unwrapHighlights(container);
    setHighlights([]);
  };

  return (
    <div className="article-highlighter-wrap" ref={contentRef}>
      <div className="article-highlighter-toolbar">
        <button
          className={`article-highlighter-toggle ${isActive ? "active" : ""}`}
          onClick={toggleHighlighter}
          aria-pressed={isActive}
          aria-label={isActive ? "Disable text highlighter" : "Enable text highlighter"}
          title={isActive ? "Highlighter ON — select text to highlight" : "Highlighter OFF"}
        >
          {HIGHLIGHT_ICON}
          <span className="article-highlighter-label">
            {isActive ? "Highlighting ON" : "Highlighter"}
          </span>
        </button>
        {highlights.length > 0 && (
          <button
            className="article-highlighter-clear"
            onClick={clearHighlights}
            aria-label="Clear all highlights"
            title="Clear all highlights"
          >
            Clear
          </button>
        )}
      </div>
      <div className="article-highlighter-content">{children}</div>
      {isActive && (
        <div className="article-highlighter-hint">
          Select text to highlight it. Click a highlight to remove it.
        </div>
      )}
    </div>
  );
}
