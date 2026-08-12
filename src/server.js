import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { getAccessToken } from "./config.js";
import { FigmaApi } from "./figma-api.js";

export function createServer(api) {
  const server = new McpServer({ name: "figma-mcp-proxy", version: "0.1.0" });

  server.registerTool(
    "get_design_context",
    {
      description: "Read raw design data for a Figma file or selected node.",
      inputSchema: {
        file_key_or_url: z.string().min(1),
        node_id: z.string().optional(),
        depth: z.number().int().min(0).max(10).default(2),
      },
    },
    async ({ file_key_or_url, node_id, depth }) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(
            await api.getDesignContext(file_key_or_url, {
              nodeId: node_id,
              depth,
            }),
            null,
            2,
          ),
        },
      ],
    }),
  );

  server.registerTool(
    "get_file",
    {
      description: "Read a Figma file document and its node tree.",
      inputSchema: {
        file_key: z.string().min(1),
        depth: z.number().int().min(0).max(10).optional(),
      },
    },
    async ({ file_key, depth }) => ({
      content: [{ type: "text", text: JSON.stringify(await api.getFile(file_key, { depth }), null, 2) }],
    }),
  );

  server.registerTool(
    "get_file_nodes",
    {
      description: "Read specific nodes from a Figma file.",
      inputSchema: {
        file_key: z.string().min(1),
        node_ids: z.array(z.string().min(1)).min(1),
        depth: z.number().int().min(0).max(10).optional(),
      },
    },
    async ({ file_key, node_ids, depth }) => ({
      content: [{ type: "text", text: JSON.stringify(await api.getFileNodes(file_key, node_ids, { depth }), null, 2) }],
    }),
  );

  server.registerTool(
    "get_images",
    {
      description: "Get rendered image URLs for selected Figma nodes.",
      inputSchema: {
        file_key: z.string().min(1),
        node_ids: z.array(z.string().min(1)).min(1),
        format: z.enum(["jpg", "png", "svg", "pdf"]).default("png"),
        scale: z.number().positive().max(4).default(1),
      },
    },
    async ({ file_key, node_ids, format, scale }) => ({
      content: [{ type: "text", text: JSON.stringify(await api.getImages(file_key, node_ids, { format, scale }), null, 2) }],
    }),
  );

  server.registerTool(
    "get_comments",
    {
      description: "Read comments on a Figma file.",
      inputSchema: { file_key: z.string().min(1) },
    },
    async ({ file_key }) => ({
      content: [{ type: "text", text: JSON.stringify(await api.getComments(file_key), null, 2) }],
    }),
  );

  server.registerTool(
    "get_current_user",
    { description: "Return the Figma account associated with the configured token.", inputSchema: {} },
    async () => ({
      content: [{ type: "text", text: JSON.stringify(await api.getCurrentUser(), null, 2) }],
    }),
  );

  return server;
}

export async function startServer({ env = process.env, fetchImpl = fetch } = {}) {
  const api = new FigmaApi(getAccessToken(env), { fetchImpl });
  const server = createServer(api);
  const transport = new StdioServerTransport();
  await server.connect(transport);
  return server;
}
