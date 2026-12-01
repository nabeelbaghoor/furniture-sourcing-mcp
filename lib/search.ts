import {
  CATALOG,
  KNOWN_STYLES,
  type Category,
  type Period,
  type Piece,
  type StockStatus,
} from "./catalog";
import { compactPiece, normalize, ToolError } from "./format";

export type SortOrder = "relevance" | "price_asc" | "price_desc" | "newest";

export interface SearchInput {
  query?: string;
  category?: Category;
  materials?: string[];
  style?: string;
  period?: Period;
  maker?: string;
  location?: string;
  stock_status?: StockStatus[];
  min_width_cm?: number;
  max_width_cm?: number;
  min_depth_cm?: number;
  max_depth_cm?: number;
  min_height_cm?: number;
  max_height_cm?: number;
  min_price?: number;
  max_price?: number;
  sort?: SortOrder;
  limit?: number;
  cursor?: string;
}

export const DEFAULT_STOCK: StockStatus[] = ["in_stock", "made_to_order"];
export const DEFAULT_LIMIT = 8;
export const MAX_LIMIT = 25;

// Words that carry no meaning for matching, plus words the model should express
// as structured filters instead (prices and sizes).
const STOPWORDS = new Set(
  "a an and the for with in of on to me my i we our find need want show looking some any please under over below above less more than around about cm mm inch inches in wide deep tall high long usd dollars dollar budget price cheap cheaper expensive piece pieces furniture".split(
    " ",
  ),
);

const SYNONYMS: Record<string, string[]> = {
  credenza: ["sideboard", "credenza"],
  buffet: ["sideboard", "buffet"],
  console: ["sideboard", "console"],
  couch: ["sofa"],
  settee: ["sofa"],
  armchair: ["lounge chair", "armchair"],
  carpet: ["rug"],
  light: ["lamp", "light"],
  lighting: ["lamp", "light"],
  pendant: ["pendant", "lamp"],
  midcentury: ["mid-century"],
  mcm: ["mid-century"],
  danish: ["danish", "denmark", "copenhagen"],
  italian: ["italian", "italy", "milan"],
  french: ["french", "france", "paris"],
  vintage: ["mid-century", "antique", "art deco", "late 20th century", "c. 1"],
};

const COUNTRY_NAMES: Record<string, string> = {
  US: "united states usa america",
  DK: "denmark",
  FR: "france",
  IT: "italy",
  UK: "united kingdom england britain",
};

function stem(token: string): string {
  if (token.length > 4 && token.endsWith("ies")) return token.slice(0, -3) + "y";
  if (token.length > 3 && token.endsWith("es") && /(ch|sh|x)es$/.test(token)) return token.slice(0, -2);
  if (token.length > 3 && token.endsWith("s") && !token.endsWith("ss")) return token.slice(0, -1);
  return token;
}

interface QueryParse {
  terms: string[][]; // each term is a list of alternatives; every term must match
  ignored: string[];
}

export function parseQuery(query: string): QueryParse {
  const ignored: string[] = [];
  const terms: string[][] = [];
  for (const raw of normalize(query).split(/[^a-z0-9]+/).filter(Boolean)) {
    if (/^\d/.test(raw)) {
      ignored.push(raw);
      continue;
    }
    if (STOPWORDS.has(raw)) continue;
    const token = stem(raw);
    terms.push(SYNONYMS[raw] ?? SYNONYMS[token] ?? [token]);
  }
  return { terms, ignored };
}

interface Haystack {
  title: string;
  category: string;
  maker: string;
  materials: string;
  style: string;
  rest: string;
}

const HAYSTACKS = new Map<string, Haystack>(
  CATALOG.map((p) => [
    p.id,
    {
      title: normalize(p.title),
      category: normalize(p.category.replace("_", " ")),
      maker: normalize(p.maker),
      materials: normalize(p.materials.join(" ")),
      style: normalize(`${p.style} ${p.period}`),
      rest: normalize(
        `${p.description} ${p.gallery} ${p.location} ${COUNTRY_NAMES[p.location.split(", ")[1]] ?? ""} ${p.circa ?? ""}`,
      ),
    },
  ]),
);

