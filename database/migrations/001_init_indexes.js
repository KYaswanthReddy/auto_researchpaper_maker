import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { Paper } from '../models/Paper.js';
import { Template } from '../models/Template.js';
import { GenerationLog } from '../models/GenerationLog.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const paperValidator = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../schemas/paper.schema.json'), 'utf8')
);

async function runMigration() {
  await connectDatabase();

  const db = mongoose.connection.db;
  const collections = await db.listCollections({ name: 'papers' }).toArray();

  if (collections.length === 0) {
    await db.createCollection('papers', { validator: paperValidator, validationLevel: 'moderate' });
    console.log('[migrate] Created "papers" collection with $jsonSchema validator');
  } else {
    await db.command({
      collMod: 'papers',
      validator: paperValidator,
      validationLevel: 'moderate',
    });
    console.log('[migrate] Updated "$jsonSchema" validator on "papers" collection');
  }

  await Promise.all([Paper.syncIndexes(), Template.syncIndexes(), GenerationLog.syncIndexes()]);
  console.log('[migrate] Synced indexes for papers, templates, and generation_logs');
}

runMigration()
  .catch((err) => {
    console.error('[migrate] Failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
