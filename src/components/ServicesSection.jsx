import { useState } from 'react';
import { Award, Minus, Plus } from 'lucide-react';
import { CAPABILITIES, CERTIFICATIONS, SKILLS_MATRIX } from '../data/portfolioData';

export default function ServicesSection() {
  const [openId, setOpenId] = useState(CAPABILITIES[0].id);

  return (
    <section id="services" className="services-section" data-nav-theme="light">
      <div className="container">
        <div className="section-head-row">
          <div>
            <h2 className="editorial-h2">CAPABILITIES &amp; STACK</h2>
          </div>
          <p className="section-lead">
            Practical engineering across web interfaces, database internals, applied AI workflows, and technical communication.
          </p>
        </div>

        <div className="services-stack">
          {CAPABILITIES.map((cap) => {
            const isOpen = openId === cap.id;
            return (
              <div key={cap.id} className={`service-pill-card ${isOpen ? 'is-open' : ''}`}>
                <button
                  type="button"
                  className="service-pill-trigger"
                  aria-expanded={isOpen}
                  onClick={() => setOpenId(isOpen ? null : cap.id)}
                >
                  <span className="service-pill-title">{cap.title}</span>
                  <span
                    className="icon-circle-btn"
                    style={{
                      borderColor: 'rgba(244,244,240,0.2)',
                      background: 'transparent',
                      color: 'var(--ink-light)',
                      flexShrink: 0,
                    }}
                    aria-hidden="true"
                  >
                    {isOpen ? <Minus size={18} /> : <Plus size={18} />}
                  </span>
                </button>

                <div className="service-pill-collapse">
                  <div className="service-pill-collapse-inner">
                    <div className="service-pill-body">
                      <p>{cap.summary}</p>
                      <div className="service-deliverables">
                        {cap.deliverables.map((d) => (
                          <span key={d} className="service-deliv-tag">
                            {d}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="certs-and-skills">
          <div className="credential-panel">
            <h3>Microsoft Certifications (June 2026)</h3>
            <ul className="cert-list">
              {CERTIFICATIONS.map((cert) => (
                <li key={cert}>
                  <Award size={18} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 2 }} />
                  <span>{cert}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="credential-panel">
            <h3>Technical Matrix</h3>
            <div className="skills-groups">
              {SKILLS_MATRIX.map((group) => (
                <div key={group.group}>
                  <div className="skill-group-title">{group.group}</div>
                  <div className="project-tech-row" style={{ marginBottom: 0 }}>
                    {group.items.map((item) => (
                      <span
                        key={item}
                        className="tech-chip"
                        style={{ background: 'var(--paper-elevated)' }}
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
