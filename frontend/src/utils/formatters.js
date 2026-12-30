export function countWords(text = '') {
  const trimmed = String(text).trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export function estimateReadingMinutes(wordCount = 0) {
  return Math.max(1, Math.round(wordCount / 220));
}

export function formatRelativeDate(dateInput) {
  if (!dateInput) return 'Just now';
  const date = new Date(dateInput);
  const diffSec = Math.round((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatReference(ref, style = 'IEEE', index = 0) {
  const authors = ref.authors || 'Unknown Author';
  const year = ref.year || 'n.d.';
  const venue = ref.venue || 'Unpublished';
  const doi = ref.doi ? ` doi: ${ref.doi}.` : '';

  if (style === 'APA') {
    return `${authors} (${year}). ${ref.title}. ${venue}.${doi}`;
  }
  if (style === 'ACM') {
    return `[${index + 1}] ${authors}. ${year}. ${ref.title}. In ${venue}.${doi}`;
  }
  return `[${index + 1}] ${authors}, "${ref.title}," ${venue}, ${year}.${doi}`;
}

export function buildBibtexBlock(references = []) {
  if (!references.length) return '% No references added yet.';
  return references
    .map((ref) => {
      const entryType = /conference|proceedings|symposium/i.test(ref.venue || '') ? 'inproceedings' : 'article';
      const venueField = entryType === 'inproceedings' ? 'booktitle' : 'journal';
      const lines = [
        `@${entryType}{${ref.key || 'ref'},`,
        `  author = {${ref.authors || 'Unknown Author'}},`,
        `  title = {${ref.title}},`,
        `  ${venueField} = {${ref.venue || 'Venue'}},`,
        `  year = {${ref.year || new Date().getFullYear()}},`,
      ];
      if (ref.doi) lines.push(`  doi = {${ref.doi}},`);
      if (ref.url) lines.push(`  url = {${ref.url}},`);
      lines.push('}');
      return lines.join('\n');
    })
    .join('\n\n');
}

export function parseContentBlocks(content = '') {
  const chunks = String(content).split(/\n{2,}/).map((c) => c.trim()).filter(Boolean);
  return chunks.map((chunk) => {
    const lines = chunk.split('\n').map((l) => l.trim());
    const isTable = lines.length >= 2 && lines[0].startsWith('|') && /^\|[\s\-|:]+\|$/.test(lines[1]);
    if (isTable) {
      const splitRow = (row) =>
        row
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((cell) => cell.trim());
      return {
        type: 'table',
        headers: splitRow(lines[0]),
        rows: lines.slice(2).filter((r) => r.startsWith('|')).map(splitRow),
      };
    }
    return { type: 'paragraph', text: chunk };
  });
}

export function downloadTextFile(filename, content, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
