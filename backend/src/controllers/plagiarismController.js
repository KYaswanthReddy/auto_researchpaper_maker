import { HttpError } from '../middleware/errorHandler.js';
import { analyzePlagiarism } from '../services/plagiarismService.js';
import { buildPlagiarismReportArtifact } from '../services/plagiarismExport.js';

export function createPlagiarismController(dataStore) {
  return {
    async check(req, res, next) {
      try {
        const startedAt = Date.now();
        const { paperId, text = '', title = 'Custom Text Check', compareText = '', ngramSize = 5 } = req.body || {};

        let paper = null;
        if (paperId) {
          paper = await dataStore.getPaperById(paperId);
          if (!paper) {
            return next(new HttpError(404, 'Research paper not found for plagiarism check.'));
          }
        }

        const libraryPapers = await dataStore.listPapers();
        const analysis = analyzePlagiarism({
          paper,
          text,
          title,
          compareText,
          libraryPapers,
          ngramSize,
        });

        const report = await dataStore.savePlagiarismReport({
          ...analysis,
          paperId: paper?.id || null,
        });

        await dataStore.recordGenerationLog({
          paperId: dataStore.mode === 'mongodb' && paper?.id ? paper.id : null,
          paperTitle: report.paperTitle,
          action: 'plagiarism-check',
          target: `${report.similarityScore}% similarity (${report.riskLevel})`,
          wordCountDelta: 0,
          durationMs: Date.now() - startedAt,
        });

        res.status(201).json({ report });
      } catch (err) {
        next(err);
      }
    },

    async listReports(req, res, next) {
      try {
        const { paperId = '', limit = 20 } = req.query;
        const reports = await dataStore.listPlagiarismReports({
          paperId: String(paperId),
          limit: Number(limit) || 20,
        });
        res.json({ reports, count: reports.length });
      } catch (err) {
        next(err);
      }
    },

    async getReportById(req, res, next) {
      try {
        const report = await dataStore.getPlagiarismReportById(req.params.id);
        if (!report) {
          return next(new HttpError(404, 'Plagiarism report not found.'));
        }
        res.json({ report });
      } catch (err) {
        next(err);
      }
    },

    async deleteReport(req, res, next) {
      try {
        const deleted = await dataStore.deletePlagiarismReport(req.params.id);
        if (!deleted) {
          return next(new HttpError(404, 'Plagiarism report not found.'));
        }
        res.json({ deleted: true, id: req.params.id });
      } catch (err) {
        next(err);
      }
    },

    async exportReport(req, res, next) {
      try {
        const report = await dataStore.getPlagiarismReportById(req.params.id);
        if (!report) {
          return next(new HttpError(404, 'Plagiarism report not found.'));
        }
        const format = String(req.query.format || 'markdown');
        const artifact = buildPlagiarismReportArtifact(report, format);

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
  };
}
