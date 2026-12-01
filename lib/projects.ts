// In-memory project storage for the public demo. Projects live in the memory of
// the running server instance, so they disappear on redeploys and cold starts.
// A production version would use a database keyed by the authenticated user.

import { randomBytes } from "node:crypto";
import { PIECES_BY_ID, type Piece } from "./catalog";
import { closestIds, compactPiece, ToolError, usd } from "./format";

export interface ProjectLine {
  piece_id: string;
  room: string;
  quantity: number;
  note?: string;
}

export interface Project {
  id: string;
  name: string;
  client_name?: string;
  budget_usd?: number;
  rooms: string[];
  lines: ProjectLine[];
  created_at: string;
  updated_at: string;
}

const MAX_PROJECTS = 2000;
const MAX_LINES = 80;
const TTL_MS = 7 * 24 * 60 * 60 * 1000;

const g = globalThis as unknown as { __projects?: Map<string, Project> };
const store: Map<string, Project> = (g.__projects ??= new Map());

function prune() {
  const now = Date.now();
  for (const [id, p] of store) {
    if (now - Date.parse(p.updated_at) > TTL_MS) store.delete(id);
  }
  while (store.size >= MAX_PROJECTS) {
    const oldest = store.keys().next().value;
    if (oldest === undefined) break;
    store.delete(oldest);
  }
}

export function getPiece(id: string): Piece {
  const piece = PIECES_BY_ID.get(id.trim().toLowerCase());
  if (piece) return piece;
  const guesses = closestIds(id, PIECES_BY_ID.keys());
  throw new ToolError(
    `Unknown piece id "${id}".${guesses.length ? ` Did you mean ${guesses.join(", ")}?` : ""} Ids look like "sb-101"; get them from search_pieces.`,
  );
}

export function getProject(id: string): Project {
  const project = store.get(id.trim());
  if (project) return project;
  throw new ToolError(
    `Project "${id}" not found. This public demo keeps projects in server memory, so they reset when the server restarts. Call create_project to start a new one.`,
  );
}

function touch(p: Project) {
  p.updated_at = new Date().toISOString();
  // Re-insert so Map order tracks recency for eviction.
  store.delete(p.id);
  store.set(p.id, p);
}

function normalizeRoom(room: string): string {
  return room.trim().replace(/\s+/g, " ");
}

function findRoom(p: Project, room: string): string | undefined {
  const r = normalizeRoom(room).toLowerCase();
  return p.rooms.find((x) => x.toLowerCase() === r);
}

/** Pick the room for a new line: explicit, the only room, or ask. */
function resolveRoomForAdd(p: Project, room: string | undefined, notes: string[]): string {
  if (room && room.trim()) {
    const existing = findRoom(p, room);
    if (existing) return existing;
    const created = normalizeRoom(room);
    p.rooms.push(created);
    notes.push(`Added new room "${created}" to the project.`);
    return created;
  }
  if (p.rooms.length === 1) return p.rooms[0];
  if (p.rooms.length === 0) {
    p.rooms.push("Unassigned");
    return "Unassigned";
  }
  throw new ToolError(`room is required because this project has several rooms: ${p.rooms.join(", ")}.`);
}

/** Find the single line for a piece, using room to disambiguate. */
function findLine(p: Project, pieceId: string, room?: string): ProjectLine {
  const id = pieceId.trim().toLowerCase();
  let lines = p.lines.filter((l) => l.piece_id === id);
  if (room) {
    const r = findRoom(p, room);
    lines = lines.filter((l) => l.room === r);
  }
  if (lines.length === 1) return lines[0];
  if (lines.length === 0) {
    const inProject = [...new Set(p.lines.map((l) => l.piece_id))];
    throw new ToolError(
      `Piece "${pieceId}" is not in project ${p.id}${room ? ` (room "${room}")` : ""}. ${
        inProject.length ? `Pieces in the project: ${inProject.join(", ")}.` : "The project is empty."
      }`,
    );
  }
  throw new ToolError(
    `Piece "${pieceId}" is in more than one room (${lines.map((l) => l.room).join(", ")}). Pass room to choose one.`,
  );
}

