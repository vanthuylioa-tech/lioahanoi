import { site } from "@/content/site";
import { MCP_PATH } from "@/server/agent-docs";
import { MCP_SERVER, MCP_TOOLS } from "@/server/mcp";

/** MCP Server Card (SEP-1649): cho trợ lý AI biết web có máy chủ MCP ở đâu */
export function GET() {
  const endpoint = `${site.url}${MCP_PATH}`;
  return Response.json(
    {
      $schema: "https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json",
      name: MCP_SERVER.name,
      title: MCP_SERVER.title,
      version: MCP_SERVER.version,
      description: `Tra cứu ổn áp, biến áp LIOA và giá bán tại ${site.name}.`,
      websiteUrl: site.url,
      serverInfo: { name: MCP_SERVER.name, version: MCP_SERVER.version },
      endpoint,
      transport: { type: "streamable-http", endpoint },
      remotes: [{ type: "streamable-http", url: endpoint }],
      capabilities: { tools: { listChanged: false } },
      tools: MCP_TOOLS.map(({ name, title, description }) => ({ name, title, description })),
      authentication: { required: false },
    },
    { headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=3600" } },
  );
}
