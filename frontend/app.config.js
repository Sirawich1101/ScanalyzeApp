// Fail closed for store builds; never silently ship the developer's LAN server.
module.exports = ({ config }) => {
  const appleEnabled = process.env.EAS_BUILD_PROFILE === "production" || process.env.APPLE_SIGN_IN_ENABLED === "true";
  config = { ...config, ios: { ...config.ios, usesAppleSignIn: appleEnabled },
    plugins: [...(config.plugins || []), ...(appleEnabled ? ["expo-apple-authentication"] : [])] };
  if (process.env.APPLE_TEAM_ID) config.ios.appleTeamId = process.env.APPLE_TEAM_ID;
  if (process.env.EAS_BUILD_PROFILE !== "production") return config;
  const endpoint = process.env.EXPO_PUBLIC_API_URL;
  let url;
  try { url = new URL(endpoint); } catch { throw new Error("Production requires EXPO_PUBLIC_API_URL"); }
  if (url.protocol !== "https:" || url.hostname === "localhost" || /^\d+\.\d+\.\d+\.\d+$/.test(url.hostname) || url.hostname.endsWith(".local")) {
    throw new Error("Production API must use a public HTTPS hostname, not a local/IP address");
  }
  for (const name of ["EXPO_PUBLIC_SUPABASE_URL", "EXPO_PUBLIC_SUPABASE_ANON_KEY", "EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID", "EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID", "APPLE_TEAM_ID"]) {
    if (!process.env[name]?.trim()) throw new Error(`Production requires ${name}`);
  }
  return { ...config, ios: { ...config.ios, appleTeamId: process.env.APPLE_TEAM_ID } };
};
