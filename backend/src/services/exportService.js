function escapeLatex(text = '') {
  return String(text)
    .replace(/\\/g, '\\textbackslash{}')
    .replace(/&/g, '\\&')
    .replace(/%/g, '\\%')
    .replace(/\$/g, '\\$')
    .replace(/#/g, '\\#')
    .replace(/_/g, '\\_')
    .replace(/\{/g, '\\{')
    .replace(/\}/g, '\\}')
    .replace(/~/g, '\\textasciitilde{}')
    .replace(/\^/g, '\\textasciicircum{}');
}

function slugFilename(title = 'research-paper') {
  return (
    String(title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60) || 'research-paper'
  );
}

export function formatReferenceEntry(ref, style = 'IEEE', index = 0) {
  const authors = ref.authors || 'Unknown Author';
  const year = ref.year || 'n.d.';
  const venue = ref.venue || 'Unpublished';
  const doi = ref.doi ? ` doi: ${ref.doi}.` : '';
  const verifyTag = ref.suggested ? ' [Verify citation details]' : '';

  if (style === 'APA') {
    return `${authors} (${year}). ${ref.title}. ${venue}.${doi}${verifyTag}`;
  }
  if (style === 'ACM') {
    return `[${index + 1}] ${authors}. ${year}. ${ref.title}. In ${venue}.${doi}${verifyTag}`;
  }
  return `[${index + 1}] ${authors}, "${ref.title}," ${venue}, ${year}.${doi}${verifyTag}`;
}

export function exportAsBibtex(paper) {
  const refs = paper.references || [];
  if (refs.length === 0) {
    return `% No references added yet for "${paper.title}"\n`;
  }

  return refs
    .map((ref) => {
      const entryType = /conference|proceedings|symposium/i.test(ref.venue || '') ? 'inproceedings' : 'article';
      const fields = [
        `  author = {${ref.authors || 'Unknown Author'}}`,
        `  title = {${ref.title}}`,
        entryType === 'inproceedings'
          ? `  booktitle = {${ref.venue || 'Proceedings'}}`
          : `  journal = {${ref.venue || 'Journal'}}`,
        `  year = {${ref.year || new Date().getFullYear()}}`,
      ];
      if (ref.doi) fields.push(`  doi = {${ref.doi}}`);
      if (ref.url) fields.push(`  url = {${ref.url}}`);
      if (ref.suggested) fields.push(`  note = {Auto-suggested placeholder; verify before submission}`);
      return `@${entryType}{${ref.key || 'ref'},\n${fields.join(',\n')}\n}`;
    })
    .join('\n\n')
    .concat('\n');
}

export function exportAsMarkdown(paper) {
  const authors = (paper.authors || []).map((a) => {
    const parts = [a.name];
    if (a.affiliation) parts.push(`(${a.affiliation})`);
    return parts.join(' ');
  });
  const style = paper.metadata?.citationStyle || paper.format || 'IEEE';

  const lines = [
    `# ${paper.title}`,
    paper.subtitle ? `\n*${paper.subtitle}*` : '',
    '',
    authors.length > 0 ? `**Authors:** ${authors.join(' · ')}` : '',
    `**Domain:** ${paper.domain} | **Format:** ${paper.format} | **Status:** ${paper.status}`,
    (paper.keywords || []).length > 0 ? `**Keywords:** ${paper.keywords.join(', ')}` : '',
    '',
    '## Abstract',
    '',
    paper.abstract || '_No abstract provided yet._',
    '',
  ];

  const sortedSections = [...(paper.sections || [])].sort((a, b) => a.order - b.order);
  sortedSections.forEach((section, idx) => {
    lines.push(`## ${idx + 1}. ${section.heading}`);
    lines.push('');
    lines.push(section.content || '_Empty section._');
    lines.push('');
  });

  if ((paper.references || []).length > 0) {
    lines.push('## References');
    lines.push('');
    paper.references.forEach((ref, idx) => {
      lines.push(`- ${formatReferenceEntry(ref, style, idx)}`);
    });
    lines.push('');
  }

  return lines.filter((line, idx, arr) => !(line === '' && arr[idx - 1] === '')).join('\n');
}

export function exportAsLatex(paper) {
  const isTwoCol = (paper.metadata?.layout || 'two-column') === 'two-column';
  const docClass =
    paper.format === 'IEEE'
      ? `\\documentclass[conference]{IEEEtran}`
      : isTwoCol
      ? `\\documentclass[twocolumn,10pt]{article}`
      : `\\documentclass[11pt]{article}`;

  const authors = (paper.authors || [])
    .map((a) => {
      const aff = a.affiliation ? ` \\\\ ${escapeLatex(a.affiliation)}` : '';
      const mail = a.email ? ` \\\\ \\texttt{${escapeLatex(a.email)}}` : '';
      return `${escapeLatex(a.name)}${aff}${mail}`;
    })
    .join(' \\and ');

  const sortedSections = [...(paper.sections || [])].sort((a, b) => a.order - b.order);
  const sectionBlocks = sortedSections
    .map((sec) => `\\section{${escapeLatex(sec.heading)}}\n${escapeLatex(sec.content || '')}`)
    .join('\n\n');

  const bibBlock =
    (paper.references || []).length > 0
      ? `\n\n\\begin{thebibliography}{99}\n${paper.references
          .map((ref, idx) => `\\bibitem{${escapeLatex(ref.key || `ref${idx + 1}`)}} ${escapeLatex(formatReferenceEntry(ref, paper.format, idx))}`)
          .join('\n')}\n\\end{thebibliography}`
      : '';

  const keywordsBlock =
    (paper.keywords || []).length > 0
      ? `\n\\noindent\\textbf{Keywords:} ${escapeLatex(paper.keywords.join(', '))}\n`
      : '';

  return `${docClass}
\\usepackage[utf8]{inputenc}
\\usepackage{hyperref}

\\title{${escapeLatex(paper.title)}${paper.subtitle ? ` \\\\ \\large ${escapeLatex(paper.subtitle)}` : ''}}
\\author{${authors || 'Primary Author'}}
\\date{${new Date(paper.updatedAt || Date.now()).getFullYear()}}

\\begin{document}
\\maketitle

\\begin{abstract}
${escapeLatex(paper.abstract || '')}
\\end{abstract}
${keywordsBlock}
${sectionBlocks}${bibBlock}

\\end{document}
`;
}

export function buildExportArtifact(paper, format = 'markdown') {
  const baseName = slugFilename(paper.title);
  const normalized = String(format).toLowerCase();

  if (normalized === 'latex' || normalized === 'tex') {
    return {
      filename: `${baseName}.tex`,
      mimeType: 'application/x-tex; charset=utf-8',
      content: exportAsLatex(paper),
    };
  }
  if (normalized === 'bibtex' || normalized === 'bib') {
    return {
      filename: `${baseName}.bib`,
      mimeType: 'application/x-bibtex; charset=utf-8',
      content: exportAsBibtex(paper),
    };
  }
  return {
    filename: `${baseName}.md`,
    mimeType: 'text/markdown; charset=utf-8',
    content: exportAsMarkdown(paper),
  };
}
