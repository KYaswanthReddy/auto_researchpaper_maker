import { useCallback, useEffect, useState } from 'react';
import {
  BookMarked,
  Copy,
  Download,
  Eye,
  FileEdit,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { api } from './services/api.js';
import { downloadTextFile } from './utils/formatters.js';
import { Header } from './components/Header.jsx';
import { PaperSidebar } from './components/PaperSidebar.jsx';
import { PaperComposer } from './components/PaperComposer.jsx';
import { SectionEditor } from './components/SectionEditor.jsx';
import { ReferencesPanel } from './components/ReferencesPanel.jsx';
import { PlagiarismCard } from './components/PlagiarismCard.jsx';
import { PlagiarismPanel } from './components/PlagiarismPanel.jsx';
import { PaperPreview } from './components/PaperPreview.jsx';
import { LibraryView } from './components/LibraryView.jsx';
import { TemplatesView } from './components/TemplatesView.jsx';

function buildDraftPaper(template = null) {
  return {
    id: null,
    title: '',
    subtitle: '',
    domain: template?.sampleDomain || 'Computer Science & AI',
    format: template?.format || 'IEEE',
    status: 'draft',
    abstract: '',
    keywords: template?.sampleKeywords ? [...template.sampleKeywords] : [],
    authors: [{ name: '', affiliation: '', email: '', orcid: '' }],
    sections: [],
    references: [],
    totalWordCount: 0,
    metadata: {
      problemStatement: '',
      methodologyNotes: '',
      contributions: [],
      dataset: '',
      metrics: [],
      templateKey: template?.key || 'ieee-conference',
      tone: template?.tone || 'formal-academic',
      targetLength: template?.recommendedLength || 'standard',
      layout: template?.layout || 'two-column',
      citationStyle: template?.format || 'IEEE',
      generationCount: 0,
    },
  };
}

export default function App() {
  const [activeView, setActiveView] = useState('studio');
  const [studioTab, setStudioTab] = useState('compose');
  const [dbStatus, setDbStatus] = useState({ mode: 'loading' });
  const [templates, setTemplates] = useState([]);
  const [papers, setPapers] = useState([]);
  const [activePaper, setActivePaper] = useState(buildDraftPaper());
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [saveState, setSaveState] = useState('idle');
  const [generating, setGenerating] = useState(false);
  const [busySectionId, setBusySectionId] = useState(null);
  const [suggesting, setSuggesting] = useState(false);
  const [checkingPlagiarism, setCheckingPlagiarism] = useState(false);
  const [plagiarismReports, setPlagiarismReports] = useState([]);
  const [activeReport, setActiveReport] = useState(null);
  const [exportModal, setExportModal] = useState(null);
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true);

  const notify = useCallback((message, type = 'info') => {
    setToast({ message, type });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3400);
  }, []);

  const loadPapers = useCallback(async (search = '', status = 'all') => {
    const res = await api.listPapers({ search, status });
    setPapers(res.papers || []);
    return res.papers || [];
  }, []);

  const loadPlagiarismReports = useCallback(async () => {
    const res = await api.listPlagiarismReports({ limit: 15 });
    const list = res.reports || [];
    setPlagiarismReports(list);
    return list;
  }, []);

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      try {
        const [healthRes, tplRes, papersRes, reportsRes] = await Promise.all([
          api.health(),
          api.listTemplates(),
          api.listPapers(),
          api.listPlagiarismReports({ limit: 15 }),
        ]);
        if (!active) return;
        setDbStatus(healthRes.database || { mode: 'unknown' });
        setTemplates(tplRes.templates || []);
        const list = papersRes.papers || [];
        setPapers(list);
        const reportList = reportsRes.reports || [];
        setPlagiarismReports(reportList);
        if (reportList.length > 0) {
          setActiveReport(reportList[0]);
        }
        if (list.length > 0) {
          setActivePaper(list[0]);
          setSaveState('saved');
        }
      } catch (err) {
        if (active) {
          notify(`Could not reach backend API: ${err.message}`, 'error');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    bootstrap();
    return () => {
      active = false;
    };
  }, [notify]);

  useEffect(() => {
    if (loading) return;
    const timer = window.setTimeout(() => {
      loadPapers(searchQuery, statusFilter).catch(() => {});
    }, 180);
    return () => window.clearTimeout(timer);
  }, [searchQuery, statusFilter, loading, loadPapers]);

  const handleSelectPaper = async (id) => {
    try {
      const { paper } = await api.getPaper(id);
      setActivePaper(paper);
      setSaveState('saved');
      setActiveView('studio');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleNewPaper = (template = null) => {
    setActivePaper(buildDraftPaper(template));
    setStudioTab('compose');
    setSaveState('idle');
    setActiveView('studio');
  };

  const handlePaperChange = (nextPaper) => {
    setActivePaper(nextPaper);
    setSaveState(nextPaper.id ? 'unsaved' : 'idle');
  };

  const handleSavePaper = async (overridePaper = activePaper) => {
    if (!overridePaper.id) return;
    try {
      setSaveState('saving');
      const { paper } = await api.updatePaper(overridePaper.id, {
        title: overridePaper.title,
        subtitle: overridePaper.subtitle,
        domain: overridePaper.domain,
        format: overridePaper.format,
        status: overridePaper.status,
        abstract: overridePaper.abstract,
        keywords: overridePaper.keywords,
        authors: overridePaper.authors,
        sections: overridePaper.sections,
        references: overridePaper.references,
        metadata: overridePaper.metadata,
      });
      setActivePaper(paper);
      setSaveState('saved');
      await loadPapers(searchQuery, statusFilter);
      notify('Paper saved successfully', 'success');
    } catch (err) {
      setSaveState('unsaved');
      notify(err.message, 'error');
    }
  };

  const handleGenerate = async () => {
    if (!activePaper.title || activePaper.title.trim().length < 3) {
      notify('Enter a paper title (at least 3 characters) first.', 'error');
      return;
    }
    try {
      setGenerating(true);
      const { paper } = await api.generatePaper({
        paperId: activePaper.id || undefined,
        title: activePaper.title,
        subtitle: activePaper.subtitle,
        domain: activePaper.domain,
        format: activePaper.format,
        keywords: activePaper.keywords,
        authors: activePaper.authors,
        sections: activePaper.sections,
        references: activePaper.references,
        metadata: activePaper.metadata,
      });
      setActivePaper(paper);
      setSaveState('saved');
      await loadPapers(searchQuery, statusFilter);
      notify('Research paper draft generated', 'success');
      setStudioTab('sections');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleRegenerateSection = async (sectionId, instruction) => {
    if (!activePaper.id) return;
    try {
      setBusySectionId(sectionId);
      const { paper } = await api.regenerateSection(activePaper.id, sectionId, instruction);
      setActivePaper(paper);
      setSaveState('saved');
      await loadPapers(searchQuery, statusFilter);
      notify('Section regenerated', 'success');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusySectionId(null);
    }
  };

  const handleSuggestReferences = async (count = 3) => {
    if (!activePaper.id) return;
    try {
      setSuggesting(true);
      const { paper, added } = await api.suggestReferences(activePaper.id, count);
      setActivePaper(paper);
      setSaveState('saved');
      await loadPapers(searchQuery, statusFilter);
      notify(`Added ${added.length} suggested citation stubs (verify DOIs)`, 'success');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSuggesting(false);
    }
  };

  const handleDeletePaper = async (id, title) => {
    if (!window.confirm(`Delete "${title}"?`)) return;
    try {
      await api.deletePaper(id);
      const nextList = await loadPapers(searchQuery, statusFilter);
      if (activePaper.id === id) {
        if (nextList.length > 0) {
          setActivePaper(nextList[0]);
          setSaveState('saved');
        } else {
          setActivePaper(buildDraftPaper());
          setSaveState('idle');
        }
      }
      notify('Paper deleted', 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleToggleLayout = (layout) => {
    const updated = {
      ...activePaper,
      metadata: {
        ...(activePaper.metadata || {}),
        layout,
      },
    };
    handlePaperChange(updated);
  };

  const handleStatusChange = async (status) => {
    const updated = { ...activePaper, status };
    setActivePaper(updated);
    if (updated.id) {
      await handleSavePaper(updated);
    }
  };

  const handleExport = async (format) => {
    if (!activePaper.id) return;
    try {
      const artifact = await api.exportPaper(activePaper.id, format);
      setExportModal({ format, ...artifact });
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleRunPlagiarismCheck = async (payload) => {
    try {
      setCheckingPlagiarism(true);
      const { report } = await api.checkPlagiarism(payload);
      setActiveReport(report);
      await loadPlagiarismReports();
      notify(
        `Originality: ${report.originalityScore}% (${report.riskLevel} risk)`,
        report.riskLevel === 'high' ? 'error' : 'success'
      );
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setCheckingPlagiarism(false);
    }
  };

  const handleDeletePlagiarismReport = async (reportId) => {
    try {
      await api.deletePlagiarismReport(reportId);
      const next = await loadPlagiarismReports();
      if (activeReport?.id === reportId) {
        setActiveReport(next[0] || null);
      }
      notify('Plagiarism report deleted', 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const activePaperReport =
    plagiarismReports.find((r) => activePaper.id && r.paperId === activePaper.id) || null;

  const canQuickCheck = Boolean(
    activePaper.id &&
      ((activePaper.abstract || '').trim() ||
        (activePaper.sections || []).some((s) => (s.content || '').trim()))
  );

  return (
    <div className="app-shell">
      <Header
        activeView={activeView}
        onChangeView={setActiveView}
        dbStatus={dbStatus}
        saveState={saveState}
      />

      {activeView === 'library' && (
        <LibraryView
          papers={papers}
          latestReport={plagiarismReports[0] || null}
          onOpenPaper={handleSelectPaper}
          onNewPaper={() => handleNewPaper()}
          onDeletePaper={handleDeletePaper}
          onOpenPlagiarismChecker={() => {
            setActiveView('studio');
            setStudioTab('plagiarism');
          }}
        />
      )}

      {activeView === 'templates' && (
        <TemplatesView
          templates={templates}
          onUseTemplate={(tpl) => handleNewPaper(tpl)}
        />
      )}

      {activeView === 'studio' && (
        <div className="studio-layout">
          <PaperSidebar
            papers={papers}
            activePaperId={activePaper.id}
            searchQuery={searchQuery}
            statusFilter={statusFilter}
            onSearchChange={setSearchQuery}
            onStatusFilterChange={setStatusFilter}
            onSelectPaper={handleSelectPaper}
            onNewPaper={() => handleNewPaper()}
            onDeletePaper={handleDeletePaper}
          />

          <main className="workspace">
            <div className="workspace-toolbar">
              <div className="workspace-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={studioTab === 'compose'}
                  className={`tab-btn ${studioTab === 'compose' ? 'active' : ''}`}
                  onClick={() => setStudioTab('compose')}
                >
                  <SlidersHorizontal size={14} />
                  Setup &amp; Generate
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={studioTab === 'sections'}
                  className={`tab-btn ${studioTab === 'sections' ? 'active' : ''}`}
                  onClick={() => setStudioTab('sections')}
                >
                  <FileEdit size={14} />
                  Sections ({activePaper.sections?.length || 0})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={studioTab === 'references'}
                  className={`tab-btn ${studioTab === 'references' ? 'active' : ''}`}
                  onClick={() => setStudioTab('references')}
                >
                  <BookMarked size={14} />
                  References ({activePaper.references?.length || 0})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={studioTab === 'plagiarism'}
                  className={`tab-btn ${studioTab === 'plagiarism' ? 'active' : ''}`}
                  onClick={() => setStudioTab('plagiarism')}
                >
                  <ShieldCheck size={14} />
                  Plagiarism
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={studioTab === 'preview'}
                  className={`tab-btn ${studioTab === 'preview' ? 'active' : ''}`}
                  onClick={() => setStudioTab('preview')}
                >
                  <Eye size={14} />
                  Full Preview
                </button>
              </div>

              <div className="workspace-actions">
                <select
                  className="status-select"
                  value={activePaper.status || 'draft'}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  aria-label="Paper status"
                >
                  <option value="draft">Draft</option>
                  <option value="generated">Generated</option>
                  <option value="in-review">In Review</option>
                  <option value="ready">Ready</option>
                </select>
                {activePaper.id && (
                  <button type="button" className="btn btn-sm" onClick={() => handleSavePaper()}>
                    Save
                  </button>
                )}
              </div>
            </div>

            <div className="workspace-body">
              {loading ? (
                <div className="empty-state">
                  <p>Loading research workspace...</p>
                </div>
              ) : studioTab === 'preview' ? (
                <div className="single-column-panel">
                  <PaperPreview
                    paper={activePaper}
                    onToggleLayout={handleToggleLayout}
                    onExport={handleExport}
                  />
                </div>
              ) : (
                <div className="split-grid">
                  <div>
                    {studioTab === 'compose' && (
                      <PaperComposer
                        paper={activePaper}
                        templates={templates}
                        generating={generating}
                        onChange={handlePaperChange}
                        onGenerate={handleGenerate}
                        onSave={() => handleSavePaper()}
                      />
                    )}
                    {studioTab === 'sections' && (
                      <SectionEditor
                        paper={activePaper}
                        busySectionId={busySectionId}
                        onChange={handlePaperChange}
                        onSave={() => handleSavePaper()}
                        onRegenerateSection={handleRegenerateSection}
                      />
                    )}
                    {studioTab === 'references' && (
                      <ReferencesPanel
                        paper={activePaper}
                        suggesting={suggesting}
                        onChange={handlePaperChange}
                        onSave={() => handleSavePaper()}
                        onSuggest={handleSuggestReferences}
                        onNotify={notify}
                      />
                    )}
                    {studioTab === 'plagiarism' && (
                      <PlagiarismPanel
                        paper={activePaper}
                        report={activeReport}
                        reportsHistory={plagiarismReports}
                        checking={checkingPlagiarism}
                        onCheckPaper={handleRunPlagiarismCheck}
                        onCheckText={handleRunPlagiarismCheck}
                        onSelectHistoryReport={setActiveReport}
                        onDeleteReport={handleDeletePlagiarismReport}
                      />
                    )}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <PlagiarismCard
                      variant="compact"
                      report={activePaperReport}
                      checking={checkingPlagiarism}
                      canRunCheck={canQuickCheck}
                      onRunCheck={() =>
                        handleRunPlagiarismCheck({ paperId: activePaper.id, ngramSize: 5 })
                      }
                      onOpenReport={() => {
                        if (activePaperReport) setActiveReport(activePaperReport);
                        setStudioTab('plagiarism');
                      }}
                    />
                    <PaperPreview
                      paper={activePaper}
                      onToggleLayout={handleToggleLayout}
                      onExport={handleExport}
                    />
                  </div>
                </div>
              )}
            </div>
          </main>
        </div>
      )}

      {exportModal && (
        <div
          className="modal-backdrop no-print"
          role="dialog"
          aria-modal="true"
          onClick={() => setExportModal(null)}
        >
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <strong>Export: {exportModal.filename}</strong>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(exportModal.content);
                      notify('Export copied to clipboard', 'success');
                    } catch {
                      notify('Unable to access clipboard', 'error');
                    }
                  }}
                >
                  <Copy size={13} />
                  Copy
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() =>
                    downloadTextFile(exportModal.filename, exportModal.content, exportModal.mimeType)
                  }
                >
                  <Download size={13} />
                  Download
                </button>
                <button
                  type="button"
                  className="btn-ghost btn-icon"
                  onClick={() => setExportModal(null)}
                  aria-label="Close export modal"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            <div className="modal-body">
              <pre className="bibtex-box">{exportModal.content}</pre>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.type}`} role="status">
          {toast.message}
        </div>
      )}
    </div>
  );
}
