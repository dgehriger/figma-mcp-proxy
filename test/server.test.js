import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "../src/server.js";

test("registers the read-only Figma tools", () => {
  const api = {
    getDesignContext: async () => ({}),
    getFile: async () => ({}),
    getFileNodes: async () => ({}),
    getImages: async () => ({}),
    getComments: async () => ({}),
    getCurrentUser: async () => ({}),
  };

  const server = createServer(api);
  assert.deepEqual(Object.keys(server._registeredTools).sort(), [
    "get_comments",
    "get_current_user",
    "get_design_context",
    "get_file",
    "get_file_nodes",
    "get_images",
  ]);
});