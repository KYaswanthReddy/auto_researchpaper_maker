import { Columns, Download, FileCode, Printer, Square } from 'lucide-react';
import {
  estimateReadingMinutes,
  formatReference,
  parseContentBlocks,
} from '../utils/formatters.js';

export function PaperPreview({
  paper,
  onToggleLayout,
  onExport,
}) {
  const layout = paper.metadata?.layout || 'two-column';
  const style = paper.metadata?.citationStyle || paper.format || 'IEEE';
  const sections = [...(paper.sections || [])].sort((a, b) => a.order - b.order);

  return (
    <div className="preview-shell">
      <div className="preview-toolbar no-print">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className={`btn btn-sm ${layout === 'single-column' ? 'btn-primary' : ''}`}
            aria-pressed={layout === 'single-column'}
            aria-label="Single column layout"
            onClick={() => onToggleLayout('single-column')}
          >
            <Square size={12} />
            1-Col
          </button>
          <button
            type="button"
            className={`btn btn-sm ${layout === 'two-column' ? 'btn-primary' : ''}`}
            aria-pressed={layout === 'two-column'}
            aria-label="Two column layout"
            onClick={() => onToggleLayout('two-column')}
          >
            <Columns size={12} />
            2-Col
          </button>
          <span className="badge badge-neutral" aria-live="polite">
            {paper.totalWordCount || 0} words · {estimateReadingMinutes(paper.totalWordCount)} min read
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {paper.id && (
            <>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onExport('latex')}
                title="View or download LaTeX (.tex)"
              >
                <FileCode size={13} />
                LaTeX
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onExport('markdown')}
              >
                <Download size={13} />
                .md
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onExport('bibtex')}
              >
                .bib
              </button>
            </>
          )}
          <button type="button" className="btn btn-sm" onClick={() => window.print()}>
            <Printer size={13} />
            Print / PDF
          </button>
        </div>
      </div>

      <article className="paper-sheet" aria-label="Formatted research paper preview">
        <div className="paper-header-block">
          <div className="paper-format-kicker">
            {paper.format} Manuscript · {paper.domain}
          </div>
          <h1 className="paper-title">{paper.title || 'Untitled Research Paper'}</h1>
          {paper.subtitle && <p className="paper-subtitle">{paper.subtitle}</p>}
          {(paper.authors || []).length > 0 && (
            <div className="paper-authors">
              {paper.authors.map((author, idx) => (
                <div key={idx} className="paper-author">
                  <span className="paper-author-name">{author.name || 'Author Name'}</span>
                  {author.affiliation && (
                    <span className="paper-author-aff">{author.affiliation}</span>
                  )}
                  {author.email && (
                    <span className="paper-author-aff" style={{ fontStyle: 'normal' }}>
                      {author.email}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="paper-abstract-box">
          <div className="paper-abstract-label">Abstract</div>
          <p className="paper-paragraph" style={{ marginBottom: 0 }}>
            {paper.abstract || 'Draft an abstract or click Generate Research Paper to populate this section.'}
          </p>
          {(paper.keywords || []).length > 0 && (
            <div className="paper-keywords-line">
              <strong>Keywords:</strong> {paper.keywords.join(', ')}
            </div>
          )}
        </div>

        <div className={`paper-columns ${layout}`}>
          {sections.length === 0 ? (
            <p className="paper-paragraph" style={{ color: 'var(--ink-muted)', fontStyle: 'italic' }}>
              Generated paper sections will render here in real time.
            </p>
          ) : (
            sections.map((section, idx) => {
              const blocks = parseContentBlocks(section.content);
              return (
                <section key={section.id} className="paper-section">
                  <h2 className="paper-section-heading">
                    {idx + 1}. {section.heading}
                  </h2>
                  {blocks.length === 0 ? (
                    <p className="paper-paragraph" style={{ color: 'var(--ink-muted)' }}>
                      <em>Section content pending.</em>
                    </p>
                  ) : (
                    blocks.map((block, bIdx) =>
                      block.type === 'table' ? (
                        <div key={bIdx} className="paper-table-wrap">
                          <table className="paper-table">
                            <thead>
                              <tr>
                                {block.headers.map((header, hIdx) => (
                                  <th key={hIdx}>{header}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {block.rows.map((row, rIdx) => (
                                <tr key={rIdx}>
                                  {row.map((cell, cIdx) => (
                                    <td key={cIdx}>{cell}</td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <p key={bIdx} className="paper-paragraph" style={{ whiteSpace: 'pre-line' }}>
                          {block.text}
                        </p>
                      )
                    )
                  )}
                </section>
              );
            })
          )}

          {(paper.references || []).length > 0 && (
            <section className="paper-references">
              <h2 className="paper-section-heading">References</h2>
              {paper.references.map((ref, idx) => (
                <p key={ref.id} className="paper-ref-item">
                  {formatReference(ref, style, idx)}
                </p>
              ))}
            </section>
          )}
        </div>
      </article>
    </div>
  );
}
