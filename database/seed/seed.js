import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { Paper } from '../models/Paper.js';
import { Template } from '../models/Template.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function readJson(relativePath) {
  return JSON.parse(fs.readFileSync(path.join(__dirname, relativePath), 'utf8'));
}

async function seedDatabase() {
  await connectDatabase();

  const templates = readJson('./templates.json');
  const samplePapers = readJson('./samplePapers.json');

  let templateUpserts = 0;
  for (const tpl of templates) {
    await Template.findOneAndUpdate({ key: tpl.key }, { $set: tpl }, { upsert: true, new: true });
    templateUpserts += 1;
  }

  let paperInserts = 0;
  for (const paper of samplePapers) {
    const existing = await Paper.findOne({ title: paper.title });
    if (!existing) {
      await Paper.create(paper);
      paperInserts += 1;
    }
  }

  console.log(`[seed] Synced ${templateUpserts} templates and inserted ${paperInserts} new sample papers`);
}

seedDatabase()
  .catch((err) => {
    console.error('[seed] Failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
