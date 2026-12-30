import { useState } from 'react';
import { Plus, Save, Sparkles, Trash2, X } from 'lucide-react';

const DOMAIN_OPTIONS = [
  'Computer Science & AI',
  'Systems & Software Engineering',
  'Remote Sensing & Computer Vision',
  'Biomedical & Health Sciences',
  'Behavioral & Educational Sciences',
  'Interdisciplinary Research',
  'Economics & Public Policy',
  'Environmental Science',
  'Physics & Applied Mathematics',
];

export function PaperComposer({
  paper,
  templates,
  generating,
  onChange,
  onGenerate,
  onSave,
}) {
  const [keywordInput, setKeywordInput] = useState('');
  const [contribInput, setContribInput] = useState('');

  const meta = paper.metadata || {};

  const updateField = (field, value) => {
    onChange({ ...paper, [field]: value });
  };

  const updateMeta = (field, value) => {
    onChange({
      ...paper,
      metadata: {
        ...meta,
        [field]: value,
      },
    });
  };

  const handleAddKeyword = (e) => {
    if (e) e.preventDefault();
    const cleaned = keywordInput.trim();
    if (!cleaned) return;
    const next = [...new Set([...(paper.keywords || []), cleaned])];
    updateField('keywords', next);
    setKeywordInput('');
  };

  const handleRemoveKeyword = (kw) => {
    updateField(
      'keywords',
      (paper.keywords || []).filter((item) => item !== kw)
    );
  };

  const handleAddAuthor = () => {
    updateField('authors', [
      ...(paper.authors || []),
      { name: '', affiliation: '', email: '', orcid: '' },
    ]);
  };

  const handleAuthorChange = (idx, field, value) => {
    const next = (paper.authors || []).map((a, i) => (i === idx ? { ...a, [field]: value } : a));
    updateField('authors', next);
  };

  const handleRemoveAuthor = (idx) => {
    updateField(
      'authors',
      (paper.authors || []).filter((_, i) => i !== idx)
    );
  };

  const handleAddContribution = (e) => {
    if (e) e.preventDefault();
    const cleaned = contribInput.trim();
    if (!cleaned) return;
    updateMeta('contributions', [...(meta.contributions || []), cleaned]);
    setContribInput('');
  };

  const handleRemoveContribution = (idx) => {
    updateMeta(
      'contributions',
      (meta.contributions || []).filter((_, i) => i !== idx)
    );
  };

  const handleTemplateChange = (templateKey) => {
    const tpl = templates.find((t) => t.key === templateKey);
    if (!tpl) {
      updateMeta('templateKey', templateKey);
      return;
    }
    onChange({
      ...paper,
      format: tpl.format,
      metadata: {
        ...meta,
        templateKey: tpl.key,
        layout: tpl.layout,
        tone: tpl.tone,
        targetLength: tpl.recommendedLength,
        citationStyle: tpl.format,
      },
    });
  };

  return (
    <div className="panel-card">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Paper Brief &amp; Auto-Generator</h2>
          <p className="panel-desc">
            Describe your research topic, methodology, and venue rules. Locked sections in the editor
            are preserved when you regenerate.
          </p>
        </div>
        <span className="badge badge-navy">{paper.format}</span>
      </div>

      <div className="form-grid">
        <div className="field field-full">
          <label htmlFor="paper-title">Paper Title *</label>
          <input
            id="paper-title"
            type="text"
            placeholder="e.g., Adaptive Pruning for Real-Time Satellite Segmentation"
            value={paper.title}
            onChange={(e) => updateField('title', e.target.value)}
          />
        </div>

        <div className="field field-full">
          <label htmlFor="paper-subtitle">Subtitle (optional)</label>
          <input
            id="paper-subtitle"
            type="text"
            placeholder="e.g., A Structured Empirical Study on Edge Compute"
            value={paper.subtitle || ''}
            onChange={(e) => updateField('subtitle', e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="paper-domain">Research Domain</label>
          <select
            id="paper-domain"
            value={paper.domain || DOMAIN_OPTIONS[0]}
            onChange={(e) => updateField('domain', e.target.value)}
          >
            {(paper.domain && !DOMAIN_OPTIONS.includes(paper.domain)
              ? [paper.domain, ...DOMAIN_OPTIONS]
              : DOMAIN_OPTIONS
            ).map((domain) => (
              <option key={domain} value={domain}>
                {domain}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="paper-template">Template Blueprint</label>
          <select
            id="paper-template"
            value={meta.templateKey || 'ieee-conference'}
            onChange={(e) => handleTemplateChange(e.target.value)}
          >
            {templates.map((tpl) => (
              <option key={tpl.key} value={tpl.key}>
                {tpl.name} ({tpl.format})
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="paper-tone">Writing Tone</label>
          <select
            id="paper-tone"
            value={meta.tone || 'formal-academic'}
            onChange={(e) => updateMeta('tone', e.target.value)}
          >
            <option value="formal-academic">Formal Academic</option>
            <option value="concise-technical">Concise Technical</option>
            <option value="survey-review">Survey / Literature Review</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="paper-length">Target Depth</label>
          <select
            id="paper-length"
            value={meta.targetLength || 'standard'}
            onChange={(e) => updateMeta('targetLength', e.target.value)}
          >
            <option value="short">Short (4 pages)</option>
            <option value="standard">Standard (8 pages)</option>
            <option value="extended">Extended (12+ pages)</option>
          </select>
        </div>

        <div className="field field-full">
          <label htmlFor="paper-problem">Problem Statement</label>
          <textarea
            id="paper-problem"
            placeholder="What gap or limitation does this research address?"
            value={meta.problemStatement || ''}
            onChange={(e) => updateMeta('problemStatement', e.target.value)}
          />
        </div>

        <div className="field field-full">
          <label htmlFor="paper-method">Methodology &amp; Experimental Notes</label>
          <textarea
            id="paper-method"
            placeholder="Outline your model, protocol, framework, or analytical steps."
            value={meta.methodologyNotes || ''}
            onChange={(e) => updateMeta('methodologyNotes', e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="paper-dataset">Dataset / Study Corpus</label>
          <input
            id="paper-dataset"
            type="text"
            placeholder="e.g., 64 annotated project briefs"
            value={meta.dataset || ''}
            onChange={(e) => updateMeta('dataset', e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="paper-metrics">Evaluation Metrics (comma-separated)</label>
          <input
            id="paper-metrics"
            type="text"
            placeholder="e.g., F1 Score, Latency (ms), BLEU"
            value={(meta.metrics || []).join(', ')}
            onChange={(e) =>
              updateMeta(
                'metrics',
                e.target.value
                  .split(',')
                  .map((m) => m.trim())
                  .filter(Boolean)
              )
            }
          />
        </div>

        <div className="field field-full">
          <label htmlFor="keyword-input">Keywords</label>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              id="keyword-input"
              type="text"
              placeholder="Type keyword and press Add or Enter"
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddKeyword(e);
              }}
            />
            <button type="button" className="btn" onClick={handleAddKeyword}>
              Add
            </button>
          </div>
          <div className="keyword-chips">
            {(paper.keywords || []).map((kw) => (
              <span key={kw} className="keyword-chip">
                {kw}
                <button
                  type="button"
                  aria-label={`Remove keyword ${kw}`}
                  onClick={() => handleRemoveKeyword(kw)}
                >
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="field field-full">
          <label htmlFor="contrib-input">Key Contributions</label>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              id="contrib-input"
              type="text"
              placeholder="Add a numbered contribution bullet..."
              value={contribInput}
              onChange={(e) => setContribInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddContribution(e);
              }}
            />
            <button type="button" className="btn" onClick={handleAddContribution}>
              Add
            </button>
          </div>
          {(meta.contributions || []).length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
              {meta.contributions.map((contrib, idx) => (
                <div
                  key={`${contrib}-${idx}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    padding: '6px 10px',
                    background: 'var(--bg-canvas)',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: 12.5,
                  }}
                >
                  <span>
                    <strong>{idx + 1}.</strong> {contrib}
                  </span>
                  <button
                    type="button"
                    className="btn-danger-ghost btn-icon"
                    onClick={() => handleRemoveContribution(idx)}
                    aria-label="Remove contribution"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="field field-full">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label>Authors</label>
            <button type="button" className="btn btn-sm" onClick={handleAddAuthor}>
              <Plus size={13} />
              Add Author
            </button>
          </div>
          <div className="authors-stack">
            {(paper.authors || []).map((author, idx) => (
              <div key={idx} className="author-row">
                <input
                  type="text"
                  placeholder="Full name"
                  value={author.name || ''}
                  onChange={(e) => handleAuthorChange(idx, 'name', e.target.value)}
                />
                <input
                  type="text"
                  placeholder="Affiliation / Dept."
                  value={author.affiliation || ''}
                  onChange={(e) => handleAuthorChange(idx, 'affiliation', e.target.value)}
                />
                <input
                  type="email"
                  placeholder="Email (optional)"
                  value={author.email || ''}
                  onChange={(e) => handleAuthorChange(idx, 'email', e.target.value)}
                />
                <button
                  type="button"
                  className="btn-danger-ghost btn-icon"
                  onClick={() => handleRemoveAuthor(idx)}
                  aria-label="Remove author"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="composer-footer">
        <span className="field-hint">
          {paper.sections?.length || 0} sections · {paper.totalWordCount || 0} words
        </span>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {paper.id && (
            <button type="button" className="btn" onClick={onSave}>
              <Save size={14} />
              Save Brief
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            disabled={generating || String(paper.title || '').trim().length < 3}
            onClick={onGenerate}
          >
            <Sparkles size={15} />
            {generating ? 'Synthesizing Paper...' : paper.sections?.length ? 'Regenerate Unlocked Draft' : 'Generate Research Paper'}
          </button>
        </div>
      </div>
    </div>
  );
}
