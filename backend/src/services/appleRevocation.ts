import { createPrivateKey, sign } from "node:crypto";

function clientCredentials() {
  const clientId = process.env.APPLE_CLIENT_ID;
  const team = process.env.APPLE_TEAM_ID;
  const keyId = process.env.APPLE_KEY_ID;
  const pem = process.env.APPLE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!clientId || !team || !keyId || !pem) throw new Error("apple_configuration_missing");
  const encode = (v: object) => Buffer.from(JSON.stringify(v)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const message = `${encode({ alg: "ES256", kid: keyId })}.${encode({ iss: team, iat: now, exp: now + 300, aud: "https://appleid.apple.com", sub: clientId })}`;
  const signature = sign("sha256", Buffer.from(message), { key: createPrivateKey(pem), dsaEncoding: "ieee-p1363" });
  return { client_id: clientId, client_secret: `${message}.${signature.toString("base64url")}` };
}

/** Code must come from fresh native Apple authentication. Tokens never go to logs/storage. */
export async function revokeAppleAuthorization(code: string, expectedSubject: string): Promise<void> {
  if (!code || code.length > 4096 || !expectedSubject) throw new Error("apple_reauthentication_required");
  const credentials = clientCredentials();
  const response = await fetch("https://appleid.apple.com/auth/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ ...credentials, code, grant_type: "authorization_code" }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("apple_exchange_failed");
  const tokens = await response.json();
  // This token is obtained directly from Apple's authenticated HTTPS token endpoint,
  // NOT accepted from the client. Bind the grant to the verified Supabase identity.
  const claims = JSON.parse(Buffer.from(String(tokens.id_token).split(".")[1], "base64url").toString());
  if (claims.iss !== "https://appleid.apple.com" || claims.aud !== credentials.client_id || claims.sub !== expectedSubject || !(claims.exp > Date.now() / 1000)) {
    throw new Error("apple_identity_mismatch");
  }
  if (typeof tokens.refresh_token !== "string" || !tokens.refresh_token) throw new Error("apple_token_missing");
  const revoked = await fetch("https://appleid.apple.com/auth/revoke", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ ...credentials, token: tokens.refresh_token, token_type_hint: "refresh_token" }),
    signal: AbortSignal.timeout(10000),
  });
  if (!revoked.ok) throw new Error("apple_revocation_failed");
}