const FIELD_WEIGHTS: [keyof Haystack, number][] = [
  ["title", 3],
  ["category", 3],
  ["materials", 2],
  ["maker", 2],
  ["style", 2],
  ["rest", 1],
];

/** Returns 0 when any term is missing, otherwise a weighted relevance score. */
function textScore(p: Piece, terms: string[][]): number {
  const h = HAYSTACKS.get(p.id)!;
  let total = 0;
  for (const alternatives of terms) {
    let best = 0;
    for (const alt of alternatives) {
      for (const [field, weight] of FIELD_WEIGHTS) {
        if (h[field].includes(alt)) best = Math.max(best, weight);
      }
    }
    if (best === 0) return 0;
    total += best;
  }
  return total;
}

/** A single filter, kept separate so we can test "what if this one were relaxed". */
interface Constraint {
  key: string;
  label: string;
  test: (p: Piece) => boolean;
  /** For numeric limits: how far a piece misses, as a fraction, plus a readable note. */
  miss?: (p: Piece) => { ratio: number; note: string } | null;
}

function numericConstraints(input: SearchInput): Constraint[] {
  const out: Constraint[] = [];
  const dims: [string, "width" | "depth" | "height"][] = [
    ["width", "width"],
    ["depth", "depth"],
    ["height", "height"],
  ];
  for (const [name, dim] of dims) {
    const min = input[`min_${name}_cm` as keyof SearchInput] as number | undefined;
    const max = input[`max_${name}_cm` as keyof SearchInput] as number | undefined;
    if (min !== undefined) {
      out.push({
        key: `min_${name}_cm`,
        label: `${name} at least ${min} cm`,
        test: (p) => p.dimensions_cm[dim] >= min,
        miss: (p) => {
          const v = p.dimensions_cm[dim];
          return v >= min ? null : { ratio: (min - v) / min, note: `${name} ${v} cm, ${min - v} cm under min_${name}_cm` };
        },
      });
    }
    if (max !== undefined) {
      out.push({
        key: `max_${name}_cm`,
        label: `${name} up to ${max} cm`,
        test: (p) => p.dimensions_cm[dim] <= max,
        miss: (p) => {
          const v = p.dimensions_cm[dim];
          return v <= max ? null : { ratio: (v - max) / max, note: `${name} ${v} cm, ${v - max} cm over max_${name}_cm` };
        },
      });
    }
  }
  if (input.min_price !== undefined) {
    const min = input.min_price;
    out.push({
      key: "min_price",
      label: `price at least $${min}`,
      test: (p) => p.price.amount >= min,
      miss: (p) =>
        p.price.amount >= min ? null : { ratio: (min - p.price.amount) / min, note: `$${p.price.amount}, below min_price` },
    });
  }
  if (input.max_price !== undefined) {
    const max = input.max_price;
    out.push({
      key: "max_price",
      label: `price up to $${max}`,
      test: (p) => p.price.amount <= max,
      miss: (p) =>
        p.price.amount <= max
          ? null
          : {
              ratio: (p.price.amount - max) / max,
              note: `$${p.price.amount.toLocaleString("en-US")}, $${(p.price.amount - max).toLocaleString("en-US")} over max_price`,
            },
    });
  }
  return out;
}

