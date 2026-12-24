import { useEffect } from 'react';
import { Check, ExternalLink, Github, Globe, X } from 'lucide-react';

export default function ProjectModal({ project, onClose }) {
  useEffect(() => {
    if (!project) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-project-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-dialog">
        <div className="modal-head">
          <div>
            <span className="project-status-pill">{project.status}</span>
            <h2 id="modal-project-title" className="project-title" style={{ marginTop: 12 }}>
              {project.title}
            </h2>
            <p className="project-subtitle" style={{ marginBottom: 0 }}>
              {project.shortSubtitle}
            </p>
          </div>
          <button
            type="button"
            className="icon-circle-btn"
            aria-label="Close project details"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-gallery">
          <img src={project.image} alt={`${project.title} primary view`} />
          {project.secondaryImage && (
            <img src={project.secondaryImage} alt={`${project.title} secondary view`} />
          )}
        </div>

        <p style={{ margin: '0 0 12px', fontSize: '0.98rem' }}>{project.summary}</p>
        {project.extendedNote && (
          <p style={{ margin: '0 0 18px', fontSize: '0.92rem', color: 'var(--ink-dark-muted)' }}>
            {project.extendedNote}
          </p>
        )}

        <div className="project-metrics-strip">
          {project.metrics.map((m) => (
            <div key={m.label} className="metric-cell">
              <small>{m.label}</small>
              <strong>{m.value}</strong>
            </div>
          ))}
        </div>

        <h3 style={{ margin: '18px 0 8px', fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>
          Key Features
        </h3>
        <ul className="modal-features-grid">
          {project.features.map((feat) => (
            <li key={feat}>
              <Check size={16} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 3 }} />
              <span>{feat}</span>
            </li>
          ))}
        </ul>

        <h3 style={{ margin: '18px 0 8px', fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>
          Technologies
        </h3>
        <div className="project-tech-row">
          {project.technologies.map((tech) => (
            <span key={tech} className="tech-chip" style={{ background: 'var(--paper-elevated)' }}>
              {tech}
            </span>
          ))}
        </div>

        {project.plannedDomain && (
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--ink-dark-muted)', marginBottom: 16 }}>
            Deployment config in repository: {project.plannedDomain}
          </p>
        )}

        <div className="project-actions">
          {project.liveUrl && (
            <a href={project.liveUrl} target="_blank" rel="noreferrer" className="btn-primary">
              <Globe size={15} />
              Open Live Demo
            </a>
          )}
          {project.portalUrl && (
            <a href={project.portalUrl} target="_blank" rel="noreferrer" className="btn-secondary">
              <ExternalLink size={15} />
              Open RBAC Portal
            </a>
          )}
          <a href={project.githubUrl} target="_blank" rel="noreferrer" className="btn-secondary">
            <Github size={15} />
            View on GitHub
          </a>
        </div>
      </div>
    </div>
  );
}
