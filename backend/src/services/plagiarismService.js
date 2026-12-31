import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CORPUS_PATH = path.resolve(__dirname, '../../../database/seed/referenceCorpus.json');

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'this', 'with', 'from', 'into', 'over', 'such', 'have',
  'been', 'were', 'was', 'are', 'but', 'not', 'you', 'your', 'our', 'their', 'they',
  'them', 'its', 'than', 'then', 'when', 'where', 'which', 'while', 'also', 'more',
  'most', 'some', 'can', 'may', 'will', 'would', 'should', 'could', 'across', 'between',
  'using', 'based', 'both', 'each', 'only', 'very', 'about', 'after', 'before', 'during',
]);

let cachedCorpus = null;

export function loadReferenceCorpus() {
  if (cachedCorpus) return cachedCorpus;
  try {
    cachedCorpus = JSON.parse(fs.readFileSync(CORPUS_PATH, 'utf8'));
  } catch {
    cachedCorpus = [];
  }
  return cachedCorpus;
}

export function round1(num) {
  return Math.round(Number(num) * 10) / 10;
}

export function tokenize(text = '') {
  const cleaned = String(text)
    .toLowerCase()
    .replace(/\|[\s\-|:]+\|/g, ' ')
    .replace(/[^a-z0-9\s'-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return [];
  return cleaned.split(' ').filter((token) => token.length > 0 && token !== '-');
}

function buildNgramSet(tokens, n) {
  const set = new Set();
  if (tokens.length < n) return set;
  for (let i = 0; i <= tokens.length - n; i += 1) {
    set.add(tokens.slice(i, i + n).join(' '));
  }
  return set;
}

function buildTermFrequency(tokens) {
  const freq = new Map();
  for (const token of tokens) {
    if (token.length < 3 || STOP_WORDS.has(token)) continue;
    freq.set(token, (freq.get(token) || 0) + 1);
  }
  return freq;
}

function computeCosineSimilarity(tokensA, tokensB) {
  const freqA = buildTermFrequency(tokensA);
  const freqB = buildTermFrequency(tokensB);
  if (freqA.size === 0 || freqB.size === 0) return 0;

  let dot = 0;
  let magA = 0;
  let magB = 0;

  for (const [term, countA] of freqA.entries()) {
    magA += countA * countA;
    const countB = freqB.get(term) || 0;
    dot += countA * countB;
  }
  for (const countB of freqB.values()) {
    magB += countB * countB;
  }

  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

function computeJaccard(setA, setB) {
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function collapseOverlappingPhrases(phrases, maxItems = 6) {
  const sorted = [...phrases].sort((a, b) => b.phrase.length - a.phrase.length);
  const kept = [];
  for (const item of sorted) {
    const duplicate = kept.some(
      (existing) => existing.phrase.includes(item.phrase) || item.phrase.includes(existing.phrase)
    );
    if (!duplicate) {
      kept.push(item);
    }
    if (kept.length >= maxItems) break;
  }
  return kept;
}

function detectInternalRepetition(sections, phraseLength = 6) {
  const seen = new Map();

  for (const section of sections) {
    const tokens = tokenize(section.content);
    if (tokens.length < phraseLength) continue;
    for (let i = 0; i <= tokens.length - phraseLength; i += 1) {
      const phrase = tokens.slice(i, i + phraseLength).join(' ');
      const existing = seen.get(phrase) || { count: 0, sections: new Set() };
      existing.count += 1;
      existing.sections.add(section.heading);
      seen.set(phrase, existing);
    }
  }

  const repeated = [...seen.entries()]
    .filter(([, meta]) => meta.count >= 2)
    .map(([phrase, meta]) => ({
      phrase,
      count: meta.count,
      sections: [...meta.sections],
    }))
    .sort((a, b) => b.count - a.count);

  const deduped = [];
  for (const item of repeated) {
    if (!deduped.some((kept) => kept.phrase.slice(0, 24) === item.phrase.slice(0, 24))) {
      deduped.push(item);
    }
    if (deduped.length >= 6) break;
  }

  return {
    repeatedPhraseCount: repeated.length,
    phrases: deduped,
  };
}

function paperToPlainText(paper) {
  const parts = [];
  if (paper.abstract) parts.push(paper.abstract);
  const sorted = [...(paper.sections || [])].sort((a, b) => (a.order || 0) - (b.order || 0));
  for (const section of sorted) {
    if (section.content) parts.push(section.content);
  }
  return parts.join('\n\n');
}

function getRiskLevel(similarityScore) {
  if (similarityScore >= 35) return 'high';
  if (similarityScore >= 15) return 'moderate';
  return 'low';
}

function buildSummary({ similarityScore, originalityScore, riskLevel, matchCount, comparedSourceCount, internalRepetition }) {
  const riskLabel =
    riskLevel === 'high'
      ? 'High overlap detected — review and paraphrase flagged passages with citations.'
      : riskLevel === 'moderate'
      ? 'Moderate overlap found — verify quoted phrases and cite matching sources.'
      : 'Low similarity detected — text appears largely original against local sources.';

  const repNote =
    internalRepetition.repeatedPhraseCount > 0
      ? ` Found ${internalRepetition.repeatedPhraseCount} repeated internal phrase(s).`
      : '';

  return `${originalityScore}% original (${similarityScore}% similarity across ${matchCount} match(es) from ${comparedSourceCount} local source(s)). ${riskLabel}${repNote} Note: local library + reference corpus check only (not a live web crawl).`;
}

export function analyzePlagiarism({
  paper = null,
  text = '',
  title = 'Custom Text Check',
  compareText = '',
  libraryPapers = [],
  corpus = loadReferenceCorpus(),
  ngramSize = 5,
}) {
  const n = Math.min(Math.max(Number(ngramSize) || 5, 3), 8);

  const sections = paper
    ? [
        ...(paper.abstract && paper.abstract.trim()
          ? [{ id: 'sec-abstract', heading: 'Abstract', content: paper.abstract }]
          : []),
        ...[...(paper.sections || [])]
          .sort((a, b) => (a.order || 0) - (b.order || 0))
          .filter((s) => s.content && s.content.trim())
          .map((s) => ({ id: s.id, heading: s.heading, content: s.content })),
      ]
    : [{ id: 'custom-text', heading: 'Submitted Text', content: String(text || '') }];

  const fullText = sections.map((s) => s.content).join('\n\n');
  const fullTokens = tokenize(fullText);
  const fullNgrams = buildNgramSet(fullTokens, n);

  const sources = [];
  for (const other of libraryPapers) {
    if (paper?.id && other.id === paper.id) continue;
    const content = paperToPlainText(other);
    if (!content.trim()) continue;
    sources.push({
      id: other.id,
      title: other.title,
      sourceType: 'library',
      content,
    });
  }

  for (const entry of corpus) {
    if (!entry.content?.trim()) continue;
    sources.push({
      id: entry.id,
      title: entry.title,
      sourceType: 'corpus',
      content: entry.content,
    });
  }

  if (String(compareText || '').trim()) {
    sources.push({
      id: 'user-comparison-source',
      title: 'Custom Comparison Source',
      sourceType: 'comparison',
      content: String(compareText),
    });
  }

  const sectionTokensList = sections.map((section) => {
    const tokens = tokenize(section.content);
    return {
      ...section,
      tokens,
      ngrams: buildNgramSet(tokens, n),
      matchedUnion: new Set(),
      sourceOverlapMap: new Map(),
      flaggedPhrases: new Set(),
    };
  });

  const globalMatchedUnion = new Set();
  const matches = [];
  let maxCosine = 0;

  for (const source of sources) {
    const srcTokens = tokenize(source.content);
    const srcNgrams = buildNgramSet(srcTokens, n);
    if (srcNgrams.size === 0 && srcTokens.length === 0) continue;

    let overlapCount = 0;
    const matchedPhraseHits = new Map();

    for (const gram of fullNgrams) {
      if (srcNgrams.has(gram)) {
        overlapCount += 1;
        globalMatchedUnion.add(gram);
        if (!matchedPhraseHits.has(gram)) {
          matchedPhraseHits.set(gram, { phrase: gram, sectionHeading: sections[0]?.heading || 'General', occurrences: 1 });
        } else {
          matchedPhraseHits.get(gram).occurrences += 1;
        }
      }
    }

    for (const sec of sectionTokensList) {
      let secOverlap = 0;
      for (const gram of sec.ngrams) {
        if (srcNgrams.has(gram)) {
          secOverlap += 1;
          sec.matchedUnion.add(gram);
          if (sec.flaggedPhrases.size < 4) {
            sec.flaggedPhrases.add(gram);
          }
          if (matchedPhraseHits.has(gram)) {
            matchedPhraseHits.get(gram).sectionHeading = sec.heading;
          }
        }
      }
      if (secOverlap > 0) {
        sec.sourceOverlapMap.set(source.title, secOverlap);
      }
    }

    const containment = fullNgrams.size > 0 ? overlapCount / fullNgrams.size : 0;
    const jaccard = computeJaccard(fullNgrams, srcNgrams);
    const cosine = computeCosineSimilarity(fullTokens, srcTokens);
    if (cosine > maxCosine) maxCosine = cosine;

    const combinedPercent = round1(
      Math.min(100, overlapCount > 0 ? Math.max(containment * 100, cosine * 55) : cosine * 35)
    );

    if (overlapCount > 0 || cosine >= 0.42) {
      matches.push({
        sourceId: source.id,
        sourceTitle: source.title,
        sourceType: source.sourceType,
        similarityPercent: combinedPercent,
        jaccardPercent: round1(jaccard * 100),
        cosinePercent: round1(cosine * 100),
        overlapCount,
        wordCount: srcTokens.length,
        matchedPhrases: collapseOverlappingPhrases([...matchedPhraseHits.values()], 6),
      });
    }
  }

  matches.sort((a, b) => b.similarityPercent - a.similarityPercent);

  const unionContainment = fullNgrams.size > 0 ? (globalMatchedUnion.size / fullNgrams.size) * 100 : 0;
  const similarityScore = round1(
    Math.min(
      100,
      globalMatchedUnion.size > 0
        ? Math.max(unionContainment, maxCosine * 45)
        : maxCosine >= 0.55
        ? maxCosine * 30
        : 0
    )
  );
  const originalityScore = round1(Math.max(0, 100 - similarityScore));
  const riskLevel = getRiskLevel(similarityScore);

  const sectionBreakdown = sectionTokensList.map((sec) => {
    const secSim =
      sec.ngrams.size > 0 ? round1(Math.min(100, (sec.matchedUnion.size / sec.ngrams.size) * 100)) : 0;
    let topSource = '';
    let bestOverlap = 0;
    for (const [srcTitle, count] of sec.sourceOverlapMap.entries()) {
      if (count > bestOverlap) {
        bestOverlap = count;
        topSource = srcTitle;
      }
    }
    return {
      sectionId: sec.id,
      heading: sec.heading,
      wordCount: sec.tokens.length,
      similarityScore: secSim,
      originalityScore: round1(Math.max(0, 100 - secSim)),
      topSource,
      flaggedPhrases: [...sec.flaggedPhrases].slice(0, 4),
    };
  });

  const internalRepetition = detectInternalRepetition(sections, 6);

  return {
    paperId: paper?.id || null,
    paperTitle: paper?.title || String(title || 'Custom Text Check').trim(),
    sourceType: paper ? 'paper' : 'text',
    checkedWordCount: fullTokens.length,
    similarityScore,
    originalityScore,
    riskLevel,
    ngramSize: n,
    comparedSourceCount: sources.length,
    matches: matches.slice(0, 10),
    sectionBreakdown,
    internalRepetition,
    summary: buildSummary({
      similarityScore,
      originalityScore,
      riskLevel,
      matchCount: matches.length,
      comparedSourceCount: sources.length,
      internalRepetition,
    }),
    engine: 'scholarforge-ngram-cosine-v1',
  };
}