function buildConstraints(input: SearchInput, terms: string[][]): Constraint[] {
  const c: Constraint[] = [];
  if (input.category) {
    const cat = input.category;
    c.push({ key: "category", label: `category ${cat}`, test: (p) => p.category === cat });
  }
  for (const m of input.materials ?? []) {
    const mat = normalize(m.trim());
    c.push({
      key: `materials:${m}`,
      label: `material ${m}`,
      test: (p) => p.materials.some((x) => normalize(x).includes(mat)),
    });
  }
  if (input.style) {
    const style = normalize(input.style.trim());
    c.push({ key: "style", label: `style ${input.style}`, test: (p) => normalize(p.style).includes(style) });
  }
  if (input.period) {
    const period = input.period;
    c.push({ key: "period", label: `period ${period}`, test: (p) => p.period === period });
  }
  if (input.maker) {
    const maker = normalize(input.maker.trim());
    c.push({ key: "maker", label: `maker ${input.maker}`, test: (p) => normalize(p.maker).includes(maker) });
  }
  if (input.location) {
    const loc = normalize(input.location.trim());
    c.push({
      key: "location",
      label: `location ${input.location}`,
      test: (p) => HAYSTACKS.get(p.id)!.rest.includes(loc) || normalize(p.location).includes(loc),
    });
  }
  const stock = input.stock_status ?? DEFAULT_STOCK;
  c.push({
    key: "stock_status",
    label: `stock ${stock.join("/")}`,
    test: (p) => stock.includes(p.stock_status),
  });
  if (terms.length) {
    c.push({ key: "query", label: `text "${input.query}"`, test: (p) => textScore(p, terms) > 0 });
  }
  c.push(...numericConstraints(input));
  return c;
}

function checkConflicts(input: SearchInput) {
  const pairs: [string, number | undefined, string, number | undefined][] = [
    ["min_width_cm", input.min_width_cm, "max_width_cm", input.max_width_cm],
    ["min_depth_cm", input.min_depth_cm, "max_depth_cm", input.max_depth_cm],
    ["min_height_cm", input.min_height_cm, "max_height_cm", input.max_height_cm],
    ["min_price", input.min_price, "max_price", input.max_price],
  ];
  for (const [minKey, min, maxKey, maxVal] of pairs) {
    if (min !== undefined && maxVal !== undefined && min > maxVal) {
      throw new ToolError(
        `Conflicting filters: ${minKey} (${min}) is greater than ${maxKey} (${maxVal}). Swap them or remove one.`,
      );
    }
  }
}

// Cursors are opaque to the model but carry a fingerprint of the filters, so a
// cursor reused with different filters fails loudly instead of skipping results.
function fingerprint(input: SearchInput): string {
  const { cursor: _c, limit: _l, ...rest } = input;
  const s = JSON.stringify(rest, Object.keys(rest).sort());
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function encodeCursor(offset: number, fp: string): string {
  return Buffer.from(JSON.stringify({ o: offset, f: fp })).toString("base64url");
}

function decodeCursor(cursor: string, fp: string): number {
  try {
    const { o, f } = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8"));
    if (typeof o !== "number" || o < 0) throw new Error("bad offset");
    if (f !== fp) {
      throw new ToolError(
        "This cursor belongs to a search with different filters or sort. Repeat the original filters with the cursor, or drop the cursor to start a new search from page 1.",
      );
    }
    return o;
  } catch (e) {
    if (e instanceof ToolError) throw e;
    throw new ToolError("Invalid cursor. Use the next_cursor value from a previous search_pieces response, unchanged.");
  }
}

function appliedFilters(input: SearchInput) {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    if (k === "cursor" || k === "limit" || v === undefined) continue;
    if (Array.isArray(v) && v.length === 0) continue;
    out[k] = v;
  }
  if (!input.stock_status) out.stock_status = `${DEFAULT_STOCK.join(", ")} (default, sold pieces hidden)`;
  if (!input.sort) out.sort = "relevance (default)";
  return out;
}

