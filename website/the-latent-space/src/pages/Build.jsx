import { PROJECTS } from "../data/projects";
import { BUILD_LOG } from "../data/buildLog";
import SectionReveal from "../components/SectionReveal";
import "./../styles/cards.css";

export default function Build() {
  return (
    <div className="page">
      <div className="container">
        <SectionReveal className="reveal-stagger">
          <span className="section-label">A NEW HANDS-ON PRODUCT EVERY WEEK</span>
          <h1 className="section-heading">The weekly build log</h1>
          <p className="section-description">
            Follow each idea from a learning goal to a working AI product. Every entry shares what was built, what you will learn, and links to the code or live notebook.
          </p>
        </SectionReveal>

        <section className="build-log" aria-label="Published weekly builds">
          <h2 className="section-heading">Shipped builds</h2>
          <div className="project-grid reveal-stagger">
            {BUILD_LOG.map((build) => (
              <article key={build.id} className="project-card card reveal">
                <span className="project-status">{build.label}</span>
                <span className="card-tag">{build.level} · PRODUCT</span>
                <h3 className="card-title">{build.title}</h3>
                <p className="card-description">{build.summary}</p>
                <p className="build-outcome"><strong>You will make:</strong> {build.outcome}</p>
                <div className="project-tech">{build.stack.map((tech) => <span key={tech} className="badge">{tech}</span>)}</div>
                <div className="build-actions">
                  <a className="btn btn--primary" href={build.demoUrl} target="_blank" rel="noreferrer">Open the build ↗</a>
                  <a className="card-arrow" href={build.repoUrl} target="_blank" rel="noreferrer">View source ↗</a>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="build-next" aria-label="Upcoming build ideas">
          <span className="section-label">UP NEXT</span>
          <h2 className="card-title">More builds are on the way</h2>
          <p className="card-description">The archive grows as each weekly product is finished and published. Ideas in the pipeline include a document Q&amp;A assistant and a tool-using AI agent.</p>
        </section>

        <h2 className="section-heading build-planned-heading">Project ideas</h2>
        <div className="project-grid reveal-stagger">
          {PROJECTS.map((project) => (
            <div key={project.id} className="project-card card reveal">
              <span className="project-status">In the project pipeline</span>
              <span className="card-tag">{project.identifier}</span>
              <h3 className="card-title">{project.title}</h3>
              <p className="card-description">{project.description}</p>
              <div className="project-tech">
                {project.technologies.map((tech) => (
                  <span key={tech} className="badge">{tech}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
