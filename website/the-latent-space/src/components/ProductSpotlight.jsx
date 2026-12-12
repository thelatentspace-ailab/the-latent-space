import { Link } from "react-router-dom";
import SectionReveal from "./SectionReveal";
import { PRODUCTS } from "../data/products";
import "./../styles/products.css";

export default function ProductSpotlight() {
  const product = PRODUCTS[0];
  return (
    <section className="section product-spotlight" aria-label="Featured product">
      <div className="container">
        <SectionReveal className="section-header reveal-stagger">
          <span className="section-label">BUILT IN THE TLS PRODUCT LAB</span>
          <h2 className="section-heading">Research you can put to work</h2>
          <p className="section-description">Small, useful AI products built in public, with their methods and trade-offs explained.</p>
        </SectionReveal>
        <SectionReveal className="product-spotlight-card card reveal">
          <div className="product-spotlight-index" aria-hidden="true">001</div>
          <div className="product-spotlight-copy">
            <div className="product-badges"><span className="product-live-dot" /> {product.status}<span>·</span>{product.category}</div>
            <h3>{product.title}</h3>
            <p>{product.description}</p>
            <div className="product-inline-meta"><span>{product.model}</span><span>{product.privacy}</span></div>
            <Link className="btn btn--primary" to={product.route}>Open the product <span aria-hidden="true">→</span></Link>
          </div>
          <div className="product-spotlight-visual" aria-hidden="true">
            <div className="product-visual-file"><span className="product-visual-file-icon">PDF</span><div><i /><i /><i /></div></div>
            <div className="product-visual-scan">SCANNING FOR INSTRUCTIONS<span>···</span></div>
            <div className="product-visual-result"><span>!</span><div><strong>Passage flagged</strong><small>Page 04 · review recommended</small></div></div>
          </div>
        </SectionReveal>
        <div className="product-all-link"><Link to="/products">Explore all products <span aria-hidden="true">↗</span></Link></div>
      </div>
    </section>
  );
}
