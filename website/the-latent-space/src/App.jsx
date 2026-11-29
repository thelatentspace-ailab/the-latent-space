import { useEffect } from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import Home from "./components/Home";
import Experiments from "./pages/Experiments";
import Build from "./pages/Build";
import Security from "./pages/Security";
import About from "./pages/About";

const router = createBrowserRouter([
  {
    path: "/",
    element: <Home />,
  },
  {
    path: "/experiments",
    element: <Experiments />,
  },
  {
    path: "/build",
    element: <Build />,
  },
  {
    path: "/security",
    element: <Security />,
  },
  {
    path: "/about",
    element: <About />,
  },
]);

function App() {
  useEffect(() => {
    const observed = new WeakSet();
    const supportsIntersectionObserver = "IntersectionObserver" in window;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const observer = supportsIntersectionObserver
      ? new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                entry.target.classList.add("visible");
                observer.unobserve(entry.target);
              }
            });
          },
          { threshold: 0.1, rootMargin: "0px 0px -80px 0px" }
        )
      : null;

    const observeReveals = (root) => {
      if (root.matches?.(".reveal, .reveal-stagger")) {
        revealElement(root);
      }

      root.querySelectorAll?.(".reveal, .reveal-stagger").forEach(revealElement);
    };

    const revealElement = (element) => {
      if (observed.has(element)) return;
      observed.add(element);

      if (!observer || prefersReducedMotion) {
        element.classList.add("visible");
      } else {
        observer.observe(element);
      }
    };

    observeReveals(document.body);

    const mutations = new MutationObserver((records) => {
      records.forEach((record) => {
        record.addedNodes.forEach((node) => {
          if (node instanceof Element) observeReveals(node);
        });
      });
    });
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer?.disconnect();
      mutations.disconnect();
    };
  }, []);

  return <RouterProvider router={router} />;
}

export default App;
