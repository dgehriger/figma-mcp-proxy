import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "../src/server.js";
import {
  FIGMA_INSPECTION_WORKFLOW,
  FIGMA_MCP_INSTRUCTIONS,
} from "../src/guidance.js";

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

test("publishes generalized instructions, prompt, and resource guidance", () => {
  const api = {
    getDesignContext: async () => ({}),
    getFile: async () => ({}),
    getFileNodes: async () => ({}),
    getImages: async () => ({}),
    getComments: async () => ({}),
    getCurrentUser: async () => ({}),
  };

  const server = createServer(api);
  const guidance = `${server.server._instructions}\n${FIGMA_INSPECTION_WORKFLOW}`;

  assert.equal(server.server._instructions, FIGMA_MCP_INSTRUCTIONS);
  assert.deepEqual(Object.keys(server._registeredPrompts), [
    "figma_inspection_workflow",
  ]);
  assert.deepEqual(Object.keys(server._registeredResources), [
    "figma://workflow/inspection",
  ]);
  const prompt = server._registeredPrompts.figma_inspection_workflow.callback({
    goal: "inspect a screen",
    file_key_or_url: "https://www.figma.com/design/demo/File",
  });
  assert.match(prompt.messages[0].content.text, /inspect a screen/);
  assert.match(prompt.messages[0].content.text, /demo\/File/);
  assert.match(guidance, /depth 1/);
  assert.match(guidance, /FRAME/);
  assert.doesNotMatch(guidance, /Globus|Hip|Knee|EFlex|COXA|GENU/);
});

test("tool descriptions communicate focused inspection", () => {
  const api = {
    getDesignContext: async () => ({}),
    getFile: async () => ({}),
    getFileNodes: async () => ({}),
    getImages: async () => ({}),
    getComments: async () => ({}),
    getCurrentUser: async () => ({}),
  };

  const server = createServer(api);
  assert.match(server._registeredTools.get_file.description, /depth 1/);
  assert.match(server._registeredTools.get_file_nodes.description, /shallow/);
  assert.match(server._registeredTools.get_images.description, /FRAME/);
});