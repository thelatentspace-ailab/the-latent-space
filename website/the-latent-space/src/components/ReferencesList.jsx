export default function ReferencesList({ references }) {
  return (
    <section className="references-section" aria-labelledby="references-heading">
      <h2 id="references-heading" className="references-title">
        References and Further Reading
      </h2>
      <ul className="references-list">
        {references.map((ref, i) => (
          <li key={i} data-num={i + 1}>
            {ref.text}
            {ref.url && (
              <a
                href={ref.url}
                target="_blank"
                rel="noopener noreferrer"
                ref={ref.url.startsWith("http") ? undefined : null}
              >
                {ref.linkText || "Read more"}
              </a>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
