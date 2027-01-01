import { Plus, Search, Trash2 } from 'lucide-react';
import { formatRelativeDate } from '../utils/formatters.js';

const STATUS_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'draft', label: 'Draft' },
  { key: 'generated', label: 'Generated' },
  { key: 'in-review', label: 'Review' },
  { key: 'ready', label: 'Ready' },
];

export function PaperSidebar({
  papers,
  activePaperId,
  searchQuery,
  statusFilter,
  onSearchChange,
  onStatusFilterChange,
  onSelectPaper,
  onNewPaper,
  onDeletePaper,
}) {
  return (
    <aside className="sidebar" aria-label="Research papers list">
      <div className="sidebar-header">
        <span className="sidebar-title">My Papers ({papers.length})</span>
        <button type="button" className="btn btn-primary btn-sm" onClick={onNewPaper}>
          <Plus size={14} />
          New
        </button>
      </div>

      <div className="search-box">
        <Search size={14} />
        <input
          type="text"
          className="search-input"
          placeholder="Search titles, keywords..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      <div className="filter-row">
        {STATUS_FILTERS.map((filter) => (
          <button
            key={filter.key}
            type="button"
            className={`chip-filter ${statusFilter === filter.key ? 'active' : ''}`}
            onClick={() => onStatusFilterChange(filter.key)}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <div className="paper-list">
        {papers.length === 0 ? (
          <div style={{ padding: '20px 8px', textAlign: 'center', color: 'var(--ink-muted)', fontSize: 12.5 }}>
            <p style={{ margin: '0 0 8px' }}>No papers match your filter.</p>
            {(searchQuery || statusFilter !== 'all') && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  onSearchChange('');
                  onStatusFilterChange('all');
                }}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          papers.map((paper) => (
            <div
              key={paper.id}
              className={`paper-item ${paper.id === activePaperId ? 'active' : ''}`}
              role="button"
              tabIndex={0}
              onClick={() => onSelectPaper(paper.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectPaper(paper.id);
                }
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
                <span className="paper-item-title">{paper.title}</span>
                <button
                  type="button"
                  className="btn-danger-ghost btn-icon"
                  title="Delete paper"
                  aria-label={`Delete ${paper.title}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeletePaper(paper.id, paper.title);
                  }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
              <div className="paper-item-meta">
                <span>
                  {paper.format} · {paper.totalWordCount || 0} w
                </span>
                <span className={`badge badge-status-${paper.status}`} style={{ padding: '1px 7px', fontSize: 10.5 }}>
                  {paper.status}
                </span>
              </div>
              <div className="paper-item-meta">
                <span>{paper.domain}</span>
                <span>{formatRelativeDate(paper.updatedAt)}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}
