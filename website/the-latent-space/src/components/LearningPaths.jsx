import SectionReveal from "./SectionReveal";
import { LEARNING_PATHS } from "../data/learningPaths";
import "./../styles/cards.css";
import "./../styles/learning-paths.css";

export default function LearningPaths() {
  return (
    <section className="section learning-paths" id="learning-paths" aria-label="Learning paths by experience level">
      <div className="container">
        <SectionReveal className="section-header reveal-stagger">
          <span className="section-label">LEARN AT YOUR LEVEL</span>
          <h2 className="section-heading">A path from first principles to real systems</h2>
          <p className="section-description">Choose a starting point. Follow concepts into hands-on experiments and practical builds.</p>
        </SectionReveal>
        <div className="learning-path-grid reveal-stagger">
          {LEARNING_PATHS.map((path) => (
            <article key={path.title} className="learning-path-card card reveal">
              <span className="card-tag">{path.level}</span>
              <h3 className="card-title">{path.title}</h3>
              <p className="card-description">{path.description}</p>
              <ul className="learning-path-topics">
                {path.topics.map((topic) => <li key={topic}>{topic}</li>)}
              </ul>
              <a href={path.route} className="card-arrow">{path.action}<span aria-hidden="true"> →</span></a>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
