import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import { Board, PortfolioItem, VaultReference, slugify } from "./types";

interface LocalDatabase {
  boards: Board[];
  references: VaultReference[];
  portfolio?: PortfolioItem[];
}

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "local-vault.json");

function createSeedDatabase(): LocalDatabase {
  const now = Date.now();
  const ts = (offsetMinutes: number) =>
    new Date(now - offsetMinutes * 60_000).toISOString();

  const boardEditorial: Board = {
    id: "board-editorial-motion",
    name: "Editorial Motion",
    slug: "editorial-motion",
    description: "Light & shadow storytelling, serif + bold sans pairings, and decisive cuts.",
    created_at: ts(600),
  };

  const boardCutouts: Board = {
    id: "board-3d-cutouts",
    name: "3D Props & Cutouts",
    slug: "3d-props-cutouts",
    description: "Isolated photorealistic props with soft natural drop shadows.",
    created_at: ts(580),
  };

  const boardTypo: Board = {
    id: "board-type-collage",
    name: "Type & Collage",
    slug: "type-collage",
    description: "Kinetic typography, archival prints, and tactile film grain.",
    created_at: ts(560),
  };

  const references: VaultReference[] = [
    {
      id: "seed-ref-01",
      title: "Editorial Grid Cutout",
      category: "motion",
      media_type: "video",
      source_type: "seed",
      media_url: "/seed/ref-01-editorial-grid-cutout.mp4",
      thumbnail_url: null,
      source_url: null,
      source_domain: "local / references",
      board_id: boardEditorial.id,
      tags: ["grid", "cutout", "shadow", "paper"],
      notes: "Warm paper grid, diagonal guide lines, realistic object cutouts & cast shadows.",
      aspect_ratio: 9 / 16,
      file_name: "ref-01-editorial-grid-cutout.mp4",
      mime_type: "video/mp4",
      created_at: ts(10),
    },
    {
      id: "seed-icon-02",
      title: "Brass Pocket Watch Cutout",
      category: "graphic-design",
      media_type: "image",
      source_type: "seed",
      media_url: "/seed/icon-02-pocket-watch.png",
      thumbnail_url: "/seed/icon-02-pocket-watch.png",
      source_url: null,
      source_domain: "local / icons",
      board_id: boardCutouts.id,
      tags: ["cutout", "3d", "watch", "prop"],
      notes: "Isolated prop asset ready for diagonal entry with soft directional drop shadow.",
      aspect_ratio: 1,
      file_name: "icon-02-pocket-watch.png",
      mime_type: "image/png",
      created_at: ts(22),
    },
    {
      id: "seed-ref-07",
      title: "Editorial Shadow Depth",
      category: "motion",
      media_type: "video",
      source_type: "seed",
      media_url: "/seed/ref-07-editorial-shadow-depth.mp4",
      thumbnail_url: null,
      source_url: null,
      source_domain: "local / references",
      board_id: boardEditorial.id,
      tags: ["sunlight", "watermark", "serif", "polarity-flip"],
      notes: "Sunlight shadows, giant condensed watermarks, serif+sans pairing, light → dark → light arc.",
      aspect_ratio: 9 / 16,
      file_name: "ref-07-editorial-shadow-depth.mp4",
      mime_type: "video/mp4",
      created_at: ts(35),
    },
    {
      id: "seed-ref-02",
      title: "Kinetic Typo Monochrome",
      category: "motion",
      media_type: "video",
      source_type: "seed",
      media_url: "/seed/ref-02-kinetic-typo-mono.mp4",
      thumbnail_url: null,
      source_url: null,
      source_domain: "local / references",
      board_id: boardTypo.id,
      tags: ["kinetic", "mono", "typography", "pills"],
      notes: "Stark B&W kinetic typography, cutout prop-as-letter swaps, black tag pills.",
      aspect_ratio: 9 / 16,
      file_name: "ref-02-kinetic-typo-mono.mp4",
      mime_type: "video/mp4",
      created_at: ts(48),
    },
    {
      id: "seed-icon-01",
      title: "Padlock Object Cutout",
      category: "photo",
      media_type: "image",
      source_type: "seed",
      media_url: "/seed/icon-01-padlock.png",
      thumbnail_url: "/seed/icon-01-padlock.png",
      source_url: null,
      source_domain: "local / icons",
      board_id: boardCutouts.id,
      tags: ["cutout", "padlock", "metal", "object"],
      notes: "Clean isolated metallic object for high-contrast editorial compositions.",
      aspect_ratio: 1,
      file_name: "icon-01-padlock.png",
      mime_type: "image/png",
      created_at: ts(60),
    },
    {
      id: "seed-ref-03",
      title: "Documentary Light → Dark Flip",
      category: "video",
      media_type: "video",
      source_type: "seed",
      media_url: "/seed/ref-03-documentary-light-dark.mp4",
      thumbnail_url: null,
      source_url: null,
      source_domain: "local / references",
      board_id: boardEditorial.id,
      tags: ["documentary", "highlighter", "obsidian", "vector"],
      notes: "Archival print macro + yellow highlighter transitioning into dark obsidian glowing vector lines.",
      aspect_ratio: 9 / 16,
      file_name: "ref-03-documentary-light-dark.mp4",
      mime_type: "video/mp4",
      created_at: ts(75),
    },
    {
      id: "seed-ref-04",
      title: "Minimal White Gold Glow",
      category: "motion",
      media_type: "video",
      source_type: "seed",
      media_url: "/seed/ref-04-minimal-white-gold-glow.mp4",
      thumbnail_url: null,
      source_url: null,
      source_domain: "local / references",
      board_id: boardEditorial.id,
      tags: ["minimal", "white", "gold", "whip-blur"],
      notes: "Pure white minimalism, warm gold glow & hand-drawn circle, whip-blur transitions.",
      aspect_ratio: 9 / 16,
      file_name: "ref-04-minimal-white-gold-glow.mp4",
      mime_type: "video/mp4",
      created_at: ts(90),
    },
    {
      id: "seed-icon-03",
      title: "Compass Prop Cutout",
      category: "graphic-design",
      media_type: "image",
      source_type: "seed",
      media_url: "/seed/icon-03-compass.png",
      thumbnail_url: "/seed/icon-03-compass.png",
      source_url: null,
      source_domain: "local / icons",
      board_id: boardCutouts.id,
      tags: ["compass", "prop", "direction", "cutout"],
      notes: "Hero cutout icon for framing direction, strategy, or navigation narratives.",
      aspect_ratio: 1,
      file_name: "icon-03-compass.png",
      mime_type: "image/png",
      created_at: ts(110),
    },
    {
      id: "seed-ref-05",
      title: "Grid Cursor & 3D Cutout",
      category: "motion",
      media_type: "video",
      source_type: "seed",
      media_url: "/seed/ref-05-grid-cursor-3d-cutout.mp4",
      thumbnail_url: null,
      source_url: null,
      source_domain: "local / references",
      board_id: boardCutouts.id,
      tags: ["figma", "cursor", "panel-wipe", "3d"],
      notes: "Drafting grid, Figma dashed selection box + cursor, bold black panel wipes, 3D props.",
      aspect_ratio: 9 / 16,
      file_name: "ref-05-grid-cursor-3d-cutout.mp4",
      mime_type: "video/mp4",
      created_at: ts(125),
    },
    {
      id: "seed-ref-06",
      title: "Collage Film Brand Cut",
      category: "video",
      media_type: "video",
      source_type: "seed",
      media_url: "/seed/ref-06-collage-film-brand.mp4",
      thumbnail_url: null,
      source_url: null,
      source_domain: "local / references",
      board_id: boardTypo.id,
      tags: ["collage", "polaroid", "grain", "twos"],
      notes: "Archival Polaroid/kraft collage on twos, gritty dark film grain & sharp logo cut.",
      aspect_ratio: 9 / 16,
      file_name: "ref-06-collage-film-brand.mp4",
      mime_type: "video/mp4",
      created_at: ts(140),
    },
  ];

  return {
    boards: [boardEditorial, boardCutouts, boardTypo],
    references,
  };
}

