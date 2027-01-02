import { useState } from 'react';
import { ArrowRight, LayoutTemplate } from 'lucide-react';

const FORMAT_FILTERS = ['All', 'IEEE', 'APA', 'ACM', 'Springer'];

export function TemplatesView({ templates, onUseTemplate }) {
  const [formatFilter, setFormatFilter] = useState('All');

  const visibleTemplates =
    formatFilter === 'All'
      ? templates
      : templates.filter((tpl) => tpl.format === formatFilter);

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
        <div className="filter-row" role="group" aria-label="Filter templates by format">
          {FORMAT_FILTERS.map((fmt) => (
            <button
              key={fmt}
              type="button"
              className={`chip-filter ${formatFilter === fmt ? 'active' : ''}`}
              onClick={() => setFormatFilter(fmt)}
            >
              {fmt}
            </button>
          ))}
        </div>
      </div>

      {visibleTemplates.length === 0 ? (
        <div className="empty-state">
          <LayoutTemplate size={32} />
          <h3>No templates match {formatFilter}</h3>
          <p>Select another publication format or seed the database.</p>
          {formatFilter !== 'All' && (
            <button type="button" className="btn btn-sm" onClick={() => setFormatFilter('All')}>
              Show All Templates
            </button>
          )}
        </div>
      ) : (
        <div className="cards-grid">
          {visibleTemplates.map((tpl) => (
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
