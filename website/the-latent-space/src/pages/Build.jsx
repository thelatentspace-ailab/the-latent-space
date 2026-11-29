import { PROJECTS } from "../data/projects";
import SectionReveal from "../components/SectionReveal";
import "./../styles/cards.css";

export default function Build() {
  return (
    <div className="page">
      <div className="container">
        <SectionReveal className="reveal-stagger">
          <h1 className="section-heading">Build</h1>
          <p className="section-description">
            From concept to code. Practical AI implementations with full
            architecture, implementation guides and Colab notebooks.
          </p>
        </SectionReveal>

        <div className="project-grid reveal-stagger">
          {PROJECTS.map((project) => (
            <div key={project.id} className="project-card card reveal">
              <span className="project-status">Placeholder — detail page coming soon</span>
              <span className="card-tag">{project.identifier}</span>
              <h3 className="card-title">{project.title}</h3>
              <p className="card-description">{project.description}</p>
              <div className="project-tech">
                {project.technologies.map((tech) => (
                  <span key={tech} className="badge">{tech}</span>
                ))}
              </div>
              <p className="card-description" style={{ fontSize: "0.85rem", marginTop: "1rem" }}>
                This project detail page is a placeholder. Connect your GitHub
                repository and Google Colab notebook to make it live.
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
