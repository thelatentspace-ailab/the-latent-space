import { useState } from "react";
import { EXPERIMENTS } from "../data/experiments";
import SectionReveal from "../components/SectionReveal";
import "./../styles/cards.css";

export default function Experiments() {
  const [filter, setFilter] = useState("all");

  const categories = ["all", ...new Set(EXPERIMENTS.map((e) => e.category))];
  const filtered = filter === "all" ? EXPERIMENTS : EXPERIMENTS.filter((e) => e.category === filter);

  return (
    <div className="page">
      <nav className="page-nav" aria-label="Experiment filters">
        {categories.map((cat) => (
          <button
            key={cat}
            className={`filter-btn ${filter === cat ? "active" : ""}`}
            onClick={() => setFilter(cat)}
          >
            {cat}
          </button>
        ))}
      </nav>

      <div className="container">
        <SectionReveal className="reveal-stagger">
          <h1 className="section-heading">Experiments Library</h1>
          <p className="section-description">
            Browse every experiment on The Latent Space. Each experiment
            includes a Colab notebook, source code and a guided walkthrough.
          </p>
        </SectionReveal>

        <div className="experiment-grid reveal-stagger">
          {filtered.map((exp) => (
            <a
              key={exp.id}
              href={exp.route}
              className="experiment-card card reveal"
            >
              <div className="card-body">
                <span className="card-tag">EXPERIMENT {exp.id}</span>
                <span className="experiment-category">{exp.category}</span>
                <h3 className="card-title">{exp.title}</h3>
                <p className="card-description">{exp.description}</p>
                <div className="card-topics">
                  {exp.tags.map((tag) => (
                    <span key={tag} className="badge">{tag}</span>
                  ))}
                </div>
              </div>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
