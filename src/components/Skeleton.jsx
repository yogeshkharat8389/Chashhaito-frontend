export default function ListSkeleton({ rows = 3 }) {
  return Array.from({ length: rows }, (_, i) => (
    <div className="card mb-3" key={i} aria-hidden="true"><div className="card-body placeholder-glow">
      <div className="row align-items-center g-3">
        <div className="col-12 col-md-auto"><span className="placeholder rounded-3" style={{ width: 130, height: 62, display: "block" }} /></div>
        <div className="col-12 col-md d-flex align-items-center gap-3"><span className="placeholder rounded-circle" style={{ width: 48, height: 48 }} /><span className="placeholder col-6" /></div>
        <div className="col-6 col-md-2"><span className="placeholder col-10" /></div>
        <div className="col-6 col-md-2"><span className="placeholder col-10" /></div>
        <div className="col-12 col-md-auto"><span className="placeholder btn btn-primary disabled col-12" style={{ minWidth: 100 }} /></div>
      </div>
    </div></div>
  ));
}
