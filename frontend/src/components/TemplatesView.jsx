import { ArrowRight, LayoutTemplate } from 'lucide-react';

export function TemplatesView({ templates, onUseTemplate }) {
  return (
    <main className="page-container">
      <div className="page-hero">
        <div>
          <h1>Academic Templates</h1>
          <p>
            Choose a venue-aligned blueprint stored in the database templates collection to pre-configure
            section structure, column layout, tone, and citation formatting.
          </p>
        </div>
      </div>

      {templates.length === 0 ? (
        <div className="empty-state">
          <LayoutTemplate size={32} />
          <h3>No templates loaded</h3>
          <p>Seed the database or verify the backend API connection.</p>
        </div>
      ) : (
        <div className="cards-grid">
          {templates.map((tpl) => (
            <article key={tpl.key} className="card-tile">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span className="badge badge-navy">{tpl.format}</span>
                <span className="badge badge-neutral">
                  {tpl.layout === 'two-column' ? '2-Column' : '1-Column'} · {tpl.recommendedLength}
                </span>
              </div>
              <h3>{tpl.name}</h3>
              <p>{tpl.description}</p>
              <div className="section-pill-list">
                {(tpl.defaultSections || []).map((section) => (
                  <span key={section} className="section-pill">
                    {section}
                  </span>
                ))}
              </div>
              <div className="card-tile-footer">
                <span style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{tpl.category}</span>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => onUseTemplate(tpl)}
                >
                  Use Template
                  <ArrowRight size={13} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
