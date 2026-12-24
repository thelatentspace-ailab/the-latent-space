import { useEffect } from "react";
import { createBrowserRouter, Outlet, RouterProvider } from "react-router-dom";
import Home from "./components/Home";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Experiments from "./pages/Experiments";
import Publications from "./pages/Publications";
import Build from "./pages/Build";
import Security from "./pages/Security";
import About from "./pages/About";
import Article from "./pages/Article";
import ExperimentDetail from "./pages/ExperimentDetail";
import NotFound from "./pages/NotFound";
import RouteEffects from "./components/RouteEffects";

function SiteLayout() {
  return (
    <>
      <RouteEffects />
      <Navbar />
      <main className="site-main">
        <Outlet />
      </main>
      <Footer />
    </>
  );
}

const router = createBrowserRouter([
  {
    element: <SiteLayout />,
    children: [
      {
        path: "/",
        element: <Home />,
      },
      {
        path: "/experiments",
        element: <Experiments />,
      },
      {
        path: "/publications",
        element: <Publications />,
      },
      {
        path: "/experiments/:slug",
        element: <ExperimentDetail />,
      },
      {
        path: "/build",
        element: <Build />,
      },
      {
        path: "/products",
        lazy: async () => ({ Component: (await import("./pages/Products")).default }),
      },
      {
        path: "/products/rag-trust-inspector",
        lazy: async () => ({ Component: (await import("./pages/RagTrustInspector")).default }),
      },
      {
        path: "/products/project-lens",
        lazy: async () => ({ Component: (await import("./pages/ProjectLens")).default }),
      },
      {
        path: "/products/tabsift",
        lazy: async () => ({ Component: (await import("./pages/TabSift")).default }),
      },
      {
        path: "/products/harnesslab",
        lazy: async () => ({ Component: (await import("./pages/HarnessLab")).default }),
      },
      {
        path: "/products/tracemind",
        lazy: async () => ({ Component: (await import("./pages/TraceMind")).default }),
      },
      {
        path: "/articles/harness-engineering-for-agents",
        lazy: async () => ({ Component: (await import("./pages/HarnessEngineeringArticle")).default }),
      },
      {
        path: "/articles/debugging-ai-agents-with-execution-forensics",
        lazy: async () => ({ Component: (await import("./pages/TraceMindArticle")).default }),
      },
      {
        path: "/security",
        element: <Security />,
      },
      {
        path: "/about",
        element: <About />,
      },
      {
        path: "/articles/:slug",
        element: <Article />,
      },
      {
        path: "/404",
        element: <NotFound />,
      },
      {
        path: "*",
        element: <NotFound />,
      },
    ],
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
