import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Lock,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Unlock,
} from 'lucide-react';
import { countWords } from '../utils/formatters.js';

export function SectionEditor({
  paper,
  busySectionId,
  onChange,
  onSave,
  onRegenerateSection,
}) {
  const [instructions, setInstructions] = useState({});

  const sections = [...(paper.sections || [])].sort((a, b) => a.order - b.order);

  const updateSections = (nextSections) => {
    const normalized = nextSections.map((sec, idx) => ({
      ...sec,
      order: idx,
      wordCount: countWords(sec.content),
    }));
    const sectionWords = normalized.reduce((sum, s) => sum + s.wordCount, 0);
    onChange({
      ...paper,
      sections: normalized,
      totalWordCount: countWords(paper.abstract) + sectionWords,
    });
  };

  const handleFieldChange = (id, field, value) => {
    updateSections(sections.map((s) => (s.id === id ? { ...s, [field]: value } : s)));
  };

  const handleMove = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    updateSections(copy);
  };

  const handleAddSection = () => {
    const nextId = `sec-custom-${Date.now().toString(36)}`;
    updateSections([
      ...sections,
      {
        id: nextId,
        heading: 'Additional Analysis',
        content: '',
        order: sections.length,
        locked: false,
        wordCount: 0,
      },
    ]);
  };

  const handleDeleteSection = (id) => {
    updateSections(sections.filter((s) => s.id !== id));
  };

  const handleAbstractChange = (value) => {
    const sectionWords = sections.reduce((sum, s) => sum + countWords(s.content), 0);
    onChange({
      ...paper,
      abstract: value,
      totalWordCount: countWords(value) + sectionWords,
    });
  };

  return (
    <div className="sections-stack">
      <div className="panel-card" style={{ padding: 18 }}>
        <div className="panel-header" style={{ marginBottom: 10 }}>
          <div>
            <h2 className="panel-title" style={{ fontSize: 19 }}>
              Abstract &amp; Sections Editor
            </h2>
            <p className="panel-desc">
              Edit prose directly, lock sections to protect them from regeneration, or refine a single
              section with an instruction.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-sm" onClick={handleAddSection}>
              <Plus size={14} />
              Add Section
            </button>
            {paper.id && (
              <button type="button" className="btn btn-primary btn-sm" onClick={onSave}>
                <Save size={14} />
                Save Changes
              </button>
            )}
          </div>
        </div>

        <div className="field">
          <label htmlFor="abstract-editor">
            Abstract ({countWords(paper.abstract)} words)
          </label>
          <textarea
            id="abstract-editor"
            className="section-textarea"
            style={{ minHeight: 110 }}
            value={paper.abstract || ''}
            onChange={(e) => handleAbstractChange(e.target.value)}
            placeholder="Write or auto-generate the abstract..."
          />
        </div>
      </div>

      {sections.length === 0 ? (
        <div className="empty-state">
          <h3>No sections yet</h3>
          <p>Use the Setup &amp; Generate tab to synthesize a full draft, or add sections manually.</p>
          <button type="button" className="btn" onClick={handleAddSection}>
            <Plus size={14} />
            Add First Section
          </button>
        </div>
      ) : (
        sections.map((section, idx) => (
          <article
            key={section.id}
            className={`section-card ${section.locked ? 'locked' : ''}`}
          >
            <div className="section-card-head">
              <div className="section-heading-group">
                <span className="section-index">{idx + 1}</span>
                <input
                  type="text"
                  className="section-heading-input"
                  value={section.heading}
                  onChange={(e) => handleFieldChange(section.id, 'heading', e.target.value)}
                />
              </div>
              <div className="section-card-controls">
                <span className="badge badge-neutral" style={{ fontSize: 10.5 }}>
                  {countWords(section.content)} w
                </span>
                <button
                  type="button"
                  className="btn-ghost btn-icon"
                  title="Move up"
                  disabled={idx === 0}
                  onClick={() => handleMove(idx, -1)}
                >
                  <ArrowUp size={14} />
                </button>
                <button
                  type="button"
                  className="btn-ghost btn-icon"
                  title="Move down"
                  disabled={idx === sections.length - 1}
                  onClick={() => handleMove(idx, 1)}
                >
                  <ArrowDown size={14} />
                </button>
                <button
                  type="button"
                  className="btn-ghost btn-icon"
                  title={section.locked ? 'Unlock section' : 'Lock section'}
                  onClick={() => handleFieldChange(section.id, 'locked', !section.locked)}
                >
                  {section.locked ? <Lock size={14} color="var(--amber)" /> : <Unlock size={14} />}
                </button>
                <button
                  type="button"
                  className="btn-danger-ghost btn-icon"
                  title="Delete section"
                  onClick={() => handleDeleteSection(section.id)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            <div className="section-card-body">
              <textarea
                className="section-textarea"
                disabled={section.locked}
                value={section.content || ''}
                onChange={(e) => handleFieldChange(section.id, 'content', e.target.value)}
                placeholder="Draft section content or click Regenerate below..."
              />
              {paper.id && (
                <div className="regen-row">
                  <input
                    type="text"
                    className="regen-input"
                    disabled={section.locked}
                    placeholder="Optional instruction (e.g., concise phrasing, emphasize rigor)"
                    value={instructions[section.id] || ''}
                    onChange={(e) =>
                      setInstructions((prev) => ({ ...prev, [section.id]: e.target.value }))
                    }
                  />
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={section.locked || busySectionId === section.id}
                    onClick={() => onRegenerateSection(section.id, instructions[section.id] || '')}
                  >
                    <RefreshCw size={13} />
                    {busySectionId === section.id ? 'Refreshing...' : 'Regenerate Section'}
                  </button>
                </div>
              )}
            </div>
          </article>
        ))
      )}
    </div>
  );
}
