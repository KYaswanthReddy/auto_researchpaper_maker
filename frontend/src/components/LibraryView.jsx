import { useState } from 'react';
import { ArrowRight, FileText, Plus, Trash2 } from 'lucide-react';
import { estimateReadingMinutes, formatRelativeDate } from '../utils/formatters.js';
import { PlagiarismCard } from './PlagiarismCard.jsx';

const FORMAT_OPTIONS = ['All', 'IEEE', 'APA', 'ACM', 'Springer'];

export function LibraryView({
  papers,
  latestReport,
  onOpenPaper,
  onNewPaper,
  onDeletePaper,
  onOpenPlagiarismChecker,
}) {
  const [formatFilter, setFormatFilter] = useState('All');

  const visiblePapers =
    formatFilter === 'All' ? papers : papers.filter((p) => p.format === formatFilter);
  const totalWords = papers.reduce((sum, p) => sum + (p.totalWordCount || 0), 0);
  const readyCount = papers.filter((p) => p.status === 'ready').length;
  const refCount = papers.reduce((sum, p) => sum + (p.references?.length || 0), 0);

  return (
    <main className="page-container">
      <div className="page-hero">
        <div>
          <h1>Manuscript Library</h1>
          <p>
            Manage generated drafts, track publication formats, and jump back into any research paper
            stored in your backend workspace.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <select
            className="status-select"
            value={formatFilter}
            onChange={(e) => setFormatFilter(e.target.value)}
            aria-label="Filter manuscripts by format"
          >
            {FORMAT_OPTIONS.map((fmt) => (
              <option key={fmt} value={fmt}>
                {fmt === 'All' ? 'All Formats' : fmt}
              </option>
            ))}
          </select>
          <button type="button" className="btn btn-primary" onClick={onNewPaper}>
            <Plus size={15} />
            New Research Paper
          </button>
        </div>
      </div>

      <section className="stats-strip" aria-label="Library metrics">
        <div className="stat-card">
          <div className="stat-label">Total Manuscripts</div>
          <div className="stat-value">{papers.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Words Drafted</div>
          <div className="stat-value">{totalWords.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Structured References</div>
          <div className="stat-value">{refCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Submission Ready</div>
          <div className="stat-value">{readyCount}</div>
        </div>
      </section>

      <PlagiarismCard
        variant="feature"
        report={latestReport}
        onOpenReport={onOpenPlagiarismChecker}
      />

      {visiblePapers.length === 0 ? (
        <div className="empty-state">
          <FileText size={32} />
          <h3>{formatFilter === 'All' ? 'No manuscripts yet' : `No ${formatFilter} manuscripts`}</h3>
          <p>
            {formatFilter === 'All'
              ? 'Start by drafting a paper from scratch or picking an academic template.'
              : 'Try switching back to All Formats or create a new paper.'}
          </p>
          {formatFilter !== 'All' ? (
            <button type="button" className="btn btn-sm" onClick={() => setFormatFilter('All')}>
              Show All Formats
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={onNewPaper}>
              Create First Paper
            </button>
          )}
        </div>
      ) : (
        <div className="cards-grid">
          {visiblePapers.map((paper) => (
            <article key={paper.id} className="card-tile">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span className="badge badge-navy">{paper.format}</span>
                <span className={`badge badge-status-${paper.status}`}>{paper.status}</span>
              </div>
              <h3>{paper.title}</h3>
              <p>
                {(paper.abstract || 'No abstract drafted yet.').slice(0, 155)}
                {(paper.abstract || '').length > 155 ? '…' : ''}
              </p>
              <div className="section-pill-list">
                {(paper.keywords || []).slice(0, 4).map((kw) => (
                  <span key={kw} className="section-pill">
                    {kw}
                  </span>
                ))}
              </div>
              <div className="card-tile-footer">
                <span style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                  {paper.totalWordCount || 0} words · {estimateReadingMinutes(paper.totalWordCount)} min ·{' '}
                  {formatRelativeDate(paper.updatedAt)}
                </span>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    type="button"
                    className="btn-danger-ghost btn-icon"
                    title="Delete paper"
                    onClick={() => onDeletePaper(paper.id, paper.title)}
                  >
                    <Trash2 size={14} />
                  </button>
                  <button type="button" className="btn btn-sm" onClick={() => onOpenPaper(paper.id)}>
                    Open
                    <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
