import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/server";
import { CATALOG, CATEGORIES, PERIODS, STOCK_STATUSES } from "./catalog";
import { fullPiece, ToolError } from "./format";
import { DEFAULT_LIMIT, MAX_LIMIT, searchPieces } from "./search";
import { ROOM_TYPES, shortlistForBrief } from "./shortlist";
import {
  addToProject,
  comparePieces,
  createProject,
  getPiece,
  projectCostSummary,
  removeFromProject,
  swapInProject,
} from "./projects";

export const SERVER_NAME = "furniture-sourcing-mcp";
export const SERVER_VERSION = "0.1.0";

export const SERVER_INSTRUCTIONS = `Furniture sourcing tools for interior designers, backed by a demo catalog of ${CATALOG.length} mock pieces (sideboards, dining tables and chairs, lounge chairs, sofas, coffee tables, lamps, rugs, beds, desks).
Units: dimensions are centimetres (convert inches with 1 in = 2.54 cm), prices are USD.
Typical flow: search_pieces (or shortlist_for_brief for a whole room) -> get_piece_details or compare_pieces for the finalists -> create_project and add_to_project -> project_cost_summary.
Show the designer image_url links when presenting pieces. Sold pieces are hidden unless stock_status asks for them.`;

// Shared field definitions, so the same idea is described the same way everywhere.
const cm = (what: string) => z.number().positive().max(1000).describe(what);
const pieceId = z
  .string()
  .min(1)
  .describe('Piece id from search results, for example "sb-101".');
const projectId = z.string().min(1).describe('Project id returned by create_project, for example "prj_1a2b3c4d5e".');
const room = z
  .string()
  .min(1)
  .max(60)
  .describe('Room name inside the project, for example "Dining room". New names create a room.');

const category = z.enum(CATEGORIES).describe("Furniture category.");
const period = z
  .enum(PERIODS)
  .describe(
    "Design period: Antique (before 1920), Art Deco (1920 to 1945), Mid-century (1945 to 1970), Late 20th century (1970 to 1999), Contemporary (made now).",
  );

const searchSchema = z
  .object({
    query: z
      .string()
      .max(200)
      .optional()
      .describe(
        'Free-text words matched against title, maker, materials, style and description, for example "tambour" or "cane doors". Every word must match. Put sizes and prices in the numeric filters, not here.',
      ),
    category: category.optional(),
    materials: z
      .array(z.string().min(1).max(40))
      .max(5)
      .optional()
      .describe('Materials that must all be present, for example ["walnut"] or ["oak", "cane"]. Partial words match ("walnut" matches "burl walnut").'),
    style: z
      .string()
      .max(40)
      .optional()
      .describe('Design style, for example "Scandinavian", "Japandi", "Organic modern", "Art Deco", "American modern".'),
    period: period.optional(),
    maker: z.string().max(80).optional().describe('Designer, studio or manufacturer, partial match, for example "Wegner".'),
    location: z
      .string()
      .max(60)
      .optional()
      .describe('City or country where the piece is, for example "New York", "Copenhagen" or "Italy".'),
    stock_status: z
      .array(z.enum(STOCK_STATUSES))
      .min(1)
      .optional()
      .describe('Stock states to include. Default ["in_stock", "made_to_order"], so sold pieces are hidden unless you ask for them.'),
    min_width_cm: cm("Minimum width in cm.").optional(),
    max_width_cm: cm("Maximum width in cm (inclusive). For a rug, width is the shorter side.").optional(),
    min_depth_cm: cm("Minimum depth in cm.").optional(),
    max_depth_cm: cm("Maximum depth in cm (inclusive).").optional(),
    min_height_cm: cm("Minimum height in cm.").optional(),
    max_height_cm: cm("Maximum height in cm (inclusive).").optional(),
    min_price: z.number().nonnegative().optional().describe("Minimum price in USD."),
    max_price: z.number().positive().optional().describe("Maximum price in USD (inclusive). For sets, this is the price of the whole set."),
    sort: z
      .enum(["relevance", "price_asc", "price_desc", "newest"])
      .optional()
      .describe("Sort order. Default relevance: best text match first, then in-stock before made-to-order, then newest."),
    limit: z
      .number()
      .int()
      .min(1)
      .max(MAX_LIMIT)
      .optional()
      .describe(`Results per page, default ${DEFAULT_LIMIT}, max ${MAX_LIMIT}.`),
    cursor: z
      .string()
      .max(200)
      .optional()
      .describe("next_cursor from the previous page. Send it with the same filters to get the next page."),
  })
  .strict();

const detailsSchema = z
  .object({
    piece_ids: z.array(pieceId).min(1).max(10).describe("One to ten piece ids."),
  })
  .strict();

