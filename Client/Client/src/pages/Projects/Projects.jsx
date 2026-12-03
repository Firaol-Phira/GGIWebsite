import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../../services/api";
import "./Projects.css";

const LOOK = "open"; // "open" = no box, "box" = animated box

const STATUS = {
  planned: { label: "Planned", cls: "pj-planned" },
  ongoing: { label: "Ongoing", cls: "pj-ongoing" },
  completed: { label: "Completed", cls: "pj-completed" },
};

function ProjectCard({ p, index }) {
  const [open, setOpen] = useState(false);

  const text = (p.description || "").trim();
  // Preview: the summary, or the start of the description if there is no summary
  const preview =
    (p.summary || "").trim() ||
    (text.length > 200 ? `${text.slice(0, 200).trim()}…` : text);
  const hasMore =
    !!text && (p.summary ? text !== p.summary.trim() : text.length > 200);

  return (
    <article
      className="project-card"
      style={{ animationDelay: `${Math.min(index, 9) * 70}ms` }}
    >
      {/* Left: image, always at the top */}
      <div className="project-img">
        {p.image_path ? (
          <img
            src={`/uploads/projects/${p.image_path}`}
            alt={p.title}
            loading="lazy"
          />
        ) : (
          <i className="bi bi-briefcase" />
        )}
        <span className={`project-status ${STATUS[p.status].cls}`}>
          {STATUS[p.status].label}
        </span>
      </div>

      {/* Right: summary first, full description on demand */}
      <div className="project-body">
        <h2>{p.title}</h2>

        {(p.summary || !open) && (
          <p className="project-summary">{preview || "Details coming soon."}</p>
        )}

        {hasMore && (
          <div className={`project-more-wrap ${open ? "show" : ""}`}>
            <div className="project-more-inner">
              <p className="project-desc">{text}</p>
            </div>
          </div>
        )}

        <div className="project-actions">
          {hasMore && (
            <button
              type="button"
              className="project-more"
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              {open ? "Show less" : "Read more"}
              <i
                className={`bi ${open ? "bi-chevron-up" : "bi-chevron-down"} ms-1`}
              />
            </button>
          )}
          <Link to="/contact" className="btn ggi-btn-navy rounded-pill px-4">
            Ask about this project
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function Projects() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/projects")
      .then(({ data }) => setItems(data.projects))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className={`projects-page look-${LOOK}`}>
      <div className="container py-5">
        <div className="text-center titleOfPro mb-5">
          <h1 className="projects-title mt-3">Our Projects</h1>
          <p className="text-muted mb-0">
            Micro Finance and initiatives we are building together.
          </p>
        </div>

        {loading && (
          <div className="text-center py-5">
            <div className="spinner-border" />
          </div>
        )}
        {error && <div className="alert alert-danger">{error}</div>}
        {!loading && !error && !items.length && (
          <div className="projects-empty text-center py-5">
            <i className="bi bi-briefcase fs-1 text-muted" />
            <h2 className="h5 mt-2">No projects yet</h2>
            <p className="text-muted mb-0">Check back soon.</p>
          </div>
        )}

        <div className="row g-4">
          {items.map((p, i) => (
            <div className="col-12" key={p.id}>
              <ProjectCard p={p} index={i} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
