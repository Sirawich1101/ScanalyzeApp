import { test } from "node:test";
import assert from "node:assert/strict";
import { workLimit } from "../src/lib/requestLimits";

test("work limit holds slot and releases on success/failure", async () => {
  const run = workLimit(1);
  let release!: () => void;
  const pending = run(() => new Promise<void>(resolve => { release = resolve; }));
  await assert.rejects(() => run(async () => 2), /server_busy/);
  release(); await pending;
  await assert.rejects(() => run(async () => { throw new Error("test"); }), /test/);
  assert.equal(await run(async () => 3), 3);
});
