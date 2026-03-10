import { Router } from "express";
import { db } from "../db.js";
import { randomUUID } from "crypto";

const router = Router();

router.get("/", (req, res) => {
  try {
    const { category } = req.query;
    let stmt = db.prepare(`
      SELECT i.*, 
        COALESCE((SELECT COUNT(*) FROM vouches v WHERE v.inscription_id = i.id), 0) as vouches
      FROM inscriptions i
      ORDER BY i.created_at DESC
    `);
    let rows = stmt.all() as any[];
    if (category && category !== "All") {
      rows = rows.filter((r) => r.category === category);
    }
    res.json(rows);
  } catch (err) {
    console.error("List inscriptions error:", err);
    res.status(500).json({ error: "Failed to list inscriptions" });
  }
});

router.post("/", (req, res) => {
  try {
    const {
      cid,
      title,
      excerpt,
      location,
      category,
      contentHash,
      nullifierHash,
      authorHash,
      evidencePaths,
    } = req.body;

    if (!cid || !title || !excerpt || !location || !contentHash || !nullifierHash || !authorHash) {
      return res.status(400).json({
        error: "Missing required fields: cid, title, excerpt, location, contentHash, nullifierHash, authorHash",
      });
    }

    const id = randomUUID();
    const stmt = db.prepare(`
      INSERT INTO inscriptions (id, cid, title, excerpt, location, category, content_hash, nullifier_hash, author_hash, evidence_paths)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      id,
      cid,
      title,
      excerpt || "",
      location,
      category || "All",
      contentHash,
      nullifierHash,
      authorHash,
      evidencePaths ? JSON.stringify(evidencePaths) : null
    );
    res.status(201).json({ id, cid });
  } catch (err) {
    console.error("Create inscription error:", err);
    res.status(500).json({ error: "Failed to create inscription" });
  }
});

router.post("/:id/vouch", (req, res) => {
  try {
    const { id } = req.params;
    const { nullifierHash } = req.body;
    if (!nullifierHash) {
      return res.status(400).json({ error: "nullifierHash required" });
    }
    const stmt = db.prepare(`
      INSERT OR IGNORE INTO vouches (inscription_id, nullifier_hash) VALUES (?, ?)
    `);
    stmt.run(id, nullifierHash);
    const count = db.prepare("SELECT COUNT(*) as c FROM vouches WHERE inscription_id = ?").get(id) as { c: number };
    res.json({ vouches: count.c });
  } catch (err) {
    console.error("Vouch error:", err);
    res.status(500).json({ error: "Failed to vouch" });
  }
});

export { router as inscriptionsRouter };
