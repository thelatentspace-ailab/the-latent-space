import { useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import SectionReveal from "../components/SectionReveal";
import { getExperimentBySlug } from "../data/experiments";
import "./../styles/cards.css";

export default function ExperimentDetail() {
  const { slug } = useParams();
  const [experiment, setExperiment] = useState(null);

  useEffect(() => {
    const found = getExperimentBySlug(slug);
    setExperiment(found);

    if (found) {
      document.title = `${found.title} — The Latent Space`;
    }

    return () => {
      document.title = "The Latent Space — Exploring Intelligence. One Experiment at a Time.";
    };
  }, [slug]);

  if (!experiment) {
    return (
      <div className="page">
        <div className="container">
          <SectionReveal className="reveal-stagger">
            <h1 className="section-heading">Experiment not found</h1>
            <p className="section-description">
              The experiment you requested could not be found.
            </p>
          </SectionReveal>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="container">
        <SectionReveal className="reveal-stagger">
          <span className="section-label">EXPERIMENT {experiment.id}</span>
          <h1 className="section-heading">{experiment.title}</h1>
          <p className="section-description">{experiment.description}</p>
        </SectionReveal>

        <div className="experiment-detail-card card reveal" style={{ maxWidth: "720px", margin: "0 auto 3rem" }}>
          <div className="card-body">
            <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", marginBottom: "1.5rem" }}>
              <span className="badge badge-accent">{experiment.difficulty}</span>
              <span className="badge">{experiment.readTime}</span>
              <span className="badge">{experiment.category}</span>
            </div>

            <h2 style={{ fontFamily: "var(--font-heading)", fontSize: "1.5rem", marginBottom: "1rem", color: "var(--text-primary)" }}>
              What you will build
            </h2>
            <p style={{ color: "var(--text-secondary)", lineHeight: "1.7", marginBottom: "1.5rem" }}>
              A complete end-to-end machine learning pipeline that loads the California Housing dataset,
              explores it statistically and visually, splits it into training and test sets, trains a linear
              regression model, makes predictions, and evaluates performance using MAE, MSE, RMSE, and R².
            </p>

            <h2 style={{ fontFamily: "var(--font-heading)", fontSize: "1.5rem", marginBottom: "1rem", color: "var(--text-primary)" }}>
              Technologies
            </h2>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "1.5rem" }}>
              {["Python", "NumPy", "Pandas", "Matplotlib", "Seaborn", "Scikit-learn"].map((tech) => (
                <span key={tech} className="badge">{tech}</span>
              ))}
            </div>

            <h2 style={{ fontFamily: "var(--font-heading)", fontSize: "1.5rem", marginBottom: "1rem", color: "var(--text-primary)" }}>
              Learning objectives
            </h2>
            <ul style={{ color: "var(--text-secondary)", lineHeight: "1.7", marginLeft: "1.5rem", marginBottom: "2rem" }}>
              <li>Understand what a machine learning dataset looks like.</li>
              <li>Explore and understand data using statistics and visualisation.</li>
              <li>Prepare data for machine learning, including train/test splitting.</li>
              <li>Distinguish features from the target variable.</li>
              <li>Fit a linear regression model and interpret its coefficients.</li>
              <li>Generate predictions on unseen data.</li>
              <li>Evaluate performance using MAE, MSE, RMSE, and R².</li>
              <li>Recognise the limitations of a basic ML pipeline.</li>
            </ul>

            <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
              <a
                href={experiment.colabUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn--primary"
              >
                Open in Google Colab
                <span aria-hidden="true"> →</span>
              </a>
              <a
                href={experiment.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn--outline"
              >
                View on GitHub
                <span aria-hidden="true"> →</span>
              </a>
            </div>
          </div>
        </div>

        <SectionReveal className="reveal-stagger">
          <hr style={{ border: 0, borderTop: "1px solid var(--border-subtle)", margin: "3rem 0" }} aria-hidden="true" />
          <p style={{ textAlign: "center", color: "var(--text-secondary)", fontSize: "0.85rem", fontFamily: "var(--font-mono)" }}>
            Companion guide:{" "}
            <a
              href="/articles/ml-development-lifecycle"
              style={{ color: "var(--accent-primary)", textDecoration: "none" }}
            >
              Publication 001 — From Data to Intelligence: Understanding the Machine Learning Development Life Cycle
            </a>
          </p>
        </SectionReveal>
      </div>
    </div>
  );
}
