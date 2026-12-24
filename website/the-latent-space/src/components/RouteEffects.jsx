import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

/**
 * Handles route-level scroll behavior and redirects clicks on dead links
 * (placeholder "#" links and hash anchors with no matching target) to /404.
 */
export default function RouteEffects() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (location.hash) {
      const id = decodeURIComponent(location.hash.slice(1));
      let cancelled = false;

      const attempt = (triesLeft) => {
        if (cancelled) return;
        const target = id ? document.getElementById(id) : null;
        if (target) {
          target.scrollIntoView({ behavior: "smooth", block: "start" });
        } else if (triesLeft > 0) {
          requestAnimationFrame(() => attempt(triesLeft - 1));
        } else {
          navigate("/404", { replace: true });
        }
      };

      requestAnimationFrame(() => attempt(6));
      return () => {
        cancelled = true;
      };
    }

    window.scrollTo({ top: 0, left: 0 });
    return undefined;
  }, [location.pathname, location.hash, navigate]);

  useEffect(() => {
    const handleClick = (event) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!anchor || anchor.hasAttribute("download")) return;

      const rawHref = (anchor.getAttribute("href") || "").trim();
      if (!rawHref) return;

      const isPlaceholder =
        rawHref === "#" || rawHref.toLowerCase().startsWith("javascript:");
      const isDeadHash =
        rawHref.startsWith("#") &&
        rawHref.length > 1 &&
        !document.getElementById(decodeURIComponent(rawHref.slice(1)));

      if (isPlaceholder || isDeadHash) {
        event.preventDefault();
        navigate("/404");
      }
    };

    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [navigate]);

  return null;
}
