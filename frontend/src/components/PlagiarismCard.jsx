import { ArrowRight, RefreshCw, ShieldAlert, ShieldCheck, ShieldQuestion } from 'lucide-react';
import { formatRelativeDate } from '../utils/formatters.js';

function getRiskIcon(riskLevel) {
  if (riskLevel === 'high') return ShieldAlert;
  if (riskLevel === 'moderate') return ShieldQuestion;
  return ShieldCheck;
}

function getRiskLabel(riskLevel) {
  if (riskLevel === 'high') return 'High Overlap';
  if (riskLevel === 'moderate') return 'Moderate Overlap';
  return 'Low Risk';
}

export function PlagiarismCard({
  variant = 'compact',
  report,
  checking = false,
  canRunCheck = true,
  onRunCheck,
  onOpenReport,
}) {
  const risk = report?.riskLevel || 'low';
  const Icon = report ? getRiskIcon(risk) : ShieldCheck;
  const originality = report?.originalityScore ?? null;
  const similarity = report?.similarityScore ?? 0;

  if (variant === 'feature') {
    return (
      <section className="plagiarism-card feature" aria-label="Plagiarism Checker">
        <div className="plagiarism-card-title-row" style={{ flex: 1, minWidth: 240 }}>
          <div className={`plagiarism-icon-box ${report ? `risk-${risk}` : ''}`}>
            <Icon size={18} />
          </div>
          <div>
            <h2 className="plagiarism-card-title">Plagiarism &amp; Originality Checker</h2>
            <p className="plagiarism-card-sub">
              {report
                ? `Latest scan: "${report.paperTitle}" · ${report.matches?.length || 0} match(es) · ${formatRelativeDate(report.createdAt)}`
                : 'Scan manuscripts or pasted drafts against your library, reference corpus, and custom comparison sources.'}
            </p>
          </div>
        </div>

        <div className="plagiarism-card-metrics">
          {report ? (
            <>
              <div style={{ textAlign: 'right' }}>
                <div className={`plagiarism-score-big risk-${risk}`}>{originality}%</div>
                <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>Originality</div>
              </div>
              <span className={`risk-badge risk-${risk}`}>{getRiskLabel(risk)}</span>
            </>
          ) : (
            <span className="badge badge-neutral">Not scanned yet</span>
          )}

          <button type="button" className="btn btn-primary btn-sm" onClick={onOpenReport}>
            Open Checker
            <ArrowRight size={13} />
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="plagiarism-card no-print" aria-label="Plagiarism checker summary card">
      <div className="plagiarism-card-head">
        <div className="plagiarism-card-title-row">
          <div className={`plagiarism-icon-box ${report ? `risk-${risk}` : ''}`}>
            <Icon size={17} />
          </div>
          <div>
            <h3 className="plagiarism-card-title">Plagiarism Checker</h3>
            <p className="plagiarism-card-sub">
              {report
                ? `Scanned ${formatRelativeDate(report.createdAt)} · ${report.comparedSourceCount} local source(s)`
                : 'Check similarity against library & baseline corpus'}
            </p>
          </div>
        </div>

        {report && (
          <div style={{ textAlign: 'right', flexShrink: 0 }}>
            <div className={`plagiarism-score-big risk-${risk}`}>{originality}%</div>
            <span className={`risk-badge risk-${risk}`} style={{ marginTop: 4 }}>
              {similarity}% similar
            </span>
          </div>
        )}
      </div>

      {report ? (
        <>
          <div className="sim-bar-track" aria-label={`Originality ${originality}%, similarity ${similarity}%`}>
            <div className="sim-bar-original" style={{ width: `${originality}%` }} />
            <div className={`sim-bar-similarity risk-${risk}`} style={{ width: `${similarity}%` }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--ink-muted)' }}>
            <span>
              {report.matches?.length || 0} matched source(s) ·{' '}
              {report.internalRepetition?.repeatedPhraseCount || 0} repeated phrase(s)
            </span>
            <span>{report.checkedWordCount} words checked</span>
          </div>
        </>
      ) : (
        <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
          Run an n-gram &amp; cosine similarity check to flag overlapping passages and internal
          repetition before exporting.
        </div>
      )}

      <div className="plagiarism-card-actions">
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={checking || !canRunCheck}
          onClick={onRunCheck}
        >
          <RefreshCw size={13} />
          {checking ? 'Scanning...' : report ? 'Re-scan Paper' : 'Run Check'}
        </button>
        <button type="button" className="btn btn-sm" onClick={onOpenReport}>
          View Report
          <ArrowRight size={13} />
        </button>
      </div>
    </section>
  );
}
