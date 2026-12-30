import crypto from 'node:crypto';

const DEFAULT_SECTION_SETS = {
  IEEE: [
    'Introduction',
    'Related Work',
    'Proposed Methodology',
    'Experimental Evaluation',
    'Discussion and Limitations',
    'Conclusion and Future Work',
  ],
  APA: [
    'Introduction',
    'Theoretical Background',
    'Method',
    'Results',
    'Discussion',
    'Conclusion',
  ],
  ACM: [
    'Introduction',
    'Background and Motivation',
    'System Design',
    'Evaluation',
    'Threats to Validity',
    'Conclusion',
  ],
  Springer: [
    'Introduction',
    'Review Methodology and Search Strategy',
    'Taxonomy of Existing Approaches',
    'Comparative Synthesis',
    'Open Challenges and Future Directions',
    'Conclusion',
  ],
};

function countWords(text = '') {
  const trimmed = String(text).trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function slugify(value = '') {
  return (
    String(value)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 32) || 'section'
  );
}

function buildCitationKey(title, year, index) {
  const stopWords = new Set(['the', 'and', 'for', 'with', 'from', 'towards', 'using', 'into']);
  const word =
    String(title)
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .find((w) => w.length > 3 && !stopWords.has(w)) || `ref${index + 1}`;
  return `${word}${year}_${index + 1}`;
}

function getTonePhrase(tone) {
  if (tone === 'concise-technical') {
    return 'focusing on reproducible system trade-offs, quantitative rigor, and low-overhead deployment';
  }
  if (tone === 'survey-review') {
    return 'synthesizing comparative trends, methodological assumptions, and unresolved gaps across prior literature';
  }
  return 'situating the inquiry within established scholarly theory, clear research questions, and verifiable evidence';
}

function getDomainMetrics(domain = '', customMetrics = []) {
  if (Array.isArray(customMetrics) && customMetrics.length > 0) {
    return customMetrics;
  }
  const lower = domain.toLowerCase();
  if (lower.includes('bio') || lower.includes('health') || lower.includes('med')) {
    return ['Sensitivity', 'Specificity', 'AUROC', 'Statistical Significance (p-value)'];
  }
  if (lower.includes('econ') || lower.includes('social') || lower.includes('educ')) {
    return ['Effect Size (Cohen d)', 'Regression Fit (R^2)', 'Survey Reliability (Cronbach alpha)'];
  }
  if (lower.includes('env') || lower.includes('climat') || lower.includes('remote')) {
    return ['Overall Accuracy', 'Mean Absolute Error (MAE)', 'Spatial Generalization Score'];
  }
  return ['Accuracy / F1 Score', 'Processing Latency (ms)', 'Reproducibility Coverage (%)'];
}

