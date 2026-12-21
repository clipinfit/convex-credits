/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api } from "./_generated/api.js";
import schema from "./schema.js";

const modules = import.meta.glob("./**/*.ts");

// Cursors are client-controlled index keys. See GHSA-g5c8-w9fp-h5vm.
test.each([
  { cursor: "[]" },
  { cursor: '["tenant-c"]' },
  { cursor: '["tenant-c","",0]' },
  { cursor: '["tenant-a"]' },
  { cursor: null, endCursor: "[]" },
  { cursor: null, endCursor: '["tenant-a","",0]' },
  { cursor: null, endCursor: '["tenant-c"]' },
])("history never leaves its account for %j", async (cursors) => {
  const t = convexTest(schema, modules);
  for (const namespace of ["tenant-a", "tenant-b", "tenant-c"]) {
    await t.mutation(api.credits.grant, {
      namespace,
      owner: "alice",
      amount: 20,
      key: "grant",
      reason: "bonus",
      reference: "signup",
    });
  }
  const history = await t.query(api.credits.history, {
    namespace: "tenant-b",
    owner: "alice",
    paginationOpts: { numItems: 50, ...cursors },
  });
  expect(history.page.filter((row) => row.namespace !== "tenant-b")).toEqual(
    [],
  );
});
