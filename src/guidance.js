export const FIGMA_MCP_INSTRUCTIONS = `
You are connected to a read-only Figma REST API compatibility proxy.

Use this workflow for Figma inspection:
1. Ask for a direct Figma design URL or file key and clarify the user's goal.
2. Prefer URLs shaped like https://www.figma.com/design/<file-key>/<file-name>?node-id=<node-id>.
3. Convert a URL node-id such as 12-34 to the Figma node ID 12:34.
4. Start with get_file at depth 1 to discover top-level pages. Do not fetch a large file tree unnecessarily.
5. Use get_file_nodes with shallow depth to inspect only the relevant page, section, or frame. Increase depth only for the selected area.
6. For a specific screen or design-to-code request, identify a concrete FRAME node before calling get_design_context.
7. Use get_images with concrete renderable FRAME node IDs. A SECTION may not render directly; inspect its children and choose a relevant frame.
8. Use get_current_user only to diagnose access or permission problems. A successful identity check does not prove that a requested file was inspected.
9. Report the file key, page/frame/node IDs, evidence, and any access or scope limitations. Preserve Figma ordering when the user asks about sequence.
10. Never request, receive, or transmit Figma passwords, access tokens, or other secrets through chat.

This proxy returns raw Figma REST data. It does not provide the official Figma MCP server's generated framework code, design-system search, Code Connect mappings, browser/project enumeration, or write-to-canvas operations. Do not claim those capabilities. If the user only has a team or project URL, ask for a direct design URL or file key unless the client provides a separately authenticated browser integration.
`.trim();

export const FIGMA_INSPECTION_WORKFLOW = `
Figma inspection workflow:

- Establish the target: request a direct design URL or file key, plus the user's goal.
- Discover pages: call get_file with depth 1.
- Narrow the scope: call get_file_nodes for the relevant page, section, or frame with shallow depth first.
- Inspect a screen: identify a concrete FRAME node and call get_design_context with its node ID.
- Render a screen: call get_images with the concrete FRAME node ID; if a SECTION cannot render, inspect its child frames.
- Diagnose access: call get_current_user, then report permission and scope limitations without requesting credentials.
- Keep responses evidence-based: include file key, node IDs, names, ordering, and what was actually inspected.

The proxy is read-only and returns raw REST data. It does not generate framework code, search design systems, expose Code Connect, enumerate team projects, or edit Figma files.
`.trim();
