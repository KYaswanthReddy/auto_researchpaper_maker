import { useState } from 'react';
import { BookMarked, Copy, Plus, Sparkles, Trash2 } from 'lucide-react';
import { buildBibtexBlock, formatReference } from '../utils/formatters.js';

const EMPTY_REF = {
  title: '',
  authors: '',
  venue: '',
  year: new Date().getFullYear(),
  doi: '',
  url: '',
};

export function ReferencesPanel({
  paper,
  suggesting,
  onChange,
  onSave,
  onSuggest,
  onNotify,
}) {
  const [form, setForm] = useState(EMPTY_REF);
  const [viewBibtex, setViewBibtex] = useState(false);

  const references = paper.references || [];
  const style = paper.metadata?.citationStyle || paper.format || 'IEEE';

  const handleStyleChange = (nextStyle) => {
    onChange({
      ...paper,
      metadata: {
        ...(paper.metadata || {}),
        citationStyle: nextStyle,
      },
    });
  };

  const handleAddReference = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const keyWord =
      form.title
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .find((w) => w.length > 3) || 'ref';
    const nextRef = {
      id: `ref-${Date.now().toString(36)}`,
      key: `${keyWord}${form.year || new Date().getFullYear()}`,
      title: form.title.trim(),
      authors: form.authors.trim(),
      venue: form.venue.trim(),
      year: Number(form.year) || new Date().getFullYear(),
      doi: form.doi.trim(),
      url: form.url.trim(),
      suggested: false,
    };
    const nextPaper = {
      ...paper,
      references: [...references, nextRef],
    };
    onChange(nextPaper);
    setForm(EMPTY_REF);
  };

  const handleRemoveRef = (id) => {
    onChange({
      ...paper,
      references: references.filter((r) => r.id !== id),
    });
  };

  const handleCopyBibtex = async () => {
    try {
      await navigator.clipboard.writeText(buildBibtexBlock(references));
      onNotify?.('BibTeX copied to clipboard', 'success');
    } catch {
      onNotify?.('Unable to access clipboard', 'error');
    }
  };

  return (
    <div className="panel-card">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">References &amp; Bibliography</h2>
          <p className="panel-desc">
            Add verified citations, switch formatting style, or auto-suggest placeholder references
            for later DOI verification.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            className="status-select"
            value={style}
            onChange={(e) => handleStyleChange(e.target.value)}
            aria-label="Citation style"
          >
            <option value="IEEE">IEEE Style</option>
            <option value="APA">APA Style</option>
            <option value="ACM">ACM Style</option>
          </select>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setViewBibtex((v) => !v)}
          >
            <BookMarked size={13} />
            {viewBibtex ? 'List View' : 'BibTeX View'}
          </button>
          {paper.id && (
            <button
              type="button"
              className="btn btn-accent btn-sm"
              disabled={suggesting}
              onClick={() => onSuggest(3)}
            >
              <Sparkles size={13} />
              {suggesting ? 'Suggesting...' : 'Suggest Citations'}
            </button>
          )}
        </div>
      </div>

      <form onSubmit={handleAddReference} className="form-grid" style={{ marginBottom: 20 }}>
        <div className="field field-full">
          <label htmlFor="ref-title">Paper / Source Title *</label>
          <input
            id="ref-title"
            type="text"
            placeholder="e.g., Attention Is All You Need"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="ref-authors">Authors</label>
          <input
            id="ref-authors"
            type="text"
            placeholder="A. Vaswani, N. Shazeer, ..."
            value={form.authors}
            onChange={(e) => setForm({ ...form, authors: e.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="ref-venue">Journal / Conference</label>
          <input
            id="ref-venue"
            type="text"
            placeholder="NeurIPS / IEEE TPAMI"
            value={form.venue}
            onChange={(e) => setForm({ ...form, venue: e.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="ref-year">Year</label>
          <input
            id="ref-year"
            type="number"
            min="1900"
            max="2100"
            value={form.year}
            onChange={(e) => setForm({ ...form, year: e.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="ref-doi">DOI (optional)</label>
          <input
            id="ref-doi"
            type="text"
            placeholder="10.xxxx/xxxxx"
            value={form.doi}
            onChange={(e) => setForm({ ...form, doi: e.target.value })}
          />
        </div>
        <div className="field field-full" style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
          {paper.id && (
            <button type="button" className="btn btn-sm" onClick={onSave}>
              Save Bibliography
            </button>
          )}
          <button type="submit" className="btn btn-primary btn-sm" disabled={!form.title.trim()}>
            <Plus size={14} />
            Add Reference
          </button>
        </div>
      </form>

      {viewBibtex ? (
        <div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
            <button type="button" className="btn btn-sm" onClick={handleCopyBibtex}>
              <Copy size={13} />
              Copy BibTeX
            </button>
          </div>
          <pre className="bibtex-box">{buildBibtexBlock(references)}</pre>
        </div>
      ) : references.length === 0 ? (
        <div className="empty-state" style={{ padding: 28 }}>
          <p style={{ margin: 0 }}>
            No references attached yet. Add a source above or click <strong>Suggest Citations</strong>.
          </p>
        </div>
      ) : (
        <div className="ref-list">
          {references.map((ref, idx) => (
            <div key={ref.id} className={`ref-card ${ref.suggested ? 'suggested' : ''}`}>
              <div>
                <div className="ref-formatted">{formatReference(ref, style, idx)}</div>
                <div className="ref-key">
                  @{ref.key}
                  {ref.suggested ? ' · Auto-suggested placeholder — verify DOI before submission' : ''}
                </div>
              </div>
              <button
                type="button"
                className="btn-danger-ghost btn-icon"
                title="Remove reference"
                onClick={() => handleRemoveRef(ref.id)}
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
