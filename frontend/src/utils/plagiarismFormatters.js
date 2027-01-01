export function getRiskLabel(riskLevel) {
  if (riskLevel === 'high') return 'High Overlap';
  if (riskLevel === 'moderate') return 'Moderate Overlap';
  return 'Low Risk';
}

export function formatReportAsMarkdown(report) {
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

  if (report.matches?.length > 0) {
    lines.push('## Matched Sources', '');
    for (const match of report.matches) {
      lines.push(`### ${match.sourceTitle} (${match.similarityPercent}% · ${match.sourceType})`);
      lines.push(
        `- Jaccard: ${match.jaccardPercent}% | Cosine: ${match.cosinePercent}% | Overlap: ${match.overlapCount} n-grams`
      );
      if (match.matchedPhrases?.length > 0) {
        lines.push('- Flagged phrases:');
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
      lines.push(
        `- **${sec.heading}:** ${sec.originalityScore}% original / ${sec.similarityScore}% similar (${sec.wordCount} words)`
      );
    }
    lines.push('');
  }

  return lines.join('\n');
}
