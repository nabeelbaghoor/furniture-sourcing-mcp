// End-to-end smoke test over real JSON-RPC against a running server.
// Usage: npm test -- https://your-deployment.vercel.app/mcp   (default http://localhost:3000/mcp)

const url = process.argv[2] ?? "http://localhost:3000/mcp";
let nextId = 1;
let failures = 0;

async function rpc(method: string, params?: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      "MCP-Protocol-Version": "2025-06-18",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: nextId++, method, ...(params ? { params } : {}) }),
  });
  const body = await res.text();
  // Responses may be plain JSON or a single SSE event.
  const json = body.trimStart().startsWith("{")
    ? JSON.parse(body)
    : JSON.parse(body.split("\n").find((l) => l.startsWith("data:"))!.slice(5));
  if (json.error) throw new Error(`${method}: ${JSON.stringify(json.error)}`);
  return json.result;
}

async function call(name: string, args: Record<string, unknown>) {
  const result = await rpc("tools/call", { name, arguments: args });
  const text = result.content?.[0]?.text ?? "";
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { isError: Boolean(result.isError), data, bytes: text.length };
}

function check(label: string, ok: boolean, detail = "") {
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? `  (${detail})` : ""}`);
}

async function main() {
  console.log(`Testing ${url}\n`);
  const init = await rpc("initialize", {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: { name: "smoke-test", version: "1.0.0" },
  });
  check("initialize", init.serverInfo?.name === "furniture-sourcing-mcp", `protocol ${init.protocolVersion}`);

  const { tools } = await rpc("tools/list");
  const names = tools.map((t: { name: string }) => t.name);
  check("tools/list has 9 tools", names.length === 9, names.join(", "));

  const walnut = await call("search_pieces", { category: "sideboard", materials: ["walnut"], max_width_cm: 180, max_price: 4000 });
  const ids = walnut.data.results.map((r: { id: string }) => r.id);
  check("walnut sideboard search", !walnut.isError && walnut.data.total_matches === 5, `${ids.join(", ")}; ${walnut.bytes} chars`);
  check(
    "all results respect the limits",
    walnut.data.results.every((r: { price_usd: number; dims_cm: string }) => r.price_usd <= 4000 && Number(r.dims_cm.split(" ")[0]) <= 180),
  );

  const page1 = await call("search_pieces", { limit: 5 });
  const page2 = await call("search_pieces", { limit: 5, cursor: page1.data.next_cursor });
  check("cursor pagination", page2.data.results[0].id !== page1.data.results[0].id, page2.data.showing);

  const badCursor = await call("search_pieces", { category: "sofa", cursor: page1.data.next_cursor });
  check("cursor reused with other filters is rejected", badCursor.isError, badCursor.data.error);

  const none = await call("search_pieces", { category: "sideboard", materials: ["walnut"], max_width_cm: 150, max_price: 1500 });
  check("zero results give a hint", none.data.total_matches === 0 && typeof none.data.hint === "string", none.data.hint);

  const conflict = await call("search_pieces", { min_price: 5000, max_price: 4000 });
  check("conflicting filters error", conflict.isError, conflict.data.error);

  const strict = await call("search_pieces", { material: "walnut" });
  check("unknown argument is rejected", strict.isError, String(strict.data).slice(0, 120));

  const details = await call("get_piece_details", { piece_ids: ["sb-101", "sb-1O1"] });
  check("details with one bad id", details.data.pieces?.length === 1 && details.data.errors?.length === 1, details.data.errors?.[0]);

  const brief = await call("shortlist_for_brief", { room_type: "dining_room", budget_usd: 12000, style: "Scandinavian" });
  check(
    "shortlist fits budget",
    brief.data.suggested_set?.within_budget === true,
    `${brief.data.suggested_set?.piece_ids.join(", ")} = $${brief.data.suggested_set?.total_usd}`,
  );

  const proj = await call("create_project", { name: "Smoke test", budget_usd: 6000, rooms: ["Dining room", "Living room"] });
  const pid = proj.data.project_id;
  check("create_project", typeof pid === "string", pid);
  const add = await call("add_to_project", { project_id: pid, piece_id: "sb-101", room: "Dining room" });
  check("add_to_project", add.data.project_total_usd === 3200, JSON.stringify(add.data.notes ?? []));
  const needRoom = await call("add_to_project", { project_id: pid, piece_id: "lp-102" });
  check("room required with several rooms", needRoom.isError, needRoom.data.error);
  await call("add_to_project", { project_id: pid, piece_id: "dc-107", room: "Dining room", quantity: 4 });
  const sold = await call("add_to_project", { project_id: pid, piece_id: "sb-109", room: "Dining room" });
  check("sold piece rejected", sold.isError, sold.data.error);
  const swap = await call("swap_in_project", { project_id: pid, current_piece_id: "sb-101", new_piece_id: "sb-104" });
  check("swap_in_project", swap.data.swapped?.price_change_usd === -1350, `delta ${swap.data.swapped?.price_change_usd}`);
  const cmp = await call("compare_pieces", { piece_ids: ["sb-101", "sb-104", "sb-113"] });
  check("compare_pieces", Array.isArray(cmp.data.highlights), cmp.data.highlights?.[0]);
  const rm = await call("remove_from_project", { project_id: pid, piece_id: "dc-107", quantity: 1 });
  check("remove_from_project partial", rm.data.removed?.quantity_left === 3);
  const sum = await call("project_cost_summary", { project_id: pid });
  check("project_cost_summary", sum.data.total_usd === 1850 + 3 * 540, `${sum.data.budget_status}, total $${sum.data.total_usd}`);
  const missing = await call("project_cost_summary", { project_id: "prj_nope" });
  check("unknown project error", missing.isError, missing.data.error);

  console.log(`\n${failures === 0 ? "All checks passed." : `${failures} check(s) failed.`}`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