const shortlistSchema = z
  .object({
    room_type: z.enum(ROOM_TYPES).describe("The room being furnished. Sets the default must-have categories."),
    budget_usd: z.number().positive().max(10_000_000).describe("Total budget for the room in USD."),
    style: z.string().max(40).optional().describe('Preferred style, for example "Scandinavian" or "Japandi". Used for ranking, not as a hard filter.'),
    period: period.optional(),
    materials: z
      .array(z.string().min(1).max(40))
      .max(5)
      .optional()
      .describe('Preferred materials, for example ["walnut", "linen"]. Used for ranking.'),
    must_have: z
      .array(
        z
          .object({
            category,
            quantity: z
              .number()
              .int()
              .min(1)
              .max(20)
              .optional()
              .describe("How many items, default 1. For dining chairs, the number of seats; sets are counted correctly."),
            max_width_cm: cm("Largest width that fits, in cm.").optional(),
            max_depth_cm: cm("Largest depth that fits, in cm.").optional(),
            max_height_cm: cm("Largest height that fits, in cm.").optional(),
          })
          .strict(),
      )
      .min(1)
      .max(6)
      .optional()
      .describe(
        "Categories the room needs, with optional quantity and size limits. Default by room: living_room sofa, coffee_table, lounge_chair, rug, lamp; dining_room dining_table, 4 dining_chairs, sideboard, lamp; bedroom bed, 2 lamps, rug; home_office desk, lounge_chair, lamp, rug.",
      ),
    in_stock_only: z.boolean().optional().describe("Only in-stock pieces (no made-to-order). Default false."),
    options_per_category: z
      .number()
      .int()
      .min(1)
      .max(5)
      .optional()
      .describe("How many options to show per category, including the pick. Default 3."),
  })
  .strict();

const createProjectSchema = z
  .object({
    name: z.string().min(1).max(80).describe('Project name, for example "Hudson loft".'),
    budget_usd: z.number().positive().max(100_000_000).optional().describe("Total project budget in USD. Used by project_cost_summary."),
    rooms: z
      .array(z.string().min(1).max(60))
      .max(12)
      .optional()
      .describe('Room names, for example ["Living room", "Dining room"]. More rooms are created as you add pieces.'),
    client_name: z.string().max(80).optional().describe("Client name for the designer's reference."),
  })
  .strict();

const addSchema = z
  .object({
    project_id: projectId,
    piece_id: pieceId,
    room: room.optional().describe("Room to put the piece in. Required when the project has more than one room."),
    quantity: z
      .number()
      .int()
      .min(1)
      .max(50)
      .optional()
      .describe('Number of priced units, default 1. A listing sold as a "set of 6" counts as 1.'),
    note: z.string().max(200).optional().describe('Short note for this line, for example "client prefers darker finish".'),
  })
  .strict();

const removeSchema = z
  .object({
    project_id: projectId,
    piece_id: pieceId,
    room: room.optional().describe("Only needed when the piece is in more than one room."),
    quantity: z.number().int().min(1).optional().describe("Units to remove. Default removes the whole line."),
  })
  .strict();

const swapSchema = z
  .object({
    project_id: projectId,
    current_piece_id: pieceId.describe("The piece currently in the project."),
    new_piece_id: pieceId.describe("The replacement piece."),
    room: room.optional().describe("Only needed when the current piece is in more than one room."),
  })
  .strict();

const compareSchema = z
  .object({
    piece_ids: z.array(pieceId).min(2).max(5).describe("Two to five piece ids to compare side by side."),
  })
  .strict();

const summarySchema = z.object({ project_id: projectId }).strict();

type Annotations = {
  readOnlyHint?: boolean;
  destructiveHint?: boolean;
  idempotentHint?: boolean;
  openWorldHint?: boolean;
};

export interface ToolDef {
  name: string;
  title: string;
  /** One line for the landing page and README. */
  summary: string;
  description: string;
  inputSchema: z.ZodObject;
  annotations: Annotations;
  run: (args: never) => unknown;
}

const readOnly: Annotations = { readOnlyHint: true, openWorldHint: false };

function def<S extends z.ZodObject>(
  d: Omit<ToolDef, "inputSchema" | "run"> & { inputSchema: S; run: (args: z.output<S>) => unknown },
): ToolDef {
  return d as unknown as ToolDef;
}