export function summarize(p: Project) {
  const lines = p.lines.map((l) => {
    const piece = PIECES_BY_ID.get(l.piece_id)!;
    return { l, piece, total: piece.price.amount * l.quantity };
  });
  const total = lines.reduce((s, x) => s + x.total, 0);

  const byRoom = p.rooms
    .map((room) => {
      const rl = lines.filter((x) => x.l.room === room);
      const byCat = new Map<string, number>();
      for (const x of rl) byCat.set(x.piece.category, (byCat.get(x.piece.category) ?? 0) + x.total);
      return {
        room,
        subtotal_usd: rl.reduce((s, x) => s + x.total, 0),
        by_category_usd: Object.fromEntries(byCat),
        lines: rl.map((x) => ({
          piece_id: x.piece.id,
          title: x.piece.title,
          category: x.piece.category,
          quantity: x.l.quantity,
          unit_price_usd: x.piece.price.amount,
          ...(x.piece.unit !== "each" ? { unit: x.piece.unit } : {}),
          line_total_usd: x.total,
          stock: x.piece.stock_status,
          ...(x.l.note ? { note: x.l.note } : {}),
        })),
      };
    });

  const byCategory = new Map<string, number>();
  for (const x of lines) byCategory.set(x.piece.category, (byCategory.get(x.piece.category) ?? 0) + x.total);

  const warnings: string[] = [];
  const sold = lines.filter((x) => x.piece.stock_status === "sold");
  if (sold.length) warnings.push(`Sold, needs replacing: ${sold.map((x) => x.piece.id).join(", ")}.`);
  const mto = lines.filter((x) => x.piece.lead_time_weeks);
  if (mto.length) {
    const longest = mto.reduce((a, b) => ((a.piece.lead_time_weeks ?? 0) >= (b.piece.lead_time_weeks ?? 0) ? a : b));
    warnings.push(
      `${mto.length} made-to-order line${mto.length === 1 ? "" : "s"}; longest lead time ${longest.piece.lead_time_weeks} weeks (${longest.piece.id}).`,
    );
  }

  const budget =
    p.budget_usd === undefined
      ? { budget_status: "no_budget_set" }
      : total <= p.budget_usd
        ? { budget_usd: p.budget_usd, budget_status: "under_budget", remaining_usd: p.budget_usd - total }
        : { budget_usd: p.budget_usd, budget_status: "over_budget", over_budget_by_usd: total - p.budget_usd };

  return {
    project_id: p.id,
    name: p.name,
    ...(p.client_name ? { client_name: p.client_name } : {}),
    total_usd: total,
    ...budget,
    item_count: p.lines.reduce((s, l) => s + l.quantity, 0),
    by_room: byRoom,
    by_category_usd: Object.fromEntries(byCategory),
    ...(warnings.length ? { warnings } : {}),
  };
}

/** Short status used after every change, so the model always sees the running total. */
function status(p: Project) {
  const total = p.lines.reduce((s, l) => s + PIECES_BY_ID.get(l.piece_id)!.price.amount * l.quantity, 0);
  return {
    project_total_usd: total,
    ...(p.budget_usd === undefined
      ? {}
      : total <= p.budget_usd
        ? { remaining_usd: p.budget_usd - total }
        : { over_budget_by_usd: total - p.budget_usd }),
    line_count: p.lines.length,
  };
}