async function readDb(): Promise<LocalDatabase> {
  try {
    const raw = await fs.readFile(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw) as LocalDatabase;
    return {
      boards: Array.isArray(parsed.boards) ? parsed.boards : [],
      references: Array.isArray(parsed.references) ? parsed.references : [],
      portfolio: Array.isArray(parsed.portfolio) ? parsed.portfolio : [],
    };
  } catch {
    const seed = createSeedDatabase();
    try {
      await writeDb(seed);
    } catch {
      // Ignore write failures on read-only serverless filesystems (e.g. Vercel)
    }
    return seed;
  }
}

async function writeDb(db: LocalDatabase): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
}

export async function localListBoards(): Promise<Board[]> {
  const db = await readDb();
  return db.boards.sort((a, b) => a.name.localeCompare(b.name));
}

export async function localCreateBoard(input: {
  name: string;
  description?: string;
}): Promise<Board> {
  const db = await readDb();
  const baseSlug = slugify(input.name) || "board";
  let slug = baseSlug;
  let counter = 2;
  while (db.boards.some((b) => b.slug === slug)) {
    slug = `${baseSlug}-${counter++}`;
  }
  const board: Board = {
    id: crypto.randomUUID(),
    name: input.name.trim(),
    slug,
    description: (input.description || "").trim(),
    created_at: new Date().toISOString(),
  };
  db.boards.push(board);
  await writeDb(db);
  return board;
}

export async function localDeleteBoard(id: string): Promise<void> {
  const db = await readDb();
  db.boards = db.boards.filter((b) => b.id !== id);
  db.references = db.references.map((r) =>
    r.board_id === id ? { ...r, board_id: null } : r
  );
  await writeDb(db);
}