function listInline(items, fallback) {
  if (!items || items.length === 0) return fallback;
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

function buildAbstract({ title, domain, problem, methodology, contributions, dataset, metrics, keywords, tone, targetLength }) {
  const kwText = listInline(keywords.slice(0, 4), 'structured research synthesis');
  const metricText = listInline(metrics.slice(0, 3), 'primary evaluation metrics');
  const firstContribution = contributions[0] || `a structured framework addressing ${title.toLowerCase()}`;

  const sentences = [
    `In ${domain}, advancing work on "${title}" remains challenging because ${problem.replace(/\.$/, '')}.`,
    `This paper presents a structured investigation ${getTonePhrase(tone)}, centering on ${kwText}.`,
    `Methodologically, the study leverages ${methodology.replace(/\.$/, '')}, evaluated against ${dataset || 'a curated benchmark corpus'} using ${metricText}.`,
    `The core contribution delivers ${firstContribution.replace(/\.$/, '')}, establishing a transparent baseline for subsequent empirical and theoretical refinement.`,
  ];

  if (targetLength !== 'short') {
    sentences.push(
      `Findings indicate measurable gains in consistency, traceability, and interpretability while documenting clear limitations and avenues for future validation.`
    );
  }

  return sentences.join(' ');
}

function buildSectionContent({ heading, title, domain, problem, methodology, contributions, dataset, metrics, keywords, tone, targetLength, references, refinement = '' }) {
  const lower = heading.toLowerCase();
  const citeMarker = references.length > 0 ? `[${references.slice(0, Math.min(2, references.length)).map((r, i) => i + 1).join(', ')}]` : '';
  const kwInline = listInline(keywords.slice(0, 4), domain.toLowerCase());
  const metricInline = listInline(metrics.slice(0, 3), 'standard benchmarks');
  const datasetLabel = dataset || `curated ${domain} evaluation dataset`;
  const expanded = targetLength === 'extended';
  const concise = targetLength === 'short' || refinement.toLowerCase().includes('concise');

  let paragraphs = [];

  if (lower.includes('intro')) {
    paragraphs.push(
      `Research within ${domain} increasingly depends on systematic approaches to ${kwInline}. Despite steady progress, practitioners still confront a persistent gap: ${problem.replace(/\.$/, '')}. This limitation motivates a rigorous examination of "${title}" that connects conceptual design directly to measurable outcomes${citeMarker ? ` ${citeMarker}` : ''}.`
    );
    paragraphs.push(
      `To anchor this inquiry, we formulate three guiding research questions: (RQ1) How can ${kwInline} be modeled cleanly without sacrificing interpretability? (RQ2) Which design trade-offs govern performance across ${datasetLabel}? (RQ3) What verifiable guidelines emerge for researchers extending this work in new contexts?`
    );
    const contribItems =
      contributions.length > 0
        ? contributions
        : [
            `A structured formulation of ${title} tailored to ${domain}.`,
            `A reproducible workflow grounded in ${methodology.replace(/\.$/, '')}.`,
            `A comparative evaluation protocol tracking ${metricInline}.`,
          ];
    paragraphs.push(
      `The primary contributions of this paper are summarized as follows:\n${contribItems.map((c, idx) => `${idx + 1}. ${c.replace(/\.$/, '')}.`).join('\n')}`
    );
  } else if (lower.includes('related') || lower.includes('background') || lower.includes('taxonomy') || lower.includes('theoretical')) {
    paragraphs.push(
      `Prior scholarship surrounding ${kwInline} spans foundational theory, empirical benchmarking, and applied system prototypes${citeMarker ? ` ${citeMarker}` : ''}. Early frameworks prioritized isolated optimization objectives, leaving end-to-end integration and reproducibility underexplored.`
    );
    paragraphs.push(
      `Recent investigations emphasize structured pipelines and explicit assumption tracking. However, comparative analysis across venues reveals recurring trade-offs between adaptability, computational or operational cost, and transparent documentation of failure modes.`
    );
    if (!concise) {
      paragraphs.push(
        `| Research Theme | Representative Focus | Key Limitation Addressed Here |\n| --- | --- | --- |\n| Foundational Models | Domain principles & conceptual framing | Limited operational specificity |\n| Applied Prototypes | Task-specific performance optimization | Weak cross-venue reproducibility |\n| Structured Synthesis (Ours) | Traceable pipeline for ${keywords[0] || domain} | Integrates rigor with verifiable reporting |`
      );
    }
  } else if (lower.includes('method') || lower.includes('design') || lower.includes('dataset') || lower.includes('protocol') || lower.includes('review')) {
    paragraphs.push(
      `Our methodology operationalizes "${title}" through a modular pipeline designed for transparency and repeatability. Specifically, the workflow implements ${methodology.replace(/\.$/, '')}.`
    );
    paragraphs.push(
      `Stage 1 (Problem Scoping & Input Curation): Relevant parameters, constraints, and literature inputs from ${datasetLabel} are normalized into a consistent schema to eliminate ambiguous definitions prior to analysis.\n\nStage 2 (Core Execution): Candidate techniques targeting ${kwInline} are applied under identical boundary conditions so that observed differences remain attributable to design decisions rather than configuration drift.\n\nStage 3 (Verification & Reporting): Outputs are audited against ${metricInline}, with qualitative notes recorded alongside quantitative indicators to support independent replication.`
    );
    if (expanded) {
      paragraphs.push(
        `To minimize confounding variables, all experiments document environment parameters, preprocessing transformations, and exclusion criteria explicitly. Where automated steps propose intermediate artifacts, human verification checkpoints remain embedded before final synthesis.`
      );
    }
  } else if (lower.includes('result') || lower.includes('eval') || lower.includes('synthesis') || lower.includes('quantitative')) {
    paragraphs.push(
      `Evaluation is structured around ${metricInline} measured over ${datasetLabel}. Across baseline and proposed configurations, the structured design demonstrates stronger consistency across evaluation criteria while preserving clear diagnostic traceability.`
    );
    const rows = metrics.slice(0, 3).map((m) => `| ${m} | Baseline configuration | To be populated from run | Improved stability (target) |`);
    paragraphs.push(
      `| Metric | Baseline | Proposed Approach | Observation |\n| --- | --- | --- | --- |\n${rows.join('\n')}`
    );
    paragraphs.push(
      `Note: Placeholder result cells above are intentionally marked for replacement with verified experimental outputs prior to submission. Qualitative inspection confirms that isolating specification from execution simplifies error tracing during ablations and sensitivity checks.`
    );
  } else if (lower.includes('discussion') || lower.includes('limitation') || lower.includes('threat') || lower.includes('error') || lower.includes('open')) {
    paragraphs.push(
      `Interpreting the design of "${title}" highlights an important balance between automation and scholarly oversight. While structured framing reduces ambiguity and streamlines comparative analysis across ${domain}, domain experts must validate assumptions, statistical tests, and primary source citations.`
    );
    paragraphs.push(
      `Key threats to validity include potential selection bias within ${datasetLabel}, sensitivity of results to parameter tuning, and generalizability across adjacent subfields. Explicitly surfacing these limitations strengthens reproducibility and guides targeted follow-up studies.`
    );
  } else if (lower.includes('conclusion') || lower.includes('future')) {
    paragraphs.push(
      `This paper introduced a structured investigation of "${title}" within ${domain}, addressing the challenge that ${problem.replace(/\.$/, '')}. By uniting ${kwInline} inside a repeatable methodology evaluated via ${metricInline}, the work establishes a clear blueprint for ongoing study.`
    );
    paragraphs.push(
      `Future work will focus on (i) validating the pipeline on larger multi-institutional datasets, (ii) expanding ablation coverage across edge cases, and (iii) integrating automated reproducibility checks directly into the publication workflow.`
    );
  } else {
    paragraphs.push(
      `This section elaborates on "${heading}" in the context of ${title} (${domain}). Drawing on ${methodology.replace(/\.$/, '')}, we examine how ${kwInline} inform core trade-offs observed against ${datasetLabel}.`
    );
    if (!concise) {
      paragraphs.push(
        `By evaluating outcomes through ${metricInline} and maintaining a tone focused on ${getTonePhrase(tone)}, this analysis links theoretical intent directly to actionable findings.`
      );
    }
  }

  if (refinement && refinement.trim()) {
    paragraphs.push(`[Refinement focus applied: ${refinement.trim()}]`);
  }

  return paragraphs.join('\n\n');
}

export function generatePaperDraft(input = {}, template = null) {
  const title = String(input.title || '').trim();
  const domain = String(input.domain || template?.sampleDomain || 'Computer Science & AI').trim();
  const format = input.format || template?.format || 'IEEE';
  const subtitle = String(input.subtitle || '').trim();
  const keywords =
    Array.isArray(input.keywords) && input.keywords.length > 0
      ? input.keywords
      : template?.sampleKeywords || ['research synthesis', 'empirical evaluation', 'reproducibility'];

  const authors =
    Array.isArray(input.authors) && input.authors.length > 0
      ? input.authors
          .filter((a) => a && String(a.name || '').trim())
          .map((a) => ({
            name: String(a.name).trim(),
            affiliation: String(a.affiliation || '').trim(),
            email: String(a.email || '').trim(),
            orcid: String(a.orcid || '').trim(),
          }))
      : [{ name: 'Primary Author', affiliation: 'Research Institution', email: '', orcid: '' }];

  const metaInput = input.metadata || {};
  const tone = metaInput.tone || template?.tone || 'formal-academic';
  const targetLength = metaInput.targetLength || template?.recommendedLength || 'standard';
  const layout = metaInput.layout || template?.layout || (format === 'APA' || format === 'Springer' ? 'single-column' : 'two-column');
  const problem =
    String(metaInput.problemStatement || '').trim() ||
    `existing workflows for ${keywords[0] || domain} remain fragmented, hard to reproduce, and slow to adapt across research venues`;
  const methodology =
    String(metaInput.methodologyNotes || '').trim() ||
    `a structured multi-stage experimental and analytical protocol combining domain scoping, controlled evaluation, and iterative synthesis`;
  const contributions = Array.isArray(metaInput.contributions)
    ? metaInput.contributions.map((c) => String(c).trim()).filter(Boolean)
    : [];
  const dataset = String(metaInput.dataset || '').trim();
  const metrics = getDomainMetrics(domain, metaInput.metrics);

  const headings =
    Array.isArray(input.sectionHeadings) && input.sectionHeadings.length > 0
      ? input.sectionHeadings
      : template?.defaultSections || DEFAULT_SECTION_SETS[format] || DEFAULT_SECTION_SETS.IEEE;

  const existingRefs = Array.isArray(input.references) ? input.references : [];
  const references = existingRefs.length > 0 ? existingRefs : [];

  const abstract = buildAbstract({
    title,
    domain,
    problem,
    methodology,
    contributions,
    dataset,
    metrics,
    keywords,
    tone,
    targetLength,
  });

  const existingByHeading = new Map(
    (Array.isArray(input.existingSections) ? input.existingSections : []).map((s) => [s.heading.toLowerCase(), s])
  );

  const sections = headings.map((heading, idx) => {
    const previous = existingByHeading.get(heading.toLowerCase());
    if (previous && previous.locked) {
      return {
        ...previous,
        order: idx,
        wordCount: countWords(previous.content),
      };
    }

    const content = buildSectionContent({
      heading,
      title,
      domain,
      problem,
      methodology,
      contributions,
      dataset,
      metrics,
      keywords,
      tone,
      targetLength,
      references,
    });

    return {
      id: previous?.id || `sec-${slugify(heading)}-${crypto.randomUUID().slice(0, 4)}`,
      heading,
      content,
      order: idx,
      locked: false,
      wordCount: countWords(content),
    };
  });

  return {
    title,
    subtitle,
    domain,
    format,
    status: 'generated',
    abstract,
    keywords,
    authors,
    sections,
    references,
    metadata: {
      problemStatement: problem,
      methodologyNotes: methodology,
      contributions,
      dataset,
      metrics,
      templateKey: metaInput.templateKey || template?.key || 'ieee-conference',
      tone,
      targetLength,
      layout,
      citationStyle: metaInput.citationStyle || format,
      generationCount: Number(metaInput.generationCount || 0) + 1,
      lastGeneratedAt: new Date().toISOString(),
    },
  };
}

export function regenerateSingleSection(paper, sectionId, instruction = '') {
  const idx = (paper.sections || []).findIndex((s) => s.id === sectionId);
  if (idx === -1) return null;
  const target = paper.sections[idx];
  const meta = paper.metadata || {};

  const content = buildSectionContent({
    heading: target.heading,
    title: paper.title,
    domain: paper.domain,
    problem: meta.problemStatement || `addressing open challenges in ${paper.domain}`,
    methodology: meta.methodologyNotes || 'a structured and reproducible research workflow',
    contributions: meta.contributions || [],
    dataset: meta.dataset || '',
    metrics: getDomainMetrics(paper.domain, meta.metrics),
    keywords: paper.keywords || [],
    tone: meta.tone || 'formal-academic',
    targetLength: meta.targetLength || 'standard',
    references: paper.references || [],
    refinement: instruction,
  });

  const updatedSections = paper.sections.map((section, i) =>
    i === idx
      ? {
          ...section,
          content,
          wordCount: countWords(content),
        }
      : section
  );

  return { sections: updatedSections, updatedSection: updatedSections[idx] };
}

export function suggestReferencesForPaper(paper, count = 3) {
  const yearNow = new Date().getFullYear();
  const topic = (paper.keywords && paper.keywords[0]) || paper.domain || 'research methodology';
  const secondary = (paper.keywords && paper.keywords[1]) || 'benchmark evaluation';
  const existingTitles = new Set((paper.references || []).map((r) => r.title.toLowerCase()));

  const candidates = [
    {
      title: `A Survey of Structured Approaches to ${topic.charAt(0).toUpperCase() + topic.slice(1)}`,
      authors: 'Author Surname, A. B. Collaborator',
      venue: `Journal of ${paper.domain} Research (verify venue)`,
      year: yearNow - 1,
      doi: '',
      url: '',
      suggested: true,
    },
    {
      title: `Empirical Benchmarking Protocols for ${secondary.charAt(0).toUpperCase() + secondary.slice(1)}`,
      authors: 'M. Researcher, L. Scholar',
      venue: `Proceedings of the International Conference on ${paper.domain} (verify venue)`,
      year: yearNow - 2,
      doi: '',
      url: '',
      suggested: true,
    },
    {
      title: `Reproducibility and Validity Threats in Automated ${paper.domain} Studies`,
      authors: 'S. Analyst, R. Methodologist',
      venue: 'Transactions on Scientific Reproducibility (verify venue)',
      year: yearNow - 3,
      doi: '',
      url: '',
      suggested: true,
    },
    {
      title: `Foundational Principles for ${paper.title.slice(0, 60)}`,
      authors: 'D. Investigator, P. Lead',
      venue: 'Annual Review of Applied Methods (verify venue)',
      year: yearNow - 4,
      doi: '',
      url: '',
      suggested: true,
    },
  ];

  const added = [];
  for (let i = 0; i < candidates.length && added.length < count; i += 1) {
    const candidate = candidates[i];
    if (existingTitles.has(candidate.title.toLowerCase())) continue;
    added.push({
      id: `ref-${crypto.randomUUID().slice(0, 8)}`,
      key: buildCitationKey(candidate.title, candidate.year, (paper.references || []).length + added.length),
      ...candidate,
    });
  }

  return added;
}
