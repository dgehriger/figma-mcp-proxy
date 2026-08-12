import test from "node:test";
import assert from "node:assert/strict";
import { FigmaApi, FigmaApiError, parseFileKeyOrUrl } from "../src/figma-api.js";
import { getAccessToken } from "../src/config.js";

function response(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

test("parses Figma URLs and node IDs", () => {
  assert.deepEqual(
    parseFileKeyOrUrl("https://www.figma.com/design/abc123/Example?node-id=12-34"),
    { fileKey: "abc123", nodeId: "12:34" },
  );
});

test("accepts a file key", () => {
  assert.deepEqual(parseFileKeyOrUrl("abc123"), { fileKey: "abc123", nodeId: null });
});

test("sends the personal token and query parameters", async () => {
  let request;
  const api = new FigmaApi("pat_test", {
    fetchImpl: async (url, options) => {
      request = { url: String(url), options };
      return response(200, { name: "Demo" });
    },
  });

  assert.deepEqual(await api.getFile("abc123", { depth: 2 }), { name: "Demo" });
  assert.match(request.url, /\/v1\/files\/abc123\?depth=2$/);
  assert.equal(request.options.headers["X-Figma-Token"], "pat_test");
});

test("reports Figma API errors", async () => {
  const api = new FigmaApi("pat_test", {
    fetchImpl: async () => response(403, { error: "access denied" }),
  });

  await assert.rejects(api.getCurrentUser(), (error) => {
    assert.equal(error instanceof FigmaApiError, true);
    assert.equal(error.status, 403);
    assert.match(error.message, /access denied/);
    return true;
  });
});

test("requires an access token", () => {
  assert.throws(() => getAccessToken({}), /FIGMA_ACCESS_TOKEN is required/);
});