export async function localListReferences(filters?: {
  category?: string;
  boardId?: string;
  tag?: string;
  q?: string;
}): Promise<VaultReference[]> {
  const db = await readDb();
  let items = [...db.references];

  if (filters?.category && filters.category !== "all") {
    items = items.filter((r) => r.category === filters.category);
  }
  if (filters?.boardId && filters.boardId !== "all") {
    items = items.filter((r) => r.board_id === filters.boardId);
  }
  if (filters?.tag) {
    const t = filters.tag.toLowerCase();
    items = items.filter((r) => r.tags.some((x) => x.toLowerCase() === t));
  }
  if (filters?.q) {
    const q = filters.q.toLowerCase().trim();
    if (q) {
      items = items.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.notes.toLowerCase().includes(q) ||
          (r.source_domain || "").toLowerCase().includes(q) ||
          r.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
  }

  return items.sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export async function localCreateReference(
  input: Omit<VaultReference, "id" | "created_at">
): Promise<VaultReference> {
  const db = await readDb();
  const item: VaultReference = {
    ...input,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  };
  db.references.unshift(item);
  await writeDb(db);
  return item;
}

export async function localUpdateReference(
  id: string,
  patch: Partial<Omit<VaultReference, "id" | "created_at">>
): Promise<VaultReference | null> {
  const db = await readDb();
  const idx = db.references.findIndex((r) => r.id === id);
  if (idx === -1) return null;
  db.references[idx] = { ...db.references[idx], ...patch };
  await writeDb(db);
  return db.references[idx];
}

export async function localDeleteReference(id: string): Promise<boolean> {
  const db = await readDb();
  const before = db.references.length;
  db.references = db.references.filter((r) => r.id !== id);
  if (db.references.length === before) return false;
  await writeDb(db);
  return true;
}

export async function localBulkUpdateReferences(
  ids: string[],
  patch: {
    board_id?: string | null;
    category?: VaultReference["category"];
    add_tags?: string[];
  }
): Promise<VaultReference[]> {
  const db = await readDb();
  const idSet = new Set(ids);
  const updated: VaultReference[] = [];

  db.references = db.references.map((item) => {
    if (!idSet.has(item.id)) return item;
    const next: VaultReference = { ...item };
    if ("board_id" in patch) {
      next.board_id = patch.board_id ?? null;
    }
    if (patch.category) {
      next.category = patch.category;
    }
    if (patch.add_tags && patch.add_tags.length > 0) {
      const merged = new Set([...item.tags, ...patch.add_tags]);
      next.tags = Array.from(merged).slice(0, 25);
    }
    updated.push(next);
    return next;
  });

  await writeDb(db);
  return updated;
}

export async function localBulkDeleteReferences(ids: string[]): Promise<number> {
  const db = await readDb();
  const idSet = new Set(ids);
  const before = db.references.length;
  db.references = db.references.filter((r) => !idSet.has(r.id));
  const deletedCount = before - db.references.length;
  if (deletedCount > 0) {
    await writeDb(db);
  }
  return deletedCount;
}

function createSeedPortfolio(): PortfolioItem[] {
  return [
    {
      id: "portfolio-seed-satyourday-reel",
      title: "Reel by satyourday.io",
      category: "motion-video",
      media_type: "video",
      media_url: "/uploads/ig-DYAJaqCR6dd.mp4",
      thumbnail_url: null,
      source_url: "https://www.instagram.com/reel/DYAJaqCR6dd/",
      notes: "Karya video pendek pilihan dari @satyourday.io.",
      created_at: new Date().toISOString(),
    },
  ];
}

export async function localListPortfolio(): Promise<PortfolioItem[]> {
  const db = await readDb();
  if (!db.portfolio || db.portfolio.length === 0) {
    db.portfolio = createSeedPortfolio();
    await writeDb(db);
  }
  return [...db.portfolio].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export async function localCreatePortfolio(
  input: Omit<PortfolioItem, "id" | "created_at">
): Promise<PortfolioItem> {
  const db = await readDb();
  if (!Array.isArray(db.portfolio)) db.portfolio = [];
  const item: PortfolioItem = {
    ...input,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  };
  db.portfolio.unshift(item);
  await writeDb(db);
  return item;
}

export async function localUpdatePortfolio(
  id: string,
  patch: Partial<Omit<PortfolioItem, "id" | "created_at">>
): Promise<PortfolioItem | null> {
  const db = await readDb();
  if (!Array.isArray(db.portfolio)) return null;
  const idx = db.portfolio.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  db.portfolio[idx] = { ...db.portfolio[idx], ...patch };
  await writeDb(db);
  return db.portfolio[idx];
}

export async function localDeletePortfolio(id: string): Promise<boolean> {
  const db = await readDb();
  if (!Array.isArray(db.portfolio)) return false;
  const before = db.portfolio.length;
  db.portfolio = db.portfolio.filter((p) => p.id !== id);
  if (db.portfolio.length === before) return false;
  await writeDb(db);
  return true;
}
