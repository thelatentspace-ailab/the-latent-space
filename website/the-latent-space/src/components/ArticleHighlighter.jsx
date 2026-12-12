import { useCallback, useEffect, useRef, useState } from "react";

const STORAGE_KEY_PREFIX = "tls_highlights_";
const HIGHLIGHT_CLASS = "article-highlight";
const BLOCK_SELECTOR = "p, li, blockquote, h2, h3, h4";

const HIGHLIGHT_ICON = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m15 4 5 5M4 20l4.5-1 10-10a2.12 2.12 0 0 0-3-3l-10 10L4 20Z" />
    <path d="M13.5 5.5 18.5 10.5" />
  </svg>
);

function getBlocks(container) {
  const blocks = [...container.querySelectorAll(BLOCK_SELECTOR)];
  if (container.matches(BLOCK_SELECTOR)) blocks.unshift(container);
  return blocks;
}

function getTextNodes(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  return nodes;
}

function makeRangeAt(root, start, length) {
  const nodes = getTextNodes(root);
  let cursor = 0;
  let startNode;
  let endNode;
  let startOffset = 0;
  let endOffset = 0;
  for (const node of nodes) {
    const next = cursor + node.textContent.length;
    if (!startNode && start >= cursor && start < next) {
      startNode = node;
      startOffset = start - cursor;
    }
    if (start + length > cursor && start + length <= next) {
      endNode = node;
      endOffset = start + length - cursor;
      break;
    }
    cursor = next;
  }
  if (!startNode || !endNode) return null;
  const range = document.createRange();
  range.setStart(startNode, startOffset);
  range.setEnd(endNode, endOffset);
  return range;
}

function getBlockText(root) {
  return getTextNodes(root).map((node) => node.textContent).join("");
}

function applyHighlights(container, highlights) {
  container.querySelectorAll(`.${HIGHLIGHT_CLASS}`).forEach((mark) => {
    mark.replaceWith(document.createTextNode(mark.textContent));
  });
  container.normalize();

  const blocks = getBlocks(container);
  [...highlights].sort((a, b) => (a.block ?? 0) - (b.block ?? 0) || (a.offset ?? 0) - (b.offset ?? 0)).forEach(({ id, text, block: savedBlock, offset }) => {
    if (!text) return;
    let blockIndex = Number.isInteger(savedBlock) ? savedBlock : -1;
    let matchOffset = Number.isInteger(offset) ? offset : -1;
    if (blockIndex < 0 || !blocks[blockIndex]) {
      blockIndex = blocks.findIndex((block) => getBlockText(block).includes(text));
      matchOffset = blockIndex < 0 ? -1 : getBlockText(blocks[blockIndex]).indexOf(text);
    } else if (getBlockText(blocks[blockIndex]).slice(matchOffset, matchOffset + text.length) !== text) {
      matchOffset = getBlockText(blocks[blockIndex]).indexOf(text);
    }
    if (blockIndex < 0 || matchOffset < 0) return;
    const range = makeRangeAt(blocks[blockIndex], matchOffset, text.length);
    if (!range || range.collapsed) return;
    if ([...blocks[blockIndex].querySelectorAll(`.${HIGHLIGHT_CLASS}`)].some((mark) => range.intersectsNode(mark))) return;
    const mark = document.createElement("mark");
    mark.className = HIGHLIGHT_CLASS;
    mark.dataset.id = id;
    try {
      mark.appendChild(range.extractContents());
      range.insertNode(mark);
    } catch {
      // Skip malformed or overlapping saved ranges instead of breaking article markup.
    }
  });
}

