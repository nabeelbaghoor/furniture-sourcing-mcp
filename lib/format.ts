import { allImages, primaryImage, type Piece } from "./catalog";

/** Thrown by tool logic for problems the caller can fix. The message is shown to the model. */
export class ToolError extends Error {
  constructor(
    message: string,
    public details: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

export function usd(amount: number): string {
  return `$${Math.round(amount).toLocaleString("en-US")}`;
}

export function dimsLabel(p: Piece): string {
  const { width, depth, height } = p.dimensions_cm;
  return `${width} W x ${depth} D x ${height} H`;
}

/** Number of individual items one priced unit contains ("set of 6" -> 6). */
export function itemsPerUnit(p: Piece): number {
  const m = /set of (\d+)/i.exec(p.unit);
  return m ? Number(m[1]) : 1;
}

/** Small summary used in lists. Kept short on purpose so a page of results stays cheap. */
export function compactPiece(p: Piece) {
  return {
    id: p.id,
    title: p.title,
    maker: p.maker,
    price_usd: p.price.amount,
    ...(p.unit !== "each" ? { unit: p.unit } : {}),
    dims_cm: dimsLabel(p),
    materials: p.materials.join(", "),
    style: p.style,
    period: p.period,
    stock: p.stock_status,
    ...(p.lead_time_weeks ? { lead_time_weeks: p.lead_time_weeks } : {}),
    location: p.location,
    image_url: primaryImage(p.id),
  };
}

/** Everything we know about a piece, for get_piece_details. */
export function fullPiece(p: Piece) {
  return {
    id: p.id,
    title: p.title,
    category: p.category,
    maker: p.maker,
    description: p.description,
    materials: p.materials,
    style: p.style,
    period: p.period,
    ...(p.circa ? { circa: p.circa } : {}),
    dimensions_cm: p.dimensions_cm,
    price: p.price,
    unit: p.unit,
    stock_status: p.stock_status,
    ...(p.lead_time_weeks ? { lead_time_weeks: p.lead_time_weeks } : {}),
    location: p.location,
    gallery: p.gallery,
    listed_at: p.listed_at,
    images: allImages(p.id),
  };
}

/** Lowercase, strip accents, so "Bouclé" matches "boucle". */
export function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ø/g, "o")
    .toLowerCase();
}

/** Levenshtein distance, used for "did you mean" suggestions on ids. */
function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
  }
  return dp[a.length][b.length];
}

export function closestIds(input: string, ids: Iterable<string>, max = 3): string[] {
  const target = normalize(input.trim());
  return [...ids]
    .map((id) => ({ id, d: editDistance(target, id) }))
    .filter((x) => x.d <= 3)
    .sort((a, b) => a.d - b.d)
    .slice(0, max)
    .map((x) => x.id);
}
