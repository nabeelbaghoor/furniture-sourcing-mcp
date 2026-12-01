import { CATALOG } from "@/lib/catalog";
import { searchPieces } from "@/lib/search";
import { TOOLS } from "@/lib/tools";

const REPO_URL = "https://github.com/nabeelbaghoor/furniture-sourcing-mcp";

const PUBLIC_DEMO_URL = "https://furniture-sourcing-mcp-demo.vercel.app";

function baseUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  if (process.env.VERCEL_ENV === "production") return PUBLIC_DEMO_URL;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}

function fieldsOf(schema: (typeof TOOLS)[number]["inputSchema"]) {
  return Object.entries(schema.shape).map(([name, field]) => ({
    name,
    required: !field.safeParse(undefined).success,
    description: field.description ?? "",
  }));
}

export default function Home() {
  const endpoint = `${baseUrl()}/mcp`;
  const example = searchPieces({ category: "sideboard", materials: ["walnut"], max_width_cm: 180, max_price: 4000 });
  const rows = example.results as {
    id: string;
    title: string;
    maker: string;
    price_usd: number;
    dims_cm: string;
    stock: string;
    location: string;
  }[];

  const curlList = `curl -s ${endpoint} \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json, text/event-stream" \\
  -H "MCP-Protocol-Version: 2025-06-18" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`;

  const curlSearch = `curl -s ${endpoint} \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json, text/event-stream" \\
  -H "MCP-Protocol-Version: 2025-06-18" \\
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"search_pieces",
       "arguments":{"category":"sideboard","materials":["walnut"],"max_width_cm":180,"max_price":4000}}}'`;

  return (
    <main>
      <div className="eyebrow">Remote MCP server demo</div>
      <h1>Furniture Sourcing MCP</h1>
      <p className="lead">
        A remote MCP server that lets Claude or ChatGPT help an interior designer furnish a room: search a catalog with
        real constraints, shortlist pieces for a brief, compare finalists and keep a project budget.
      </p>
      <p>
        <span className="pill">TypeScript</span>
        <span className="pill">Streamable HTTP</span>
        <span className="pill">Next.js on Vercel</span>
        <span className="pill">{CATALOG.length} mock pieces</span>
      </p>

      <div className="endpoint">
        <div className="endpoint-label">MCP endpoint (no auth, public demo)</div>
        <code>{endpoint}</code>
      </div>

      <h2>Try asking</h2>
      <ul className="prompts">
        <li>Find me a walnut sideboard under 180 cm wide for under $4,000.</li>
        <li>Shortlist a Japandi bedroom for $7,000. The bed wall is 210 cm wide.</li>
        <li>
          Start a project called Hudson Loft with a $25,000 budget, put the cheapest of those sideboards in the dining
          room, and show me the cost summary.
        </li>
        <li>Compare sb-101, sb-102 and sb-113.</li>
      </ul>

      <h2>Example result</h2>
      <p>
        <code>search_pieces</code> with <code>category=&quot;sideboard&quot;</code>, <code>materials=[&quot;walnut&quot;]</code>,{" "}
        <code>max_width_cm=180</code>, <code>max_price=4000</code> returns {String(example.total_matches)} matches:
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>id</th>
              <th>title</th>
              <th>price</th>
              <th>cm</th>
              <th>stock</th>
              <th>location</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <code>{r.id}</code>
                </td>
                <td>{r.title}</td>
                <td>${r.price_usd.toLocaleString("en-US")}</td>
                <td>{r.dims_cm}</td>
                <td>{r.stock}</td>
                <td>{r.location}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 id="connect">Connect</h2>
      <h3>Claude</h3>
      <ol className="steps">
        <li>
          Open <strong>Settings</strong>, then <strong>Connectors</strong>, and choose <strong>Add custom connector</strong>.
        </li>
        <li>
          Give it a name and paste <code>{endpoint}</code> as the URL. No OAuth settings are needed.
        </li>
        <li>Enable the connector in a chat and try one of the prompts above.</li>
      </ol>
      <h3>ChatGPT</h3>
      <p>
        Turn on developer mode in ChatGPT settings, create a connector with the URL above and choose no authentication.
      </p>
      <h3>MCP Inspector</h3>
      <pre>{`npx @modelcontextprotocol/inspector
# Transport: Streamable HTTP, URL: ${endpoint}

# or from the command line
npx @modelcontextprotocol/inspector --cli ${endpoint} --transport http --method tools/list`}</pre>
      <h3>curl</h3>
      <pre>{curlList}</pre>
      <pre>{curlSearch}</pre>

      <h2>Tools</h2>
      <p className="note">Bold fields are required. Everything else has a sensible default.</p>
      <div className="tools">
        {TOOLS.map((t) => (
          <div className="tool" key={t.name}>
            <h3>
              <code>{t.name}</code>
            </h3>
            <p>{t.summary}</p>
            <div className="fields">
              {fieldsOf(t.inputSchema).map((f) => (
                <span key={f.name} className={f.required ? "field req" : "field"} title={f.description}>
                  {f.required ? <strong>{f.name}</strong> : f.name}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      <h2>Design choices</h2>
      <ul>
        <li>Tools follow the designer&apos;s workflow (search, shortlist, compare, budget) rather than mirroring database tables.</li>
        <li>
          List responses are compact (about 60 tokens per piece) with <code>total_matches</code>, <code>applied_filters</code>{" "}
          and an opaque <code>next_cursor</code>. Full specs and all images come from <code>get_piece_details</code>.
        </li>
        <li>Defaults that match how designers work: sold pieces hidden, 8 results per page, cm and USD everywhere.</li>
        <li>
          Errors explain the fix: unknown ids get &quot;did you mean&quot;, min above max is rejected, and an empty search says which
          filter to relax and shows the nearest misses.
        </li>
        <li>Read-only tools carry MCP annotations so clients can run them without extra confirmation.</li>
      </ul>

      <footer>
        <p>
          Mock data: every listing, price, stock status and gallery is invented for this demo. Designer names only
          make the listings realistic. Images are placeholders from picsum.photos. Projects are stored in memory and
          reset when the server restarts.
        </p>
        <p>
          Source: <a href={REPO_URL}>{REPO_URL.replace("https://", "")}</a>
        </p>
      </footer>
    </main>
  );
}
