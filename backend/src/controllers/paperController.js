import { HttpError } from '../middleware/errorHandler.js';
import { normalizeStringList } from '../middleware/validatePaper.js';
import {
  generatePaperDraft,
  regenerateSingleSection,
  suggestReferencesForPaper,
} from '../services/paperGenerator.js';
import { buildExportArtifact } from '../services/exportService.js';

export function createPaperController(dataStore) {
  return {
    async list(req, res, next) {
      try {
        const { search = '', status = '', format = '' } = req.query;
        const papers = await dataStore.listPapers({
          search: String(search),
          status: String(status),
          format: String(format),
        });
        res.json({ papers, count: papers.length });
      } catch (err) {
        next(err);
      }
    },

    async getById(req, res, next) {
      try {
        const paper = await dataStore.getPaperById(req.params.id);
        if (!paper) return next(new HttpError(404, 'Research paper not found.'));
        res.json({ paper });
      } catch (err) {
        next(err);
      }
    },

    async create(req, res, next) {
      try {
        const body = req.body || {};
        const paper = await dataStore.createPaper({
          title: body.title || 'Untitled Research Paper',
          subtitle: body.subtitle || '',
          domain: body.domain || 'Computer Science & AI',
          format: body.format || 'IEEE',
          status: body.status || 'draft',
          abstract: body.abstract || '',
          keywords: normalizeStringList(body.keywords),
          authors: Array.isArray(body.authors) ? body.authors : [],
          sections: Array.isArray(body.sections) ? body.sections : [],
          references: Array.isArray(body.references) ? body.references : [],
          metadata: body.metadata || {},
        });
        res.status(201).json({ paper });
      } catch (err) {
        next(err);
      }
    },

    async update(req, res, next) {
      try {
        const body = { ...req.body };
        if (body.keywords !== undefined) {
          body.keywords = normalizeStringList(body.keywords);
        }
        const paper = await dataStore.updatePaper(req.params.id, body);
        if (!paper) return next(new HttpError(404, 'Research paper not found.'));
        res.json({ paper });
      } catch (err) {
        next(err);
      }
    },

    async remove(req, res, next) {
      try {
        const deleted = await dataStore.deletePaper(req.params.id);
        if (!deleted) return next(new HttpError(404, 'Research paper not found.'));
        res.json({ deleted: true, id: req.params.id });
      } catch (err) {
        next(err);
      }
    },

    async generate(req, res, next) {
      try {
        const startedAt = Date.now();
        const body = req.body || {};
        const templateKey = body.metadata?.templateKey || body.templateKey || null;
        const template = templateKey ? await dataStore.getTemplateByKey(templateKey) : null;

        let existing = null;
        if (body.paperId) {
          existing = await dataStore.getPaperById(body.paperId);
        }

        const draftPayload = generatePaperDraft(
          {
            ...body,
            keywords: normalizeStringList(body.keywords),
            existingSections: existing?.sections || body.sections || [],
            references: existing?.references || body.references || [],
            metadata: {
              ...(existing?.metadata || {}),
              ...(body.metadata || {}),
              contributions: normalizeStringList(body.metadata?.contributions ?? body.contributions),
              metrics: normalizeStringList(body.metadata?.metrics ?? body.metrics),
              generationCount: existing?.metadata?.generationCount || 0,
            },
          },
          template
        );

        const paper = existing
          ? await dataStore.updatePaper(existing.id, draftPayload)
          : await dataStore.createPaper(draftPayload);

        await dataStore.recordGenerationLog({
          paperId: dataStore.mode === 'mongodb' ? paper.id : null,
          paperTitle: paper.title,
          action: 'generate-paper',
          target: paper.format,
          wordCountDelta: paper.totalWordCount - (existing?.totalWordCount || 0),
          durationMs: Date.now() - startedAt,
        });

        res.status(existing ? 200 : 201).json({ paper });
      } catch (err) {
        next(err);
      }
    },

    async regenerateSection(req, res, next) {
      try {
        const startedAt = Date.now();
        const paper = await dataStore.getPaperById(req.params.id);
        if (!paper) return next(new HttpError(404, 'Research paper not found.'));

        const result = regenerateSingleSection(paper, req.params.sectionId, req.body?.instruction || '');
        if (!result) return next(new HttpError(404, 'Section not found on this paper.'));

        const updated = await dataStore.updatePaper(paper.id, {
          sections: result.sections,
          metadata: {
            ...(paper.metadata || {}),
            generationCount: (paper.metadata?.generationCount || 0) + 1,
            lastGeneratedAt: new Date().toISOString(),
          },
        });

        await dataStore.recordGenerationLog({
          paperId: dataStore.mode === 'mongodb' ? updated.id : null,
          paperTitle: updated.title,
          action: 'regenerate-section',
          target: result.updatedSection.heading,
          wordCountDelta: updated.totalWordCount - paper.totalWordCount,
          durationMs: Date.now() - startedAt,
        });

        res.json({ paper: updated, section: result.updatedSection });
      } catch (err) {
        next(err);
      }
    },

    async suggestReferences(req, res, next) {
      try {
        const paper = await dataStore.getPaperById(req.params.id);
        if (!paper) return next(new HttpError(404, 'Research paper not found.'));

        const count = Math.min(Math.max(Number(req.body?.count) || 3, 1), 6);
        const suggested = suggestReferencesForPaper(paper, count);
        const updated = await dataStore.updatePaper(paper.id, {
          references: [...(paper.references || []), ...suggested],
        });

        await dataStore.recordGenerationLog({
          paperId: dataStore.mode === 'mongodb' ? updated.id : null,
          paperTitle: updated.title,
          action: 'suggest-references',
          target: `${suggested.length} suggested`,
          wordCountDelta: 0,
          durationMs: 1,
        });

        res.json({ paper: updated, added: suggested });
      } catch (err) {
        next(err);
      }
    },

    async exportPaper(req, res, next) {
      try {
        const paper = await dataStore.getPaperById(req.params.id);
        if (!paper) return next(new HttpError(404, 'Research paper not found.'));

        const format = String(req.query.format || 'markdown');
        const artifact = buildExportArtifact(paper, format);

        await dataStore.recordGenerationLog({
          paperId: dataStore.mode === 'mongodb' ? paper.id : null,
          paperTitle: paper.title,
          action: 'export',
          target: format,
          wordCountDelta: 0,
          durationMs: 1,
        });

        if (req.query.download === 'true') {
          res.setHeader('Content-Type', artifact.mimeType);
          res.setHeader('Content-Disposition', `attachment; filename="${artifact.filename}"`);
          return res.send(artifact.content);
        }

        res.json(artifact);
      } catch (err) {
        next(err);
      }
    },

    async listLogs(_req, res, next) {
      try {
        const logs = await dataStore.listGenerationLogs(25);
        res.json({ logs });
      } catch (err) {
        next(err);
      }
    },

    async getStats(_req, res, next) {
      try {
        const stats = await dataStore.getPaperStats();
        res.json({ stats });
      } catch (err) {
        next(err);
      }
    },
  };
}