export function createProject(input: { name: string; budget_usd?: number; rooms?: string[]; client_name?: string }) {
  prune();
  const now = new Date().toISOString();
  const rooms = [...new Map((input.rooms ?? []).map((r) => [normalizeRoom(r).toLowerCase(), normalizeRoom(r)])).values()].filter(Boolean);
  const project: Project = {
    id: `prj_${randomBytes(5).toString("hex")}`,
    name: input.name.trim(),
    ...(input.client_name ? { client_name: input.client_name.trim() } : {}),
    ...(input.budget_usd !== undefined ? { budget_usd: input.budget_usd } : {}),
    rooms,
    lines: [],
    created_at: now,
    updated_at: now,
  };
  store.set(project.id, project);
  return {
    project_id: project.id,
    name: project.name,
    ...(project.budget_usd !== undefined ? { budget_usd: project.budget_usd } : {}),
    rooms: project.rooms,
    note: "Demo storage is in memory. Keep the project_id; projects reset when the server restarts.",
  };
}

export function addToProject(input: { project_id: string; piece_id: string; room?: string; quantity?: number; note?: string }) {
  const p = getProject(input.project_id);
  const piece = getPiece(input.piece_id);
  if (piece.stock_status === "sold") {
    throw new ToolError(
      `${piece.id} (${piece.title}) is sold and cannot be added. Search the same category with search_pieces for an available alternative.`,
    );
  }
  const notes: string[] = [];
  const room = resolveRoomForAdd(p, input.room, notes);
  const qty = input.quantity ?? 1;
  const existing = p.lines.find((l) => l.piece_id === piece.id && l.room === room);
  if (existing) {
    existing.quantity += qty;
    if (input.note) existing.note = input.note;
    notes.push(`${piece.id} was already in ${room}; quantity is now ${existing.quantity}.`);
  } else {
    if (p.lines.length >= MAX_LINES) throw new ToolError(`Projects are limited to ${MAX_LINES} lines in this demo.`);
    p.lines.push({ piece_id: piece.id, room, quantity: qty, ...(input.note ? { note: input.note } : {}) });
  }
  if (piece.stock_status === "made_to_order") {
    notes.push(`${piece.id} is made to order (about ${piece.lead_time_weeks} weeks).`);
  }
  touch(p);
  const line = p.lines.find((l) => l.piece_id === piece.id && l.room === room)!;
  return {
    added: { ...compactPiece(piece), room, quantity: line.quantity, line_total_usd: piece.price.amount * line.quantity },
    ...status(p),
    ...(notes.length ? { notes } : {}),
  };
}

export function removeFromProject(input: { project_id: string; piece_id: string; room?: string; quantity?: number }) {
  const p = getProject(input.project_id);
  const line = findLine(p, input.piece_id, input.room);
  const piece = PIECES_BY_ID.get(line.piece_id)!;
  let removed: number;
  if (input.quantity === undefined || input.quantity >= line.quantity) {
    removed = line.quantity;
    p.lines = p.lines.filter((l) => l !== line);
  } else {
    removed = input.quantity;
    line.quantity -= input.quantity;
  }
  touch(p);
  return {
    removed: { piece_id: piece.id, title: piece.title, room: line.room, quantity_removed: removed, quantity_left: p.lines.includes(line) ? line.quantity : 0 },
    ...status(p),
  };
}

