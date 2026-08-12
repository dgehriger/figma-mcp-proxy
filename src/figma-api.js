const FIGMA_API_BASE_URL = "https://api.figma.com/v1/";

export class FigmaApiError extends Error {
  constructor(status, body) {
    super(`Figma API returned HTTP ${status}: ${body.slice(0, 500)}`);
    this.name = "FigmaApiError";
    this.status = status;
    this.body = body;
  }
}

export function parseFigmaUrl(value) {
  try {
    const parsed = new URL(value);
    const segments = parsed.pathname.split("/").filter(Boolean);
    const markerIndex = ["design", "file", "proto", "board", "slides"]
      .map((marker) => segments.indexOf(marker))
      .find((index) => index >= 0);
    if (markerIndex === undefined || markerIndex + 1 >= segments.length) {
      throw new Error("missing file key");
    }
    return {
      fileKey: segments[markerIndex + 1],
      nodeId: parsed.searchParams.get("node-id")?.replaceAll("-", ":") ?? null,
    };
  } catch (error) {
    if (error instanceof TypeError || error instanceof Error && error.message === "missing file key") {
      throw new Error("Expected a Figma file key or a Figma design URL");
    }
    throw error;
  }
}

export function parseFileKeyOrUrl(value) {
  if (!value.includes("://")) {
    return { fileKey: value, nodeId: null };
  }
  return parseFigmaUrl(value);
}

export class FigmaApi {
  constructor(token, { fetchImpl = fetch, baseUrl = FIGMA_API_BASE_URL } = {}) {
    this.fetchImpl = fetchImpl;
    this.baseUrl = baseUrl;
    this.headers = {
      Accept: "application/json",
      "X-Figma-Token": token,
    };
  }

  async get(path, params = {}) {
    const url = new URL(path.replace(/^\/+/, ""), this.baseUrl);
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null) {
        url.searchParams.set(key, String(value));
      }
    }
    const response = await this.fetchImpl(url, { headers: this.headers });
    const body = await response.text();
    if (!response.ok) {
      throw new FigmaApiError(response.status, body);
    }
    return body ? JSON.parse(body) : {};
  }

  getFile(fileKey, { depth } = {}) {
    return this.get(`/files/${encodeURIComponent(fileKey)}`, { depth });
  }

  getFileNodes(fileKey, nodeIds, { depth } = {}) {
    if (!Array.isArray(nodeIds) || nodeIds.length === 0) {
      throw new Error("node_ids must not be empty");
    }
    return this.get(`/files/${encodeURIComponent(fileKey)}/nodes`, {
      ids: nodeIds.join(","),
      depth,
    });
  }

  getImages(fileKey, nodeIds, { format = "png", scale = 1 } = {}) {
    if (!Array.isArray(nodeIds) || nodeIds.length === 0) {
      throw new Error("node_ids must not be empty");
    }
    return this.get(`/images/${encodeURIComponent(fileKey)}`, {
      ids: nodeIds.join(","),
      format,
      scale,
    });
  }

  getComments(fileKey) {
    return this.get(`/files/${encodeURIComponent(fileKey)}/comments`);
  }

  getCurrentUser() {
    return this.get("/me");
  }

  async getDesignContext(fileKeyOrUrl, { nodeId, depth = 2 } = {}) {
    const parsed = parseFileKeyOrUrl(fileKeyOrUrl);
    const selectedNode = nodeId ?? parsed.nodeId;
    const data = selectedNode
      ? await this.getFileNodes(parsed.fileKey, [selectedNode], { depth })
      : await this.getFile(parsed.fileKey, { depth });

    return {
      source: "Figma REST API compatibility proxy",
      file_key: parsed.fileKey,
      node_id: selectedNode,
      data,
      limitation:
        "This is raw Figma REST data, not the official Figma MCP server's generated framework code.",
    };
  }
}