export const TOOLS: ToolDef[] = [
  def({
    name: "search_pieces",
    title: "Search pieces",
    summary: "Find pieces by category, material, style, period, maker, location, size and price, with sorting and cursor pagination.",
    description:
      'Search the catalog with structured filters plus optional free text. For "a walnut sideboard under 180 cm wide for under $4,000" use category="sideboard", materials=["walnut"], max_width_cm=180, max_price=4000. Sizes are cm, prices USD, limits are inclusive. Sold pieces are hidden by default. Returns a compact page (default 8, max 25) with total_matches and next_cursor; pass next_cursor with the same filters for more. If nothing matches, the response says which filter to relax and lists near misses. Use get_piece_details for full specs and all images.',
    inputSchema: searchSchema,
    annotations: readOnly,
    run: (args) => searchPieces(args),
  }),
  def({
    name: "get_piece_details",
    title: "Get piece details",
    summary: "Full specs, description, gallery and all image URLs for one or more piece ids.",
    description:
      "Get everything known about one to ten pieces: description, exact dimensions, materials, period and date, price and pricing unit, stock and lead time, location, gallery, and all image URLs. Unknown ids are reported with suggestions; known ids are still returned.",
    inputSchema: detailsSchema,
    annotations: readOnly,
    run: ({ piece_ids }) => {
      const found = [];
      const errors = [];
      for (const id of [...new Set(piece_ids)]) {
        try {
          found.push(fullPiece(getPiece(id)));
        } catch (e) {
          errors.push(e instanceof Error ? e.message : String(e));
        }
      }
      if (found.length === 0) throw new ToolError(errors.join(" "));
      return { pieces: found, ...(errors.length ? { errors } : {}) };
    },
  }),
  def({
    name: "shortlist_for_brief",
    title: "Shortlist for a room brief",
    summary: "Turn a room brief (room type, style, budget, size limits, must-haves) into a grouped shortlist that fits the budget.",
    description:
      "Build a starting shortlist for a whole room. Give the room type and total budget, plus optional style, period, preferred materials, in-stock-only, and must-have categories with quantities and maximum sizes. Returns one suggested piece per category that together fit the budget (best style match first), a few alternatives per category with the cost change of swapping each in, and the remaining budget. If nothing fits, it returns the cheapest set and says how far over budget it is.",
    inputSchema: shortlistSchema,
    annotations: readOnly,
    run: (args) => shortlistForBrief(args),
  }),
  def({
    name: "create_project",
    title: "Create project",
    summary: "Start a client project with an optional budget and room list. Returns a project_id.",
    description:
      "Create a project to collect pieces for a client, grouped by room. Set budget_usd to get over or under budget tracking. Returns project_id, which the other project tools need. Demo storage is in memory, so projects reset when the server restarts.",
    inputSchema: createProjectSchema,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    run: (args) => createProject(args),
  }),
  def({
    name: "add_to_project",
    title: "Add piece to project",
    summary: "Add a piece to a room in a project, with quantity and an optional note. Returns the new running total.",
    description:
      "Add a piece to a project room. Adding the same piece to the same room again increases its quantity. Sold pieces are rejected. Returns the added line and the running project total, with remaining budget or overspend.",
    inputSchema: addSchema,
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    run: (args) => addToProject(args),
  }),
  def({
    name: "remove_from_project",
    title: "Remove piece from project",
    summary: "Remove a piece (or some of its quantity) from a project.",
    description:
      "Remove a piece from a project, or reduce its quantity. Pass room only if the piece is in several rooms. Returns the updated running total.",
    inputSchema: removeSchema,
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false },
    run: (args) => removeFromProject(args),
  }),
  def({
    name: "swap_in_project",
    title: "Swap piece in project",
    summary: "Replace one piece with another in the same room, keeping quantity and note. Returns the price change.",
    description:
      "Replace a piece in a project with another piece, keeping its room, quantity and note. Returns the price change and the new running total, and warns if the category or pricing unit differs.",
    inputSchema: swapSchema,
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false },
    run: (args) => swapInProject(args),
  }),
  def({
    name: "compare_pieces",
    title: "Compare pieces",
    summary: "Side-by-side table of two to five pieces with highlights (cheapest, smallest, lead times).",
    description:
      "Compare two to five pieces side by side: price, unit, width, depth, height, materials, style, period, maker, stock and location, plus short highlights such as the cheapest piece, the smallest footprint and anything not ready to ship.",
    inputSchema: compareSchema,
    annotations: readOnly,
    run: ({ piece_ids }) => comparePieces(piece_ids),
  }),
  def({
    name: "project_cost_summary",
    title: "Project cost summary",
    summary: "Subtotals per room and category, project total, and over or under budget status.",
    description:
      "Summarize a project's costs: every line grouped by room, subtotal per room and per category, the project total, and budget status (remaining or over budget). Also flags sold pieces and the longest made-to-order lead time.",
    inputSchema: summarySchema,
    annotations: readOnly,
    run: ({ project_id }) => projectCostSummary(project_id),
  }),
];

function text(data: unknown) {
  return { content: [{ type: "text" as const, text: JSON.stringify(data) }] };
}

export function registerTools(server: McpServer) {
  for (const tool of TOOLS) {
    server.registerTool(
      tool.name,
      {
        title: tool.title,
        description: tool.description,
        inputSchema: tool.inputSchema,
        annotations: tool.annotations,
      },
      async (args: unknown) => {
        try {
          return text(await (tool.run as (a: unknown) => unknown)(args));
        } catch (e) {
          if (e instanceof ToolError) {
            return { ...text({ error: e.message, ...e.details }), isError: true };
          }
          console.error(`[${tool.name}]`, e);
          return { ...text({ error: "Unexpected server error. Please try again." }), isError: true };
        }
      },
    );
  }
}
