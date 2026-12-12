import Hero from "./Hero";
import FeaturedExperiment from "./FeaturedExperiment";
import ExploreDomains from "./ExploreDomains";
import Playground from "./Playground";
import LatestDiscoveries from "./LatestDiscoveries";
import Projects from "./Projects";
import AboutSection from "./About";
import { ARTICLES } from "../data/articles";
import LearningPaths from "./LearningPaths";
import ProductSpotlight from "./ProductSpotlight";

const FEATURED_PUBLICATION = ARTICLES.find((a) => a.featured);

export default function Home() {
  return (
      <>
        <Hero />
        <section className="section featured-publication" id="publications" aria-label="Featured publication">
          <div className="container">
            <div className="featured-publication-card card reveal">
              <div className="featured-publication-copy">
                <span className="section-label">FEATURED GUIDE · {FEATURED_PUBLICATION.category}</span>
                <h2 className="featured-publication-title">{FEATURED_PUBLICATION.title}</h2>
                <p className="featured-publication-description">{FEATURED_PUBLICATION.subtitle}</p>
                <div className="featured-publication-meta-bottom" aria-label="Article details">
                  <span>{FEATURED_PUBLICATION.difficulty}</span>
                  <span>{FEATURED_PUBLICATION.readTime} read</span>
                </div>
                <a href={FEATURED_PUBLICATION.route} className="btn btn--primary">
                  Read the guide
                  <span aria-hidden="true">→</span>
                </a>
              </div>
              <figure className="publication-visual">
                <svg viewBox="0 0 520 300" role="img" aria-labelledby="publication-visual-title publication-visual-desc">
                  <title id="publication-visual-title">An iterative machine learning lifecycle</title>
                  <desc id="publication-visual-desc">
                    A simplified workflow from problem definition through data preparation, training, evaluation, deployment, and monitoring. Monitoring can prompt a return to earlier work.
                  </desc>
                  <defs>
                    <linearGradient id="publication-line" x1="0" x2="1">
                      <stop offset="0%" stopColor="#55D6E8" />
                      <stop offset="100%" stopColor="#5685FF" />
                    </linearGradient>
                    <marker id="publication-arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
                      <path d="M0 0 8 4 0 8Z" fill="#55D6E8" />
                    </marker>
                  </defs>
                  <path d="M175 100H188M333 100H345M417 130V170M345 200H333M188 200H175" fill="none" stroke="url(#publication-line)" strokeWidth="2" markerEnd="url(#publication-arrow)" />
                  <path d="M30 200C10 200 10 100 30 100" fill="none" stroke="#55D6E8" strokeWidth="1.5" strokeDasharray="5 6" markerEnd="url(#publication-arrow)" />
                  <g className="publication-node">
                    <rect x="30" y="70" width="145" height="60" rx="14" />
                    <text x="102" y="105">DEFINE</text>
                  </g>
                  <g className="publication-node">
                    <rect x="188" y="70" width="145" height="60" rx="14" />
                    <text x="260" y="105">COLLECT DATA</text>
                  </g>
                  <g className="publication-node">
                    <rect x="345" y="70" width="145" height="60" rx="14" />
                    <text x="417" y="105">PREPARE</text>
                  </g>
                  <g className="publication-node">
                    <rect x="345" y="170" width="145" height="60" rx="14" />
                    <text x="417" y="205">TRAIN &amp; EVALUATE</text>
                  </g>
                  <g className="publication-node">
                    <rect x="188" y="170" width="145" height="60" rx="14" />
                    <text x="260" y="205">DEPLOY</text>
                  </g>
                  <g className="publication-node publication-node--monitor">
                    <rect x="30" y="170" width="145" height="60" rx="14" />
                    <text x="102" y="205">MONITOR</text>
                  </g>
                </svg>
                <figcaption>Simplified view of the ten-stage guide. Monitoring can send the team back to earlier work.</figcaption>
              </figure>
            </div>
          </div>
        </section>
        <FeaturedExperiment />
        <ExploreDomains />
        <LearningPaths />
        <ProductSpotlight />
        <Playground />
        <LatestDiscoveries />
        <Projects />
        <AboutSection />
      </>
  );
}
