import { Link } from "react-router-dom";
import SectionReveal from "../components/SectionReveal";
import { PRODUCTS } from "../data/products";
import "../styles/products.css";

export default function Products() {
  return (
    <div className="page products-page">
      {PRODUCTS.filter((product) => product.standalone).map((product) => <link key={product.id} rel="prefetch" href={product.route} as="document" />)}
      <div className="container">
        <SectionReveal className="reveal-stagger products-page-heading">
          <span className="section-label">THE LATENT SPACE · PRODUCT LAB</span>
          <h1 className="section-heading">Useful AI, built in public.</h1>
          <p className="section-description">Small, practical tools that turn AI research into something you can try, inspect, and learn from.</p>
        </SectionReveal>
        <div className="products-grid reveal-stagger">
          {PRODUCTS.map((product) => (
            <article className={`product-card card reveal${product.standalone ? " product-card--open" : ""}`} key={product.id}>
              <div className="product-card-art" aria-hidden="true">
                <span className="product-card-art-index">{product.number.replace("PRODUCT ", "")}</span>
                <span className="product-card-art-shield">{product.icon ? product.icon : product.id === "project-lens" ? "◉" : product.id === "tabsift" ? "↗" : product.id === "harnesslab" ? "⌘" : product.id === "tracemind" ? "◈" : product.id === "sunpointer" ? "☼" : "⌖"}</span>
                <span className="product-card-art-label">{product.artLabel ? product.artLabel : product.id === "project-lens" ? "PHOTO → PROGRESS → NEXT STEP" : product.id === "tabsift" ? "VOICE → TASK → GOOGLE TASKS" : product.id === "harnesslab" ? "CONFIGURE → REPLAY → COMPARE" : product.id === "tracemind" ? "TRACE → GRAPH → FINDING" : product.id === "sunpointer" ? "SUN → MOON → LIVE SKY" : "UNTRUSTED INPUT → REVIEW"}</span>
              </div>
              <div className="product-card-body">
                <div className="product-badges"><span className="product-live-dot" /> {product.status}<span>·</span>{product.category}</div>
                <h2>{product.title}</h2>
                <p>{product.description}</p>
                <div className="product-inline-meta"><span>{product.model}</span><span>{product.privacy}</span></div>
                {product.standalone ? <a className="btn btn--primary" href={product.route}>Open {product.title} <span aria-hidden="true">→</span></a> : <Link className="btn btn--primary" to={product.route}>{product.id === "project-lens" ? "Open ProjectLens" : product.id === "tabsift" ? "Explore TabSift" : product.id === "harnesslab" ? "Explore HarnessLab" : product.id === "tracemind" ? "Explore TraceMind" : "Try the scanner"} <span aria-hidden="true">→</span></Link>}
              </div>
            </article>
          ))}
        </div>
        <div className="products-note card">
          <span className="card-tag">BUILT IN THE OPEN</span>
          <p>Each product includes its model, limitations, and a way to reproduce the demo. New tools will appear here as they are ready to use.</p>
        </div>
      </div>
    </div>
  );
}
