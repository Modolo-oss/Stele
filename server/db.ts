import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import { mkdirSync } from "fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, "../data");
try {
  mkdirSync(dataDir, { recursive: true });
} catch {}
const dbPath = process.env.SQLITE_PATH || path.join(dataDir, "stele.db");

export const db: InstanceType<typeof Database> = new Database(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS inscriptions (
    id TEXT PRIMARY KEY,
    cid TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    excerpt TEXT NOT NULL,
    location TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'All',
    content_hash TEXT NOT NULL,
    nullifier_hash TEXT NOT NULL,
    author_hash TEXT NOT NULL,
    evidence_paths TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS vouches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    inscription_id TEXT NOT NULL,
    nullifier_hash TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    UNIQUE(inscription_id, nullifier_hash),
    FOREIGN KEY (inscription_id) REFERENCES inscriptions(id)
  );

  CREATE INDEX IF NOT EXISTS idx_inscriptions_created ON inscriptions(created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_inscriptions_category ON inscriptions(category);
`);
