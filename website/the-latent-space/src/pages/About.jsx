import SectionReveal from "../components/SectionReveal";
import "./../styles/cards.css";

export default function AboutPage() {
  return (
    <div className="page">
      <div className="container">
        <SectionReveal className="reveal-stagger">
          <h1 className="section-heading">About The Latent Space</h1>
          <p className="section-description">
            An independent AI learning and experimentation space created by a
            software engineer passionate about Artificial Intelligence,
            Generative AI, Large Language Models, AI Agents and AI Security.
          </p>
        </SectionReveal>

        <div className="card reveal page-card">
          <p>
            I’m a software engineer exploring the intersection of Artificial
            Intelligence, Generative AI and AI Security.
          </p>
          <p>
            The Latent Space is my personal initiative to document discoveries,
            simplify complex concepts and build practical experiments that make
            AI more accessible.
          </p>
          <p>
            I believe the best way to understand technology is to experiment
            with it, question its behaviour and understand what happens beneath
            the surface.
          </p>
        </div>
      </div>
    </div>
  );
}
