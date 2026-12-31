import { useState } from 'react';
import {
  AlertTriangle,
  Download,
  FileSearch,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
} from 'lucide-react';
import { downloadTextFile, formatRelativeDate } from '../utils/formatters.js';

function formatReportAsMarkdown(report) {
  const lines = [
    `# Plagiarism & Originality Report`,
    '',
    `- **Document:** ${report.paperTitle}`,
    `- **Originality Score:** ${report.originalityScore}%`,
    `- **Similarity Score:** ${report.similarityScore}%`,
    `- **Risk Level:** ${report.riskLevel.toUpperCase()}`,
    `- **Words Checked:** ${report.checkedWordCount}`,
    `- **N-gram Size:** ${report.ngramSize}`,
    `- **Sources Compared:** ${report.comparedSourceCount}`,
    '',
    `> ${report.summary}`,
    '',
  ];

  if (report.matches?.length > 0) {
    lines.push('## Matched Sources', '');
    for (const match of report.matches) {
      lines.push(
        `### ${match.sourceTitle} (${match.similarityPercent}% · ${match.sourceType})`
      );
      lines.push(`- Jaccard: ${match.jaccardPercent}% | Cosine: ${match.cosinePercent}% | Overlap: ${match.overlapCount} n-grams`);
      if (match.matchedPhrases?.length > 0) {
        lines.push(`- Flagged phrases:`);
        for (const p of match.matchedPhrases) {
          lines.push(`  - "${p.phrase}" (${p.sectionHeading})`);
        }
      }
      lines.push('');
    }
  }

  if (report.sectionBreakdown?.length > 0) {
    lines.push('## Section Breakdown', '');
    for (const sec of report.sectionBreakdown) {
      lines.push(`- **${sec.heading}:** ${sec.originalityScore}% original / ${sec.similarityScore}% similar (${sec.wordCount} words)`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

function RiskIcon({ riskLevel }) {
  if (riskLevel === 'high') return <ShieldAlert size={15} />;
  if (riskLevel === 'moderate') return <ShieldQuestion size={15} />;
  return <ShieldCheck size={15} />;
}

export function PlagiarismPanel({
  paper,
  report,
  reportsHistory,
  checking,
  onCheckPaper,
  onCheckText,
  onSelectHistoryReport,
}) {
  const [mode, setMode] = useState(paper?.id ? 'paper' : 'text');
  const [customTitle, setCustomTitle] = useState('');
  const [customText, setCustomText] = useState('');
  const [compareText, setCompareText] = useState('');
  const [ngramSize, setNgramSize] = useState(5);

  const canScanPaper = Boolean(
    paper?.id && ((paper.abstract || '').trim() || (paper.sections || []).some((s) => (s.content || '').trim()))
  );

  const handleRun = () => {
    if (mode === 'paper' && canScanPaper) {
      onCheckPaper({ paperId: paper.id, ngramSize, compareText });
    } else {
      onCheckText({
        title: customTitle.trim() || 'Custom Text Check',
        text: customText,
        compareText,
        ngramSize,
      });
    }
  };

  const ringDegrees = report ? Math.round((report.originalityScore / 100) * 360) : 360;

  return (
    <div className="panel-card">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Plagiarism &amp; Originality Checker</h2>
          <p className="panel-desc">
            Analyze n-gram overlap, TF cosine similarity, and internal repetition against your saved
            paper library, curated baseline corpus, or pasted source text.
          </p>
        </div>
        {report && (
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() =>
                downloadTextFile(
                  `plagiarism-report-${report.id.slice(0, 8)}.md`,
                  formatReportAsMarkdown(report),
                  'text/markdown;charset=utf-8'
                )
              }
            >
              <Download size={13} />
              .md
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() =>
                downloadTextFile(
                  `plagiarism-report-${report.id.slice(0, 8)}.json`,
                  JSON.stringify(report, null, 2),
                  'application/json'
                )
              }
            >
              .json
            </button>
          </div>
        )}
      </div>

      <div className="filter-row" style={{ marginBottom: 14 }}>
        <button
          type="button"
          className={`btn btn-sm ${mode === 'paper' ? 'btn-primary' : ''}`}
          disabled={!paper?.id}
          onClick={() => setMode('paper')}
        >
          Active Paper
        </button>
        <button
          type="button"
          className={`btn btn-sm ${mode === 'text' ? 'btn-primary' : ''}`}
          onClick={() => setMode('text')}
        >
          Paste Custom Text
        </button>

        <select
          className="status-select"
          value={ngramSize}
          onChange={(e) => setNgramSize(Number(e.target.value))}
          aria-label="Matching sensitivity"
          style={{ marginLeft: 'auto' }}
        >
          <option value={4}>Strict (4-word phrases)</option>
          <option value={5}>Balanced (5-word phrases)</option>
          <option value={6}>Exact (6-word phrases)</option>
        </select>
      </div>

      <div className="form-grid">
        {mode === 'text' ? (
          <>
            <div className="field field-full">
              <label htmlFor="plag-custom-title">Label (optional)</label>
              <input
                id="plag-custom-title"
                type="text"
                placeholder="e.g., Literature Review Draft v2"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
              />
            </div>
            <div className="field field-full">
              <label htmlFor="plag-custom-text">Text to Check *</label>
              <textarea
                id="plag-custom-text"
                style={{ minHeight: 130 }}
                placeholder="Paste at least 20 characters of research text to check originality..."
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
              />
            </div>
          </>
        ) : (
          <div className="field field-full">
            <div
              style={{
                padding: '10px 12px',
                background: 'var(--bg-canvas)',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border)',
                fontSize: 13,
              }}
            >
              <strong>Target manuscript:</strong> {paper?.title || 'Untitled'}{' '}
              <span style={{ color: 'var(--ink-muted)' }}>
                ({paper?.totalWordCount || 0} words · excludes itself from library matching)
              </span>
            </div>
          </div>
        )}

        <div className="field field-full">
          <label htmlFor="plag-compare-text">Optional Source Text to Compare Against</label>
          <textarea
            id="plag-compare-text"
            style={{ minHeight: 74 }}
            placeholder="Paste a reference passage or prior paper excerpt for side-by-side overlap detection..."
            value={compareText}
            onChange={(e) => setCompareText(e.target.value)}
          />
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
        <button
          type="button"
          className="btn btn-primary"
          disabled={
            checking ||
            (mode === 'paper' ? !canScanPaper : customText.trim().length < 20)
          }
          onClick={handleRun}
        >
          {checking ? <RefreshCw size={14} /> : <FileSearch size={14} />}
          {checking ? 'Analyzing Similarity...' : 'Run Plagiarism Check'}
        </button>
      </div>

      <div className="plagiarism-notice">
        <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
        <span>
          Compares against your saved manuscript library, a curated local reference corpus, and any
          optional comparison passage above. It does not crawl external web databases or paywalled
          journals.
        </span>
      </div>

      {report && (
        <div>
          <div className="plagiarism-score-banner">
            <div
              className={`plagiarism-ring risk-${report.riskLevel}`}
              style={{ '--ring-deg': `${ringDegrees}deg` }}
              aria-label={`Originality ${report.originalityScore}%`}
            >
              <div className="plagiarism-ring-inner">
                <span className="plagiarism-ring-value">{report.originalityScore}%</span>
                <span className="plagiarism-ring-label">Original</span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <strong style={{ fontSize: 15 }}>{report.paperTitle}</strong>
                <span className={`risk-badge risk-${report.riskLevel}`}>
                  <RiskIcon riskLevel={report.riskLevel} />
                  {report.riskLevel} risk · {report.similarityScore}% similar
                </span>
              </div>
              <p style={{ margin: 0, fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                {report.summary}
              </p>
              <div className="match-meta-row">
                <span>Words: {report.checkedWordCount}</span>
                <span>N-gram: {report.ngramSize}-word</span>
                <span>Sources checked: {report.comparedSourceCount}</span>
                <span>Scanned: {formatRelativeDate(report.createdAt)}</span>
              </div>
            </div>
          </div>

          <div className="plagiarism-subhead">
            Matched Sources ({report.matches?.length || 0})
          </div>
          {!report.matches || report.matches.length === 0 ? (
            <div className="empty-state" style={{ padding: 20 }}>
              <p style={{ margin: 0 }}>
                No overlapping sources exceeded the similarity threshold against local sources.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {report.matches.map((match) => (
                <div key={match.sourceId} className="match-card">
                  <div className="match-card-head">
                    <div>
                      <div className="match-source-title">{match.sourceTitle}</div>
                      <div className="match-meta-row">
                        <span className="badge badge-neutral" style={{ padding: '1px 7px', fontSize: 10.5 }}>
                          {match.sourceType}
                        </span>
                        <span>Jaccard {match.jaccardPercent}%</span>
                        <span>Cosine {match.cosinePercent}%</span>
                        <span>{match.overlapCount} overlapping n-gram(s)</span>
                      </div>
                    </div>
                    <span
                      className={`risk-badge ${
                        match.similarityPercent >= 35
                          ? 'risk-high'
                          : match.similarityPercent >= 15
                          ? 'risk-moderate'
                          : 'risk-low'
                      }`}
                    >
                      {match.similarityPercent}%
                    </span>
                  </div>
                  {match.matchedPhrases?.length > 0 && (
                    <div className="phrase-chip-list">
                      {match.matchedPhrases.map((item, idx) => (
                        <span
                          key={`${item.phrase}-${idx}`}
                          className="phrase-chip"
                          title={`Matched in: ${item.sectionHeading}`}
                        >
                          &ldquo;{item.phrase}&rdquo;
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {report.sectionBreakdown?.length > 0 && (
            <>
              <div className="plagiarism-subhead">Section Breakdown</div>
              <div className="section-sim-list">
                {report.sectionBreakdown.map((sec) => {
                  const secRisk =
                    sec.similarityScore >= 35
                      ? 'high'
                      : sec.similarityScore >= 15
                      ? 'moderate'
                      : 'low';
                  return (
                    <div key={sec.sectionId} className="section-sim-row">
                      <div className="section-sim-top">
                        <strong>{sec.heading}</strong>
                        <span style={{ color: 'var(--ink-muted)', fontSize: 12 }}>
                          {sec.originalityScore}% original · {sec.similarityScore}% overlap ({sec.wordCount} w)
                        </span>
                      </div>
                      <div className="sim-bar-track">
                        <div className="sim-bar-original" style={{ width: `${sec.originalityScore}%` }} />
                        <div
                          className={`sim-bar-similarity risk-${secRisk}`}
                          style={{ width: `${sec.similarityScore}%` }}
                        />
                      </div>
                      {sec.topSource && (
                        <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                          Top overlap: {sec.topSource}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {report.internalRepetition?.repeatedPhraseCount > 0 && (
            <>
              <div className="plagiarism-subhead">
                Internal Repetition ({report.internalRepetition.repeatedPhraseCount})
              </div>
              <div className="phrase-chip-list">
                {report.internalRepetition.phrases.map((item, idx) => (
                  <span key={idx} className="badge badge-db-memory">
                    &ldquo;{item.phrase}&rdquo; ({item.count}x · {item.sections.join(', ')})
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {reportsHistory?.length > 0 && (
        <div>
          <div className="plagiarism-subhead">Recent Scans ({reportsHistory.length})</div>
          <div className="history-list">
            {reportsHistory.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`history-item ${report?.id === item.id ? 'active' : ''}`}
                onClick={() => onSelectHistoryReport(item)}
              >
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontWeight: 600,
                      fontSize: 12.5,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {item.paperTitle}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                    {item.sourceType} · {item.checkedWordCount} w · {formatRelativeDate(item.createdAt)}
                  </div>
                </div>
                <span className={`risk-badge risk-${item.riskLevel}`}>
                  {item.originalityScore}% orig
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