function zeroResultHelp(input: SearchInput, constraints: Constraint[]) {
  // Unknown vocabulary is the most common cause, so say that first.
  for (const c of constraints) {
    if (c.key === "query" || c.key === "stock_status" || c.miss) continue;
    if (!CATALOG.some(c.test)) {
      const extra = c.key === "style" ? ` Known styles: ${KNOWN_STYLES.join(", ")}.` : "";
      return {
        hint: `Nothing in the catalog matches ${c.label} on its own. Check the spelling or drop that filter.${extra}`,
        near_matches: [],
      };
    }
  }

  // Which single filter, if removed, would produce results? Size and price limits
  // are listed first because they are usually the ones a designer can flex.
  // Category is never suggested: a designer looking for a sideboard does not want a lamp.
  const relaxations = constraints
    .filter((c) => c.key !== "category")
    .map((c) => ({ c, count: CATALOG.filter((p) => constraints.every((o) => o === c || o.test(p))).length }))
    .filter((r) => r.count > 0)
    .sort((a, b) => Number(!a.c.miss) - Number(!b.c.miss) || a.count - b.count);

  // Near misses: pieces that pass every non-numeric filter and miss only on size
  // or price, ranked by how far off they are in total.
  const near: { p: Piece; ratio: number; note: string }[] = [];
  for (const p of CATALOG) {
    const failing = constraints.filter((c) => !c.test(p));
    if (failing.length === 0 || failing.some((c) => !c.miss)) continue;
    const misses = failing.map((c) => c.miss!(p)!).filter(Boolean);
    near.push({ p, ratio: misses.reduce((s, m) => s + m.ratio, 0), note: misses.map((m) => m.note).join("; ") });
  }
  near.sort((a, b) => a.ratio - b.ratio);

  const label = (key: string) => key.replace(/^materials:/, "materials ");
  let hint: string;
  if (relaxations.length) {
    const parts = relaxations
      .slice(0, 3)
      .map((r) => `${label(r.c.key)} (${r.count} match${r.count === 1 ? "" : "es"} without it)`);
    hint = `No exact matches. Relaxing one filter would help: ${parts.join(", or ")}.`;
  } else {
    hint = "No exact matches, and no single filter change fixes it. Try fewer filters.";
  }
  if (near.length) hint += " near_matches shows the closest pieces and how far off each one is.";
  return {
    hint,
    near_matches: near.slice(0, 3).map((n) => ({ ...compactPiece(n.p), misses_by: n.note })),
  };
}

export function searchPieces(input: SearchInput) {
  checkConflicts(input);
  const limit = input.limit ?? DEFAULT_LIMIT;
  const sort = input.sort ?? "relevance";
  const notes: string[] = [];

  const { terms, ignored } = input.query ? parseQuery(input.query) : { terms: [], ignored: [] };
  if (ignored.length) {
    notes.push(
      `Ignored numbers in query (${ignored.join(", ")}). Use max_width_cm, max_price and the other numeric filters for sizes and prices.`,
    );
  }

  const constraints = buildConstraints(input, terms);
  const matches = CATALOG.filter((p) => constraints.every((c) => c.test(p)));

  const scored = matches.map((p) => ({ p, score: terms.length ? textScore(p, terms) : 0 }));
  const stockRank = (p: Piece) => (p.stock_status === "in_stock" ? 0 : p.stock_status === "made_to_order" ? 1 : 2);
  scored.sort((a, b) => {
    switch (sort) {
      case "price_asc":
        return a.p.price.amount - b.p.price.amount;
      case "price_desc":
        return b.p.price.amount - a.p.price.amount;
      case "newest":
        return b.p.listed_at.localeCompare(a.p.listed_at);
      default:
        return (
          b.score - a.score ||
          stockRank(a.p) - stockRank(b.p) ||
          b.p.listed_at.localeCompare(a.p.listed_at)
        );
    }
  });

  const fp = fingerprint(input);
  const offset = input.cursor ? decodeCursor(input.cursor, fp) : 0;
  if (offset > 0 && offset >= scored.length) {
    throw new ToolError(`The cursor points past the end of the results (${scored.length} total). Start again without a cursor.`);
  }
  const page = scored.slice(offset, offset + limit);
  const nextOffset = offset + page.length;

  const result: Record<string, unknown> = {
    total_matches: scored.length,
    showing: page.length ? `${offset + 1}-${nextOffset} of ${scored.length}` : "0",
    applied_filters: appliedFilters(input),
    results: page.map(({ p }) => compactPiece(p)),
    next_cursor: nextOffset < scored.length ? encodeCursor(nextOffset, fp) : null,
  };
  if (notes.length) result.notes = notes;
  if (scored.length === 0) Object.assign(result, zeroResultHelp(input, constraints));
  return result;
}
