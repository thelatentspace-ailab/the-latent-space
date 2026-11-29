import { useCallback, useEffect, useRef, useState } from "react";

const THEME_TRANSITION_MS = 700;

const getStoredTheme = () => {
  if (typeof localStorage === "undefined") return null;
  return localStorage.getItem("latent-theme");
};

const getSystemTheme = () => {
  if (typeof window === "undefined") return "dark";
  return window.matchMedia("(prefers-color-scheme: light)").matches
    ? "light"
    : "dark";
};

export default function ThemeToggle() {
  const [theme, setTheme] = useState(getStoredTheme() || getSystemTheme());
  const [mounted, setMounted] = useState(false);
  const transitionTimer = useRef(null);

  const applyTheme = useCallback(
    (next) => {
      const root = document.documentElement;
      window.clearTimeout(transitionTimer.current);

      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        root.classList.add("theme-transitioning");
        transitionTimer.current = window.setTimeout(() => {
          root.classList.remove("theme-transitioning");
          transitionTimer.current = null;
        }, THEME_TRANSITION_MS + 50);
      } else {
        root.classList.remove("theme-transitioning");
      }

      setTheme(next);
      root.dataset.theme = next;
      if (typeof localStorage !== "undefined") {
        localStorage.setItem("latent-theme", next);
      }
    },
    []
  );

  useEffect(() => {
    setMounted(true);
    const stored = getStoredTheme();
    const initial = stored || getSystemTheme();
    document.documentElement.dataset.theme = initial;

    return () => {
      window.clearTimeout(transitionTimer.current);
      document.documentElement.classList.remove("theme-transitioning");
    };
  }, []);

  const toggle = () => {
    applyTheme(theme === "dark" ? "light" : "dark");
  };

  if (!mounted) return null;

  return (
    <button
      className={`theme-toggle theme-toggle--${theme}`}
      onClick={toggle}
      aria-pressed={theme === "light"}
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
      title={theme === "dark" ? "Light theme" : "Dark theme"}
    >
      <span className="theme-toggle-track-icon" aria-hidden="true">
        {theme === "dark" ? "☀" : "☾"}
      </span>
      <span className="theme-toggle-thumb" aria-hidden="true">
        <span className="theme-toggle-thumb-icon">
          {theme === "dark" ? "☾" : "☀"}
        </span>
      </span>
      <span className="visually-hidden">
        {theme === "dark" ? "Dark theme" : "Light theme"}
      </span>
    </button>
  );
}
