import assert from "node:assert/strict";
import { test } from "node:test";
import express from "express";
import { meRouter } from "../src/routes/me";
import * as auth from "../src/lib/auth";
import { supabase } from "../src/lib/supabase";
import * as apple from "../src/services/appleRevocation";

for (const scenario of ["unauthorized", "unconfirmed", "success", "failure"] as const) {
  test(`account deletion: ${scenario}`, async t => {
    t.mock.method(auth, "getUserIdFromRequest", async () => scenario === "unauthorized" ? null : "verified-user");
    t.mock.method(supabase.auth.admin, "getUserById", async () => ({ data: { user: { id: "verified-user", identities: [] } }, error: null }));
    const remove = t.mock.method(supabase.auth.admin, "deleteUser", async () => ({ data: { user: null }, error: scenario === "failure" ? new Error("private internal detail") : null }));
    const app = express(); app.use(express.json()); app.use("/api", meRouter);
    const server = app.listen(0);
    await new Promise<void>(resolve => server.once("listening", resolve));
    const address = server.address();
    assert(address && typeof address !== "string");
    try {
      const response = await fetch(`http://127.0.0.1:${address.port}/api/me`, {
        method: "DELETE", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: "another-user", confirmation: scenario === "unconfirmed" ? "" : "DELETE_MY_ACCOUNT" }),
      });
      assert.equal(response.status, { unauthorized: 401, unconfirmed: 400, success: 204, failure: 503 }[scenario]);
      assert.equal(remove.mock.callCount(), ["success", "failure"].includes(scenario) ? 1 : 0);
      if (remove.mock.callCount()) assert.equal(remove.mock.calls[0].arguments[0], "verified-user");
      assert(! (await response.text()).includes("private internal detail"));
    } finally { await new Promise<void>(resolve => server.close(() => resolve())); }
  });
}

for (const mode of ["missing-code", "revoke-fails", "success"] as const) {
  test(`Apple account deletion: ${mode}`, async t => {
    t.mock.method(auth, "getUserIdFromRequest", async () => "verified-user");
    t.mock.method(supabase.auth.admin, "getUserById", async () => ({ data: { user: { id: "verified-user", identities: [{ provider: "apple", id: "identity", identity_data: { sub: "apple-subject" } }] } }, error: null }));
    const order: string[] = [];
    const revoke = t.mock.method(apple, "revokeAppleAuthorization", async (code: string, subject: string) => {
      assert.equal(code, "fresh-code"); assert.equal(subject, "apple-subject"); order.push("revoke");
      if (mode === "revoke-fails") throw new Error("internal");
    });
    const remove = t.mock.method(supabase.auth.admin, "deleteUser", async () => { order.push("delete"); return { data: { user: null }, error: null }; });
    const app = express(); app.use(express.json()); app.use(meRouter);
    const server = app.listen(0);
    await new Promise<void>(resolve => server.once("listening", resolve));
    const address = server.address(); assert(address && typeof address !== "string");
    try {
      const response = await fetch(`http://127.0.0.1:${address.port}/me`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirmation: "DELETE_MY_ACCOUNT", appleAuthorizationCode: mode === "missing-code" ? undefined : "fresh-code" }) });
      assert.equal(response.status, { "missing-code": 400, "revoke-fails": 503, success: 204 }[mode]);
      assert.equal(remove.mock.callCount(), mode === "success" ? 1 : 0);
      assert.equal(revoke.mock.callCount(), mode === "missing-code" ? 0 : 1);
      if (mode === "success") assert.deepEqual(order, ["revoke", "delete"]);
    } finally { await new Promise<void>(resolve => server.close(() => resolve())); }
  });
}
