import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { getAccessToken } from "./config.js";
import { FigmaApi } from "./figma-api.js";
import {
  FIGMA_INSPECTION_WORKFLOW,
  FIGMA_MCP_INSTRUCTIONS,
} from "./guidance.js";

export function createServer(api) {
  const server = new McpServer(
    { name: "figma-mcp-proxy", version: "0.1.0" },
    { instructions: FIGMA_MCP_INSTRUCTIONS },
  );

  server.registerPrompt(
    "figma_inspection_workflow",
    {
      title: "Figma inspection workflow",
      description: "Guide an agent through a focused, read-only Figma inspection.",
      argsSchema: {
        goal: z.string().min(1).describe("What the user wants to inspect"),
        file_key_or_url: z.string().optional().describe("Known Figma file key or design URL"),
        node_id: z.string().optional().describe("Known Figma node ID"),
      },
    },
    ({ goal, file_key_or_url, node_id }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `${FIGMA_INSPECTION_WORKFLOW}\n\nUser goal: ${goal}${
              file_key_or_url ? `\nKnown file or URL: ${file_key_or_url}` : ""
            }${node_id ? `\nKnown node ID: ${node_id}` : ""}`,
          },
        },
      ],
    }),
  );

  server.registerResource(
    "figma_inspection_workflow",
    "figma://workflow/inspection",
    {
      title: "Figma inspection workflow",
      description: "Focused read-only workflow guidance for inspecting Figma files.",
      mimeType: "text/markdown",
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "text/markdown",
          text: FIGMA_INSPECTION_WORKFLOW,
        },
      ],
    }),
  );

  server.registerTool(
    "get_design_context",
    {
      description:
        "Read raw design data for a Figma file or selected node. Use a direct design URL or file key; identify a concrete FRAME node first for screen inspection.",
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
      description:
        "Read a Figma file document and its node tree. Start with depth 1 for page discovery and avoid fetching a large tree unnecessarily.",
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
      description:
        "Read targeted pages, sections, or frames from a Figma file. Start shallow, then increase depth only for the selected area.",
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
      description:
        "Get rendered image URLs for selected Figma nodes. Pass concrete FRAME IDs; SECTION nodes may not render directly.",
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
      description: "Read comments on a Figma file. This proxy is read-only.",
      inputSchema: { file_key: z.string().min(1) },
    },
    async ({ file_key }) => ({
      content: [{ type: "text", text: JSON.stringify(await api.getComments(file_key), null, 2) }],
    }),
  );

  server.registerTool(
    "get_current_user",
    {
      description:
        "Return the Figma account associated with the configured token for access troubleshooting. This does not prove a requested file was inspected.",
      inputSchema: {},
    },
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
