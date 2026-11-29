# The Latent Space

**The Latent Space** — Exploring Intelligence. One Experiment at a Time.

A premium, independent AI research and experimentation platform built as a static frontend. Understand the mechanisms behind Large Language Models, AI Agents and AI Security through hands-on interactive experiments, visual explanations and technical articles.

## Tech Stack

* React + Vite
* JavaScript (ES modules)
* CSS3 (CSS variables, Grid, Flexbox)
* React Router
* Intersection Observer for scroll reveals
* SVG illustrations (no external images)

Deployable for free on **Cloudflare Pages** via **GitHub**. No backend, no paid APIs, no database.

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

## Deployment — Cloudflare Pages

1. Push this repository to GitHub.
2. Log in to Cloudflare Pages and create a new project, connecting the GitHub repository.
3. Configure the build settings:
   * **Build command:** `npm run build`
   * **Output directory:** `dist`
   * **Root directory:** `/` (or the repo root)
4. Save and deploy. Cloudflare Pages will rebuild on every push.

No environment variables or paid services are required.

## Updating Social Links

Edit `src/data/social.js`. Update the `github` and `linkedin` URLs under `SOCIAL`. These are used across the Navbar, Footer and About section.

## Adding New Articles

1. Open `src/data/articles.js`.
2. Add a new entry to the `ARTICLES` array with `id`, `identifier`, `category`, `title`, `description`, `readTime` and `route`.
3. The `LatestDiscoveries` section renders automatically.

## Adding New Experiments

1. Open `src/data/experiments.js`.
2. Add a new entry to the `EXPERIMENTS` array with `id`, `title`, `category`, `description`, `difficulty`, `readTime`, `colabUrl`, `githubUrl`, `route` and `tags`.
3. Reference `route` from your experiment detail page or Colab notebook.

## Connecting Google Colab Notebooks

Set the `colabUrl` field on any experiment to a public Google Colab notebook link (e.g. `https://colab.research.google.com/...`). The "Launch Experiment" button links directly to it.

## Notes

* All AI demonstrations in the Playground are browser-based simulations. They are clearly labelled as demonstrations and do not perform live model inference.
* Placeholder URLs (`#`) are used for Colab notebooks and GitHub repositories until real links are available.
* No API keys or secrets are stored in the frontend.
