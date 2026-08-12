export function getAccessToken(env = process.env) {
  const token = env.FIGMA_ACCESS_TOKEN?.trim();
  if (!token) {
    throw new Error(
      "FIGMA_ACCESS_TOKEN is required. Create a Figma personal access token and set it in the MCP server environment.",
    );
  }
  return token;
}
