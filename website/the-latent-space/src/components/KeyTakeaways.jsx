export default function KeyTakeaways({ takeaways }) {
  return (
    <section className="key-takeaways" aria-labelledby="key-takeaways-heading">
      <h2 id="key-takeaways-heading" className="key-takeaways-title">
        Key Takeaways
      </h2>
      <ul className="key-takeaways-list">
        {takeaways.map((takeaway, i) => (
          <li key={i}>
            {takeaway.label ? (
              <>
                <strong>{takeaway.label}</strong> {takeaway.text}
              </>
            ) : (
              takeaway.text
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
