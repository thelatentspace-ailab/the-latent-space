import SectionReveal from "./SectionReveal";
import { PROJECTS } from "../data/projects";
import "./../styles/cards.css";

export default function Projects() {
  return (
    <section className="section projects" id="build" aria-label="Projects">
      <div className="container">
        <SectionReveal className="section-header reveal-stagger">
          <span className="section-label">FROM CONCEPT TO IMPLEMENTATION</span>
          <h2 className="section-heading">From concept to code</h2>
          <p className="section-description">
            Practical AI implementations you can study, run and extend. Project
            detail pages include architecture, implementation and Colab
            notebooks.
          </p>
        </SectionReveal>

        <div className="project-grid reveal-stagger">
          {PROJECTS.map((project) => (
            <div key={project.id} className="project-card card reveal">
              <span className="project-status">
                {project.status === "placeholder" ? "Placeholder — coming soon" : "Available"}
              </span>
              <span className="card-tag">{project.identifier}</span>
              <h3 className="card-title">{project.title}</h3>
              <p className="card-description">{project.description}</p>
              <div className="project-tech">
                {project.technologies.map((tech) => (
                  <span key={tech} className="badge">
                    {tech}
                  </span>
                ))}
              </div>
              <a href={project.route} className="card-arrow">
                View project<svg viewBox="0 0 24 24"><path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
