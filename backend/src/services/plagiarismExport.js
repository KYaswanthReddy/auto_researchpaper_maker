function safeSlug(value = 'report') {
  return (
    String(value)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 50) || 'report'
  );
}

export function formatPlagiarismReportMarkdown(report) {
  const lines = [
    '# Plagiarism & Originality Report',
    '',
    `- **Document:** ${report.paperTitle}`,
    `- **Originality Score:** ${report.originalityScore}%`,
    `- **Similarity Score:** ${report.similarityScore}%`,
    `- **Risk Level:** ${String(report.riskLevel || 'low').toUpperCase()}`,
    `- **Words Checked:** ${report.checkedWordCount}`,
    `- **N-gram Size:** ${report.ngramSize}`,
    `- **Sources Compared:** ${report.comparedSourceCount}`,
    '',
    `> ${report.summary || ''}`,
    '',
  ];

  if (Array.isArray(report.matches) && report.matches.length > 0) {
    lines.push('## Matched Sources', '');
    for (const match of report.matches) {
      lines.push(`### ${match.sourceTitle} (${match.similarityPercent}% · ${match.sourceType})`);
      lines.push(
        `- Jaccard: ${match.jaccardPercent}% | Cosine: ${match.cosinePercent}% | Overlap: ${match.overlapCount} n-grams`
      );
      if (Array.isArray(match.matchedPhrases) && match.matchedPhrases.length > 0) {
        lines.push('- Flagged phrases:');
        for (const p of match.matchedPhrases) {
          lines.push(`  - "${p.phrase}" (${p.sectionHeading})`);
        }
      }
      lines.push('');
    }
  }

  if (Array.isArray(report.sectionBreakdown) && report.sectionBreakdown.length > 0) {
    lines.push('## Section Breakdown', '');
    for (const sec of report.sectionBreakdown) {
      lines.push(
        `- **${sec.heading}:** ${sec.originalityScore}% original / ${sec.similarityScore}% similar (${sec.wordCount} words)`
      );
    }
    lines.push('');
  }

  if (report.internalRepetition?.repeatedPhraseCount > 0) {
    lines.push('## Internal Repetition', '');
    for (const item of report.internalRepetition.phrases || []) {
      lines.push(`- "${item.phrase}" (${item.count}x in ${(item.sections || []).join(', ')})`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

export function buildPlagiarismReportArtifact(report, format = 'markdown') {
  const baseName = `plagiarism-${safeSlug(report.paperTitle)}`;
  const normalized = String(format).toLowerCase();

  if (normalized === 'json') {
    return {
      filename: `${baseName}.json`,
      mimeType: 'application/json; charset=utf-8',
      content: JSON.stringify(report, null, 2),
    };
  }

  return {
    filename: `${baseName}.md`,
    mimeType: 'text/markdown; charset=utf-8',
    content: formatPlagiarismReportMarkdown(report),
  };
}
