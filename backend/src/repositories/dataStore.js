import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import {
  Paper,
  Template,
  GenerationLog,
  PlagiarismReport,
  connectDatabase,
  disconnectDatabase,
  getConnectionState,
  isDatabaseConnected,
} from '@scholarforge/database';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SEED_DIR = path.resolve(__dirname, '../../../database/seed');

function countWords(text = '') {
  const trimmed = String(text).trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function readSeedFile(filename) {
  const filePath = path.join(SEED_DIR, filename);
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function computeSectionMetrics(sections = [], abstract = '') {
  let totalSectionWords = 0;
  const normalizedSections = sections.map((sec, idx) => {
    const wc = countWords(sec.content);
    totalSectionWords += wc;
    return {
      id: sec.id || `sec-${crypto.randomUUID().slice(0, 8)}`,
      heading: String(sec.heading || `Section ${idx + 1}`).trim(),
      content: String(sec.content || ''),
      order: typeof sec.order === 'number' ? sec.order : idx,
      locked: Boolean(sec.locked),
      wordCount: wc,
    };
  });

  return {
    sections: normalizedSections.sort((a, b) => a.order - b.order),
    totalWordCount: countWords(abstract) + totalSectionWords,
  };
}

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function makeMemoryPaper(payload, existingId = null) {
  const now = new Date().toISOString();
  const { sections, totalWordCount } = computeSectionMetrics(payload.sections || [], payload.abstract || '');
  const id = existingId || crypto.randomUUID().replace(/-/g, '').slice(0, 24);
  return {
    id,
    _id: id,
    title: String(payload.title || 'Untitled Research Paper').trim(),
    subtitle: String(payload.subtitle || '').trim(),
    domain: String(payload.domain || 'Computer Science & AI').trim(),
    format: payload.format || 'IEEE',
    status: payload.status || 'draft',
    abstract: String(payload.abstract || ''),
    keywords: Array.isArray(payload.keywords) ? payload.keywords : [],
    authors: Array.isArray(payload.authors) ? payload.authors : [],
    sections,
    references: Array.isArray(payload.references) ? payload.references : [],
    metadata: {
      problemStatement: '',
      methodologyNotes: '',
      contributions: [],
      dataset: '',
      metrics: [],
      templateKey: 'ieee-conference',
      tone: 'formal-academic',
      targetLength: 'standard',
      layout: 'two-column',
      citationStyle: payload.format || 'IEEE',
      generationCount: 0,
      lastGeneratedAt: null,
      ...(payload.metadata || {}),
    },
    totalWordCount,
    createdAt: payload.createdAt || now,
    updatedAt: now,
  };
}

export class DataStore {
  constructor() {
    this.mode = 'uninitialized';
    this.reason = null;
    this.memoryPapers = new Map();
    this.memoryTemplates = [];
    this.memoryLogs = [];
    this.memoryPlagiarismReports = [];
  }

  seedMemory() {
    this.memoryPapers.clear();
    this.memoryTemplates = readSeedFile('templates.json').map((tpl, idx) => ({
      ...tpl,
      id: `tpl-${idx + 1}`,
      _id: `tpl-${idx + 1}`,
    }));
    const papers = readSeedFile('samplePapers.json');
    for (const raw of papers) {
      const paper = makeMemoryPaper(raw);
      this.memoryPapers.set(paper.id, paper);
    }
    this.memoryLogs = [];
    this.memoryPlagiarismReports = [];
  }

  async ensureMongoSeeded() {
    const templateCount = await Template.countDocuments();
    if (templateCount === 0) {
      const templates = readSeedFile('templates.json');
      await Template.insertMany(templates);
    }
    const paperCount = await Paper.countDocuments();
    if (paperCount === 0) {
      const samplePapers = readSeedFile('samplePapers.json');
      await Paper.create(samplePapers);
    }
  }

  async init({ storageMode = 'auto', allowMemoryFallback = true, mongoUri } = {}) {
    if (storageMode === 'memory') {
      this.mode = 'memory';
      this.reason = 'Configured for in-memory preview mode';
      this.seedMemory();
      console.log('[dataStore] Running in explicit in-memory preview mode (seeded from database/seed)');
      return this.getStatus();
    }

    try {
      await connectDatabase(mongoUri);
      await this.ensureMongoSeeded();
      this.mode = 'mongodb';
      this.reason = null;
      console.log('[dataStore] Using MongoDB via @scholarforge/database models');
      return this.getStatus();
    } catch (err) {
      if (storageMode === 'mongodb' || !allowMemoryFallback) {
        this.mode = 'disconnected';
        this.reason = err.message;
        throw err;
      }
      this.mode = 'memory';
      this.reason = `MongoDB unavailable (${err.message}); using seeded in-memory preview store`;
      this.seedMemory();
      console.warn(`[dataStore] ${this.reason}`);
      return this.getStatus();
    }
  }

  async close() {
    if (this.mode === 'mongodb' || isDatabaseConnected()) {
      await disconnectDatabase();
    }
  }

  getStatus() {
    return {
      mode: this.mode,
      connectionState: this.mode === 'mongodb' ? getConnectionState() : this.mode,
      persistent: this.mode === 'mongodb',
      note: this.reason,
    };
  }

  async listTemplates() {
    if (this.mode === 'mongodb') {
      const docs = await Template.find().sort({ name: 1 });
      return docs.map((d) => d.toJSON());
    }
    return clone(this.memoryTemplates).sort((a, b) => a.name.localeCompare(b.name));
  }

  async getTemplateByKey(key) {
    if (!key) return null;
    if (this.mode === 'mongodb') {
      const doc = await Template.findOne({ key: key.toLowerCase() });
      return doc ? doc.toJSON() : null;
    }
    const found = this.memoryTemplates.find((tpl) => tpl.key === key.toLowerCase());
    return found ? clone(found) : null;
  }

  async listPapers({ search = '', status = '', format = '' } = {}) {
    if (this.mode === 'mongodb') {
      const query = {};
      if (status && status !== 'all') query.status = status;
      if (format && format !== 'all') query.format = format;
      if (search.trim()) {
        const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(escaped, 'i');
        query.$or = [
          { title: regex },
          { abstract: regex },
          { domain: regex },
          { keywords: regex },
        ];
      }
      const docs = await Paper.find(query).sort({ updatedAt: -1 });
      return docs.map((d) => d.toJSON());
    }

    const q = search.trim().toLowerCase();
    return [...this.memoryPapers.values()]
      .filter((paper) => {
        if (status && status !== 'all' && paper.status !== status) return false;
        if (format && format !== 'all' && paper.format !== format) return false;
        if (!q) return true;
        return (
          paper.title.toLowerCase().includes(q) ||
          paper.domain.toLowerCase().includes(q) ||
          paper.abstract.toLowerCase().includes(q) ||
          paper.keywords.some((kw) => kw.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
      .map(clone);
  }

  async getPaperById(id) {
    if (this.mode === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await Paper.findById(id);
      return doc ? doc.toJSON() : null;
    }
    const paper = this.memoryPapers.get(id);
    return paper ? clone(paper) : null;
  }

  async createPaper(payload) {
    const { sections, totalWordCount } = computeSectionMetrics(payload.sections || [], payload.abstract || '');
    const normalized = { ...payload, sections, totalWordCount };

    if (this.mode === 'mongodb') {
      const doc = await Paper.create(normalized);
      return doc.toJSON();
    }

    const paper = makeMemoryPaper(normalized);
    this.memoryPapers.set(paper.id, paper);
    return clone(paper);
  }

  async updatePaper(id, updates) {
    if (this.mode === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await Paper.findById(id);
      if (!doc) return null;

      const allowed = [
        'title',
        'subtitle',
        'domain',
        'format',
        'status',
        'abstract',
        'keywords',
        'authors',
        'sections',
        'references',
      ];
      for (const field of allowed) {
        if (updates[field] !== undefined) {
          doc[field] = updates[field];
        }
      }
      if (updates.metadata && typeof updates.metadata === 'object') {
        doc.metadata = {
          ...(doc.metadata?.toObject ? doc.metadata.toObject() : doc.metadata),
          ...updates.metadata,
        };
      }
      await doc.save();
      return doc.toJSON();
    }

    const existing = this.memoryPapers.get(id);
    if (!existing) return null;

    const merged = {
      ...existing,
      ...updates,
      metadata: {
        ...existing.metadata,
        ...(updates.metadata || {}),
      },
      createdAt: existing.createdAt,
    };
    const updated = makeMemoryPaper(merged, id);
    this.memoryPapers.set(id, updated);
    return clone(updated);
  }

  async deletePaper(id) {
    if (this.mode === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const deleted = await Paper.findByIdAndDelete(id);
      return Boolean(deleted);
    }
    return this.memoryPapers.delete(id);
  }

  async recordGenerationLog(entry) {
    if (this.mode === 'mongodb') {
      const log = await GenerationLog.create(entry);
      return log.toJSON();
    }
    const log = {
      id: `log-${crypto.randomUUID().slice(0, 8)}`,
      ...entry,
      createdAt: new Date().toISOString(),
    };
    this.memoryLogs.unshift(log);
    if (this.memoryLogs.length > 200) this.memoryLogs.length = 200;
    return clone(log);
  }

  async listGenerationLogs(limit = 20) {
    if (this.mode === 'mongodb') {
      const docs = await GenerationLog.find().sort({ createdAt: -1 }).limit(limit);
      return docs.map((d) => d.toJSON());
    }
    return clone(this.memoryLogs.slice(0, limit));
  }

  async getPaperStats() {
    const papers = await this.listPapers();
    const byStatus = { draft: 0, generated: 0, 'in-review': 0, ready: 0 };
    const byFormat = { IEEE: 0, APA: 0, ACM: 0, Springer: 0 };
    let totalWords = 0;
    let totalReferences = 0;

    for (const paper of papers) {
      if (byStatus[paper.status] !== undefined) byStatus[paper.status] += 1;
      if (byFormat[paper.format] !== undefined) byFormat[paper.format] += 1;
      totalWords += Number(paper.totalWordCount || 0);
      totalReferences += Array.isArray(paper.references) ? paper.references.length : 0;
    }

    return {
      totalPapers: papers.length,
      totalWords,
      totalReferences,
      byStatus,
      byFormat,
    };
  }

  async savePlagiarismReport(entry) {
    if (this.mode === 'mongodb') {
      const doc = await PlagiarismReport.create(entry);
      return doc.toJSON();
    }
    const id = crypto.randomUUID().replace(/-/g, '').slice(0, 24);
    const now = new Date().toISOString();
    const report = {
      id,
      _id: id,
      ...entry,
      createdAt: now,
      updatedAt: now,
    };
    this.memoryPlagiarismReports.unshift(report);
    if (this.memoryPlagiarismReports.length > 100) {
      this.memoryPlagiarismReports.length = 100;
    }
    return clone(report);
  }

  async listPlagiarismReports({ paperId = '', limit = 20 } = {}) {
    const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
    if (this.mode === 'mongodb') {
      const query = {};
      if (paperId && mongoose.Types.ObjectId.isValid(paperId)) {
        query.paperId = paperId;
      }
      const docs = await PlagiarismReport.find(query).sort({ createdAt: -1 }).limit(safeLimit);
      return docs.map((d) => d.toJSON());
    }
    return clone(
      this.memoryPlagiarismReports
        .filter((report) => (!paperId ? true : report.paperId === paperId))
        .slice(0, safeLimit)
    );
  }

  async getPlagiarismReportById(id) {
    if (this.mode === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await PlagiarismReport.findById(id);
      return doc ? doc.toJSON() : null;
    }
    const found = this.memoryPlagiarismReports.find((r) => r.id === id);
    return found ? clone(found) : null;
  }

  async deletePlagiarismReport(id) {
    if (this.mode === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(id)) return false;
      const deleted = await PlagiarismReport.findByIdAndDelete(id);
      return Boolean(deleted);
    }
    const idx = this.memoryPlagiarismReports.findIndex((r) => r.id === id);
    if (idx === -1) return false;
    this.memoryPlagiarismReports.splice(idx, 1);
    return true;
  }
}