export default function ArticleHighlighter({ children, articleSlug }) {
  const contentRef = useRef(null);
  const [isActive, setIsActive] = useState(false);
  const [highlights, setHighlights] = useState(() => {
    try {
      const raw = window.localStorage.getItem(`${STORAGE_KEY_PREFIX}${articleSlug}`);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((item) => item && typeof item.text === "string" && item.id) : [];
    } catch {
      return [];
    }
  });
  const [showTools, setShowTools] = useState(false);
  const storageKey = `${STORAGE_KEY_PREFIX}${articleSlug}`;

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(highlights)); } catch { /* Storage may be unavailable. */ }
  }, [highlights, storageKey]);

  useEffect(() => {
    if (contentRef.current) applyHighlights(contentRef.current, highlights);
  }, [highlights]);

  const handleSelection = useCallback(() => {
    if (!isActive || !contentRef.current) return;
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !selection.rangeCount) return;
    const range = selection.getRangeAt(0);
    const content = contentRef.current;
    if (!content.contains(range.startContainer) || !content.contains(range.endContainer)) return;
    const selectedText = range.toString();
    if (!selectedText.trim()) return;

    const startElement = range.startContainer.nodeType === Node.ELEMENT_NODE ? range.startContainer : range.startContainer.parentElement;
    const endElement = range.endContainer.nodeType === Node.ELEMENT_NODE ? range.endContainer : range.endContainer.parentElement;
    const block = startElement?.closest(BLOCK_SELECTOR);
    if (!block || block !== endElement?.closest(BLOCK_SELECTOR) || !content.contains(block)) return;
    const blocks = getBlocks(content);
    const blockIndex = blocks.indexOf(block);
    const beforeRange = document.createRange();
    beforeRange.selectNodeContents(block);
    beforeRange.setEnd(range.startContainer, range.startOffset);
    const offset = beforeRange.toString().length;
    const id = `hl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    if ([...block.querySelectorAll(`.${HIGHLIGHT_CLASS}`)].some((existingMark) => range.intersectsNode(existingMark))) {
      selection.removeAllRanges();
      return;
    }
    const mark = document.createElement("mark");
    mark.className = HIGHLIGHT_CLASS;
    mark.dataset.id = id;
    try {
      mark.appendChild(range.extractContents());
      range.insertNode(mark);
      setHighlights((prev) => [...prev, { id, text: selectedText, block: blockIndex, offset }]);
    } catch {
      // Ignore selections that cannot be represented without changing article structure.
    }
    selection.removeAllRanges();
  }, [isActive]);

  const handleContentClick = useCallback((event) => {
    const mark = event.target.closest(`.${HIGHLIGHT_CLASS}`);
    if (!mark || !contentRef.current?.contains(mark)) return;
    event.preventDefault();
    const { id } = mark.dataset;
    const parent = mark.parentNode;
    mark.replaceWith(document.createTextNode(mark.textContent));
    parent?.normalize();
    setHighlights((prev) => prev.filter((highlight) => highlight.id !== id));
  }, []);

  useEffect(() => {
    const content = contentRef.current;
    if (!content) return undefined;
    const handleMouseUp = () => window.setTimeout(handleSelection, 0);
    const handleKeyUp = (event) => {
      if (["Shift", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) handleSelection();
    };
    content.addEventListener("click", handleContentClick);
    content.addEventListener("mouseup", handleMouseUp);
    content.addEventListener("keyup", handleKeyUp);
    return () => {
      content.removeEventListener("click", handleContentClick);
      content.removeEventListener("mouseup", handleMouseUp);
      content.removeEventListener("keyup", handleKeyUp);
    };
  }, [handleContentClick, handleSelection]);

  const toggleHighlighter = () => {
    setIsActive((active) => {
      if (active) window.getSelection()?.removeAllRanges();
      return !active;
    });
  };

  const clearHighlights = () => {
    setHighlights([]);
    setShowTools(false);
  };

  return (
    <div className="article-highlighter-wrap">
      <div className="article-highlighter-content" ref={contentRef}>{children}</div>
      <div className="article-highlighter-fab-wrap">
        {showTools && (
          <div className="article-highlighter-popover" role="group" aria-label="Highlight tools">
            <p>{isActive ? "Select text in a paragraph to highlight it." : "Turn on to highlight text while reading."}</p>
            {highlights.length > 0 && <button className="article-highlighter-clear" onClick={clearHighlights}>Clear all highlights ({highlights.length})</button>}
          </div>
        )}
        <button
          className={`article-highlighter-toggle ${isActive ? "active" : ""}`}
          onClick={() => { setShowTools((shown) => !shown); toggleHighlighter(); }}
          aria-pressed={isActive}
          aria-expanded={showTools}
          aria-label={isActive ? "Disable text highlighter" : "Enable text highlighter"}
          title={isActive ? "Highlighter on" : "Highlighter"}
        >{HIGHLIGHT_ICON}</button>
      </div>
    </div>
  );
}
