import { useEffect, useState, useRef } from "react";
import "./../styles/animations.css";

export default function SectionReveal({ children, delay = 0, className = "" }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Show immediately if already in viewport (above-the-fold content)
    const rect = el.getBoundingClientRect();
    const alreadyInView =
      rect.top < window.innerHeight - 80 && rect.bottom > 0;
    if (alreadyInView) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(el);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -100px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Respect reduced motion: show immediately, no animation
  let motionOk = true;
  if (typeof matchMedia !== "undefined") {
    motionOk = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  if (!motionOk) {
    return <div className={className}>{children}</div>;
  }

  const delayStyle = delay > 0 ? `, transition-delay: ${delay}ms` : "";
  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "none" : "translateY(30px)",
        transition: `opacity 0.7s ease, transform 0.7s ease${delayStyle}`,
      }}
    >
      {children}
    </div>
  );
}

export function StaggeredReveal({ children, className = "", stagger = 120 }) {
  const items = React.Children.toArray(children);

  let motionOk = true;
  if (typeof window !== "undefined") {
    motionOk = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  return (
    <div className={className}>
      {items.map((child, i) => {
        const style = {
          opacity: motionOk ? 0 : 1,
          transform: motionOk ? "translateY(20px)" : "translateY(0)",
          transition: `opacity 0.5s ease, transform 0.5s ease`,
          transitionDelay: motionOk ? `${i * stagger}ms` : "0ms",
        };
        return <div key={i} className="reveal-item" style={style}>
          {child}
        </div>;
      })}
    </div>
  );
}