export function swapInProject(input: { project_id: string; current_piece_id: string; new_piece_id: string; room?: string }) {
  const p = getProject(input.project_id);
  const line = findLine(p, input.current_piece_id, input.room);
  const oldPiece = PIECES_BY_ID.get(line.piece_id)!;
  const newPiece = getPiece(input.new_piece_id);
  if (newPiece.id === oldPiece.id) throw new ToolError("current_piece_id and new_piece_id are the same piece.");
  if (newPiece.stock_status === "sold") {
    throw new ToolError(`${newPiece.id} is sold and cannot be swapped in. Pick an available piece.`);
  }
  const notes: string[] = [];
  if (newPiece.category !== oldPiece.category) {
    notes.push(`Category changed from ${oldPiece.category} to ${newPiece.category}.`);
  }
  if (newPiece.unit !== oldPiece.unit) {
    notes.push(`Pricing unit changed from "${oldPiece.unit}" to "${newPiece.unit}". Check the quantity (${line.quantity}).`);
  }
  if (newPiece.stock_status === "made_to_order") notes.push(`${newPiece.id} is made to order (about ${newPiece.lead_time_weeks} weeks).`);

  const merge = p.lines.find((l) => l !== line && l.piece_id === newPiece.id && l.room === line.room);
  if (merge) {
    merge.quantity += line.quantity;
    p.lines = p.lines.filter((l) => l !== line);
    notes.push(`${newPiece.id} was already in ${line.room}; quantities merged.`);
  } else {
    line.piece_id = newPiece.id;
  }
  touch(p);
  const delta = (newPiece.price.amount - oldPiece.price.amount) * line.quantity;
  return {
    swapped: {
      room: line.room,
      quantity: line.quantity,
      removed: { id: oldPiece.id, title: oldPiece.title, price_usd: oldPiece.price.amount },
      added: compactPiece(newPiece),
      price_change_usd: delta,
    },
    ...status(p),
    ...(notes.length ? { notes } : {}),
  };
}

export function comparePieces(ids: string[]) {
  const unique = [...new Set(ids.map((i) => i.trim().toLowerCase()))];
  if (unique.length < 2) throw new ToolError("compare_pieces needs at least two different piece ids.");
  const pieces = unique.map(getPiece);

  const rows: [string, (p: Piece) => string | number][] = [
    ["category", (p) => p.category],
    ["price_usd", (p) => p.price.amount],
    ["unit", (p) => p.unit],
    ["width_cm", (p) => p.dimensions_cm.width],
    ["depth_cm", (p) => p.dimensions_cm.depth],
    ["height_cm", (p) => p.dimensions_cm.height],
    ["materials", (p) => p.materials.join(", ")],
    ["style", (p) => p.style],
    ["period", (p) => `${p.period}${p.circa ? ` (${p.circa})` : ""}`],
    ["maker", (p) => p.maker],
    ["stock", (p) => (p.lead_time_weeks ? `${p.stock_status}, ${p.lead_time_weeks} wk` : p.stock_status)],
    ["location", (p) => p.location],
  ];
  const table = Object.fromEntries(rows.map(([name, get]) => [name, pieces.map(get)]));
  const same = rows.filter(([name]) => new Set(table[name]).size === 1).map(([name]) => name);

  const by = (f: (p: Piece) => number, pick: (a: number, b: number) => boolean) =>
    pieces.reduce((a, b) => (pick(f(b), f(a)) ? b : a));
  const cheapest = by((p) => p.price.amount, (a, b) => a < b);
  const priciest = by((p) => p.price.amount, (a, b) => a > b);
  const smallest = by((p) => p.dimensions_cm.width * p.dimensions_cm.depth, (a, b) => a < b);
  const highlights = [
    `Cheapest: ${cheapest.id} at ${usd(cheapest.price.amount)}; most expensive: ${priciest.id} at ${usd(priciest.price.amount)} (difference ${usd(priciest.price.amount - cheapest.price.amount)}).`,
    `Smallest footprint: ${smallest.id} (${smallest.dimensions_cm.width} x ${smallest.dimensions_cm.depth} cm).`,
  ];
  const notReady = pieces.filter((p) => p.stock_status !== "in_stock");
  if (notReady.length) {
    highlights.push(
      `Not ready to ship: ${notReady.map((p) => `${p.id} (${p.stock_status}${p.lead_time_weeks ? `, ${p.lead_time_weeks} wk` : ""})`).join(", ")}.`,
    );
  }
  if (same.length) highlights.push(`Same for all: ${same.join(", ")}.`);

  return {
    columns: pieces.map((p) => `${p.id}: ${p.title}`),
    table,
    highlights,
  };
}

export function projectCostSummary(projectId: string) {
  return summarize(getProject(projectId));
}
