export default function PageHero({ icon, tag, title, sub }) {
  return (
    <section className="page-hero text-center">
      <div className="container">
        <span className="badge bg-primary-subtle text-primary-emphasis mb-3"><i className={"bi bi-" + icon} /> {tag}</span>
        <h1 className="fw-bold display-6">{title}</h1>
        <p className="text-muted mb-0">{sub}</p>
      </div>
    </section>
  );
}
