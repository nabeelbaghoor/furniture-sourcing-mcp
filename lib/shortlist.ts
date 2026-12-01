import { CATALOG, type Category, type Period, type Piece } from "./catalog";
import { compactPiece, itemsPerUnit, normalize, ToolError, usd } from "./format";

export const ROOM_TYPES = ["living_room", "dining_room", "bedroom", "home_office"] as const;
export type RoomType = (typeof ROOM_TYPES)[number];

export interface MustHave {
  category: Category;
  quantity?: number;
  max_width_cm?: number;
  max_depth_cm?: number;
  max_height_cm?: number;
}

export interface BriefInput {
  room_type: RoomType;
  budget_usd: number;
  style?: string;
  period?: Period;
  materials?: string[];
  must_have?: MustHave[];
  in_stock_only?: boolean;
  options_per_category?: number;
}

export const DEFAULT_MUST_HAVE: Record<RoomType, MustHave[]> = {
  living_room: [
    { category: "sofa" },
    { category: "coffee_table" },
    { category: "lounge_chair" },
    { category: "rug" },
    { category: "lamp" },
  ],
  dining_room: [
    { category: "dining_table" },
    { category: "dining_chair", quantity: 4 },
    { category: "sideboard" },
    { category: "lamp" },
  ],
  bedroom: [{ category: "bed" }, { category: "lamp", quantity: 2 }, { category: "rug" }],
  home_office: [{ category: "desk" }, { category: "lounge_chair" }, { category: "lamp" }, { category: "rug" }],
};

// Rough share of a room budget that each category usually takes. Used to rank
// options and to explain the split; the final set is chosen against the total.
const BUDGET_WEIGHT: Record<Category, number> = {
  sofa: 0.35,
  bed: 0.35,
  dining_table: 0.3,
  desk: 0.3,
  dining_chair: 0.25,
  sideboard: 0.2,
  lounge_chair: 0.18,
  rug: 0.15,
  coffee_table: 0.12,
  lamp: 0.06,
};

interface Candidate {
  piece: Piece;
  units: number;
  cost: number;
  score: number;
}

function matchScore(p: Piece, brief: BriefInput): number {
  let s = 0;
  if (brief.style) {
    const want = normalize(brief.style);
    const have = normalize(p.style);
    if (have.includes(want) || want.includes(have)) s += 3;
  }
  if (brief.period && p.period === brief.period) s += 2;
  for (const m of brief.materials ?? []) {
    if (p.materials.some((x) => normalize(x).includes(normalize(m)))) s += 1;
  }
  if (p.stock_status === "in_stock") s += 0.5;
  return s;
}

