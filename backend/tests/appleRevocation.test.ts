import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { revokeAppleAuthorization } from "../src/services/appleRevocation";

for (const mode of ["ok", "wrong-user", "exchange-fails", "revoke-fails"] as const) {
  test(`Apple revoke ${mode}`, async t => {
    const old = { ...process.env };
    process.env.APPLE_CLIENT_ID = "com.test.app";
    process.env.APPLE_TEAM_ID = "test-team"; process.env.APPLE_KEY_ID = "test-key";
    process.env.APPLE_PRIVATE_KEY = generateKeyPairSync("ec", { namedCurve: "P-256" }).privateKey.export({ type: "pkcs8", format: "pem" }).toString();
    t.after(() => { for (const key of ["APPLE_CLIENT_ID", "APPLE_TEAM_ID", "APPLE_KEY_ID", "APPLE_PRIVATE_KEY"]) { if (old[key] === undefined) delete process.env[key]; else process.env[key] = old[key]; } });
    let calls = 0;
    t.mock.method(globalThis, "fetch", async (url: string, options: RequestInit) => {
      calls++;
      assert.equal(options.method, "POST");
      const form = options.body as URLSearchParams;
      assert.equal(form.get("client_id"), "com.test.app");
      assert.equal(form.get("client_secret")?.split(".").length, 3);
      if (url.endsWith("/token")) {
        const claims = { iss: "https://appleid.apple.com", aud: "com.test.app", sub: mode === "wrong-user" ? "other" : "subject", exp: Math.floor(Date.now() / 1000) + 60 };
        return new Response(JSON.stringify({ id_token: `header.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.signature`, refresh_token: "test-refresh" }), { status: mode === "exchange-fails" ? 400 : 200 });
      }
      assert.equal(form.get("token"), "test-refresh");
      return new Response("", { status: mode === "revoke-fails" ? 500 : 200 });
    });
    if (mode === "ok") await revokeAppleAuthorization("test-code", "subject");
    else await assert.rejects(() => revokeAppleAuthorization("test-code", "subject"));
    assert.equal(calls, ["wrong-user", "exchange-fails"].includes(mode) ? 1 : 2);
  });
}
