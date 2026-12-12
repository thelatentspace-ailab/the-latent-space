# The Latent Space

**The Latent Space** — Exploring Intelligence. One Experiment at a Time.

A premium, independent AI research and experimentation platform built as a static frontend. Understand the mechanisms behind Large Language Models, AI Agents and AI Security through hands-on interactive experiments, visual explanations and technical articles.

## Tech Stack

* React + Vite
* JavaScript (ES modules)
* CSS3 (CSS variables, Grid, Flexbox)
* React Router
* Transformers.js / ONNX Runtime Web for private, browser-based model inference
* PDF.js for local PDF text extraction
* Intersection Observer for scroll reveals
* SVG illustrations (no external images)

Deployable on **Vercel** via **GitHub**. No backend, paid APIs or database required for the current static site.

## Project Structure

```
the-latent-space/
├── public/              # Static assets (favicon, logo, robots.txt, sitemap.xml)
├── src/
│   ├── components/      # Shared UI components & page sections
│   ├── pages/           # Route-level pages
│   ├── data/            # Centralized content (experiments, articles, projects, domains, social)
│   ├── styles/          # Component-scoped CSS
│   ├── App.jsx          # Router configuration
│   └── main.jsx         # Entry point
├── notebooks/           # Placeholder for Google Colab notebooks
├── index.html
├── vite.config.js
├── package.json
├── README.md
└── .gitignore
```

Product specs and evaluation fixtures live in the repository-level `products/` directory.

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Run locally

```bash
npm run dev
```

The site starts on `http://localhost:5173` (or the next available port).

### 3. Build for production

```bash
npm run build
```

Output is generated in `dist/`. Preview it locally with:

```bash
npm run preview
```

## Deployment — Vercel

1. Push this repository to GitHub.
2. Import the repository in Vercel.
3. Set the project root to `website/the-latent-space`, the build command to `npm run build`, and the output directory to `dist`.
4. Deploy. Vercel will rebuild on each push.

No environment variables or paid services are required.

## Updating Social Links

Edit `src/data/social.js`. Update the `github` and `linkedin` URLs under `SOCIAL`. These are used across the Navbar, Footer and About section.

## Products

The product catalogue is at `/products`. The first product, **RAG Trust Inspector**, runs the open Apache-2.0 `Horizon-Labs/prompt-injection-guard-small` model in the browser. Documents are not uploaded to an application server. Model weights are downloaded from Hugging Face on first use; there is no hosted inference key or per-request fee. See [`products/rag-trust-inspector/README.md`](../../products/rag-trust-inspector/README.md) for product details, limits, and evaluation smoke cases.

## Adding New Articles

1. Open `src/data/articles.js`.
2. Add a new entry to the `ARTICLES` array with `id`, `identifier`, `category`, `title`, `description`, `readTime` and `route`.
3. The `LatestDiscoveries` section renders automatically.

## Adding New Experiments

1. Open `src/data/experiments.js`.
2. Add a new entry to the `EXPERIMENTS` array with `id`, `title`, `category`, `description`, `difficulty`, `readTime`, `colabUrl`, `githubUrl`, `route` and `tags`.
3. Reference `route` from your experiment detail page or Colab notebook.

## Publishing a Weekly Build

Add the finished product to `src/data/buildLog.js`. Include a short summary, the learner level, stack, outcome, and links to the runnable build and source repository. The Build page renders each entry in the shipped archive. Keep future ideas in `src/data/projects.js` until their code or notebook is ready to share.

## Learning paths

Edit `src/data/learningPaths.js` to adjust the beginner, intermediate and advanced entry points shown on the homepage. Use routes that already exist in `src/App.jsx`.

## Connecting Google Colab Notebooks

Set the `colabUrl` field on any experiment to a public Google Colab notebook link (e.g. `https://colab.research.google.com/...`). The "Launch Experiment" button links directly to it.

## Notes

* All AI demonstrations in the Playground are browser-based simulations. They are clearly labelled as demonstrations and do not perform live model inference.
* Placeholder URLs (`#`) are used for Colab notebooks and GitHub repositories until real links are available.
* No API keys or secrets are stored in the frontend.
