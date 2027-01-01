import { BookOpen, FileStack, LayoutTemplate, Sparkles } from 'lucide-react';

export function Header({ activeView, onChangeView, dbStatus, saveState }) {
  const isMongo = dbStatus?.mode === 'mongodb';

  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-mark" aria-hidden="true">
          <BookOpen size={18} />
        </div>
        <div className="brand-text">
          <span className="brand-title">ScholarForge</span>
          <span className="brand-sub">Automated Research Paper Maker</span>
        </div>
      </div>

      <nav className="nav-pills" aria-label="Primary navigation">
        <button
          type="button"
          className={`nav-pill ${activeView === 'studio' ? 'active' : ''}`}
          onClick={() => onChangeView('studio')}
        >
          <Sparkles size={14} />
          Studio
        </button>
        <button
          type="button"
          className={`nav-pill ${activeView === 'library' ? 'active' : ''}`}
          onClick={() => onChangeView('library')}
        >
          <FileStack size={14} />
          Library
        </button>
        <button
          type="button"
          className={`nav-pill ${activeView === 'templates' ? 'active' : ''}`}
          onClick={() => onChangeView('templates')}
        >
          <LayoutTemplate size={14} />
          Templates
        </button>
      </nav>

      <div className="topbar-meta" aria-live="polite">
        {saveState === 'saving' && <span className="badge badge-neutral">Saving...</span>}
        {saveState === 'saved' && <span className="badge badge-neutral">Saved</span>}
        {saveState === 'unsaved' && <span className="badge badge-db-memory">Unsaved edits</span>}
        <span
          className={`badge ${isMongo ? 'badge-db-mongo' : 'badge-db-memory'}`}
          title={dbStatus?.note || (isMongo ? 'Connected to MongoDB' : 'Running on seeded in-memory store')}
          aria-label={isMongo ? 'Storage mode: MongoDB Live' : 'Storage mode: Preview Store'}
        >
          <span className="dot" />
          {isMongo ? 'MongoDB Live' : 'Preview Store'}
        </span>
      </div>
    </header>
  );
}