export function shortlistForBrief(brief: BriefInput) {
  const groups = brief.must_have?.length ? brief.must_have : DEFAULT_MUST_HAVE[brief.room_type];
  const seen = new Set<Category>();
  for (const g of groups) {
    if (seen.has(g.category)) {
      throw new ToolError(
        `must_have lists "${g.category}" twice. Combine them into one entry and use quantity instead.`,
      );
    }
    seen.add(g.category);
  }
  const perGroup = brief.options_per_category ?? 3;
  const notes: string[] = [];
  const weightSum = groups.reduce((s, g) => s + BUDGET_WEIGHT[g.category] * (g.category === "lamp" ? g.quantity ?? 1 : 1), 0);

  const pools = groups.map((g) => {
    const quantity = g.quantity ?? 1;
    const candidates: Candidate[] = CATALOG.filter(
      (p) =>
        p.category === g.category &&
        p.stock_status !== "sold" &&
        (!brief.in_stock_only || p.stock_status === "in_stock") &&
        (g.max_width_cm === undefined || p.dimensions_cm.width <= g.max_width_cm) &&
        (g.max_depth_cm === undefined || p.dimensions_cm.depth <= g.max_depth_cm) &&
        (g.max_height_cm === undefined || p.dimensions_cm.height <= g.max_height_cm),
    )
      .map((piece) => {
        const units = Math.ceil(quantity / itemsPerUnit(piece));
        return { piece, units, cost: units * piece.price.amount, score: matchScore(piece, brief) };
      })
      .sort((a, b) => b.score - a.score || a.cost - b.cost);
    const weight = BUDGET_WEIGHT[g.category] * (g.category === "lamp" ? quantity : 1);
    return { group: { ...g, quantity }, candidates, target: (brief.budget_usd * weight) / weightSum };
  });

  const empty = pools.filter((p) => p.candidates.length === 0);
  for (const e of empty) {
    notes.push(`No available ${e.group.category} fits the size limits${brief.in_stock_only ? " and in_stock_only" : ""}; left out.`);
  }
  const active = pools.filter((p) => p.candidates.length > 0);
  if (active.length === 0) {
    throw new ToolError("Nothing in the catalog fits this brief. Loosen the size limits or set in_stock_only to false.");
  }

  // Exhaustive search over the best-matching few candidates per category plus the
  // two cheapest (so the cheapest possible set is always considered). With at most
  // six categories this stays small, and over-budget branches are pruned early.
  const K = 6;
  const tops = active.map((p) => {
    const cheapest = [...p.candidates].sort((a, b) => a.cost - b.cost).slice(0, 2);
    const merged = [...p.candidates.slice(0, K), ...cheapest];
    return [...new Map(merged.map((c) => [c.piece.id, c])).values()];
  });
  const search: { best: { picks: Candidate[]; score: number; total: number } | null } = { best: null };
  const picks: Candidate[] = [];
  const walk = (i: number, score: number, total: number) => {
    if (total > brief.budget_usd) return; // prune: already over budget
    if (i === tops.length) {
      const b = search.best;
      if (!b || score > b.score || (score === b.score && total < b.total)) {
        search.best = { picks: [...picks], score, total };
      }
      return;
    }
    for (const c of tops[i]) {
      picks.push(c);
      walk(i + 1, score + c.score, total + c.cost);
      picks.pop();
    }
  };
  walk(0, 0, 0);

  // If nothing fits, fall back to the cheapest piece in each category and say so.
  const chosen: { picks: Candidate[]; total: number } =
    search.best ??
    (() => {
      const cheapPicks = active.map((p) => [...p.candidates].sort((a, b) => a.cost - b.cost)[0]);
      return { picks: cheapPicks, total: cheapPicks.reduce((s, c) => s + c.cost, 0) };
    })();

  const withinBudget = chosen.total <= brief.budget_usd;
  if (!withinBudget) {
    const priciest = [...chosen.picks].sort((a, b) => b.cost - a.cost)[0];
    notes.push(
      `Even the cheapest combination costs ${usd(chosen.total)}, ${usd(chosen.total - brief.budget_usd)} over budget. Raise the budget, drop a category, or loosen size limits. The biggest line is ${priciest.piece.category} (${usd(priciest.cost)}).`,
    );
  }

  const line = (c: Candidate) => ({
    ...compactPiece(c.piece),
    ...(c.units !== 1 ? { units: c.units } : {}),
    line_cost_usd: c.cost,
  });

  const groupsOut = active.map((pool, i) => {
    const pick = chosen.picks[i];
    const alternatives = pool.candidates
      .filter((c) => c.piece.id !== pick.piece.id)
      .slice(0, perGroup - 1)
      .map((c) => {
        const newTotal = chosen.total - pick.cost + c.cost;
        return { ...line(c), swap_delta_usd: c.cost - pick.cost, fits_budget_if_swapped: newTotal <= brief.budget_usd };
      });
    return {
      category: pool.group.category,
      quantity: pool.group.quantity,
      suggested_spend_usd: Math.round(pool.target / 10) * 10,
      pick: line(pick),
      alternatives,
    };
  });

  return {
    brief: {
      room_type: brief.room_type,
      budget_usd: brief.budget_usd,
      ...(brief.style ? { style: brief.style } : {}),
      ...(brief.period ? { period: brief.period } : {}),
      ...(brief.materials?.length ? { materials: brief.materials } : {}),
      in_stock_only: brief.in_stock_only ?? false,
      must_have: brief.must_have?.length ? "as given" : `default for ${brief.room_type}`,
    },
    suggested_set: {
      piece_ids: chosen.picks.map((c) => c.piece.id),
      total_usd: chosen.total,
      within_budget: withinBudget,
      [withinBudget ? "remaining_usd" : "over_budget_by_usd"]: Math.abs(brief.budget_usd - chosen.total),
    },
    groups: groupsOut,
    ...(notes.length ? { notes } : {}),
    next_step: "To save this set, call create_project, then add_to_project for each piece_id.",
  };
}
