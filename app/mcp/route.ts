import { createMcpHandler } from "mcp-handler";
import { registerTools, SERVER_INSTRUCTIONS, SERVER_NAME, SERVER_VERSION } from "@/lib/tools";

// Remote MCP endpoint (Streamable HTTP). mcp-handler serves the current MCP spec
// statelessly and falls back to 2025-era Streamable HTTP for older clients.
const handler = createMcpHandler((server) => registerTools(server), {
  serverInfo: { name: SERVER_NAME, version: SERVER_VERSION },
  instructions: SERVER_INSTRUCTIONS,
});

// Open CORS so browser-based MCP clients can call the public demo. There are no
// cookies or credentials involved, so a wildcard origin is safe here.
const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Expose-Headers": "Mcp-Session-Id, Mcp-Protocol-Version, WWW-Authenticate",
  "Access-Control-Max-Age": "86400",
};

async function withCors(request: Request): Promise<Response> {
  const res = await handler(request);
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(CORS)) headers.set(k, v);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

export function OPTIONS(request: Request) {
  return new Response(null, {
    status: 204,
    headers: {
      ...CORS,
      "Access-Control-Allow-Headers":
        request.headers.get("access-control-request-headers") ??
        "Content-Type, Accept, Authorization, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID",
    },
  });
}

export async function GET(request: Request) {
  // A person opening the endpoint in a browser gets the landing page instead of a 405.
  const accept = request.headers.get("accept") ?? "";
  if (accept.includes("text/html")) {
    return Response.redirect(new URL("/#connect", request.url), 307);
  }
  return withCors(request);
}

export const POST = withCors;
export const DELETE = withCors;
