import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { Paper } from '../models/Paper.js';
import { Template } from '../models/Template.js';
import { GenerationLog } from '../models/GenerationLog.js';
import { PlagiarismReport } from '../models/PlagiarismReport.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const paperValidator = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../schemas/paper.schema.json'), 'utf8')
);
const plagiarismValidator = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../schemas/plagiarismReport.schema.json'), 'utf8')
);

async function upsertCollectionValidator(db, name, validator) {
  const collections = await db.listCollections({ name }).toArray();
  if (collections.length === 0) {
    await db.createCollection(name, { validator, validationLevel: 'moderate' });
    console.log(`[migrate] Created "${name}" collection with $jsonSchema validator`);
  } else {
    await db.command({
      collMod: name,
      validator,
      validationLevel: 'moderate',
    });
    console.log(`[migrate] Updated "$jsonSchema" validator on "${name}" collection`);
  }
}

async function runMigration() {
  await connectDatabase();

  const db = mongoose.connection.db;
  await upsertCollectionValidator(db, 'papers', paperValidator);
  await upsertCollectionValidator(db, 'plagiarism_reports', plagiarismValidator);

  await Promise.all([
    Paper.syncIndexes(),
    Template.syncIndexes(),
    GenerationLog.syncIndexes(),
    PlagiarismReport.syncIndexes(),
  ]);
  console.log('[migrate] Synced indexes for papers, templates, generation_logs, and plagiarism_reports');
}

runMigration()
  .catch((err) => {
    console.error('[migrate] Failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
