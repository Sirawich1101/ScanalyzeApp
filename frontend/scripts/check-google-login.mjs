// Run from frontend/. Reports configuration status only, never credentials.
import fs from "node:fs";
import { execFileSync } from "node:child_process";

if (fs.existsSync(".env")) process.loadEnvFile(".env");
if (fs.existsSync(".env.local")) {
  console.log("NOTICE: .env.local exists; Expo may override .env. Review it locally too.");
}
let failures = 0;
function check(label, ok) {
  console.log(`${ok ? "PASS" : "FAIL"}: ${label}`);
  if (!ok) failures++;
}
const config = JSON.parse(fs.readFileSync("app.json", "utf8")).expo;
const iosId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim();
const webId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim();
const clientPattern = /^\d+-[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/;
check("Google iOS client ID format", !!iosId && clientPattern.test(iosId));
check("Google Web client ID format", !!webId && clientPattern.test(webId));
check("Supabase URL configured", /^https:\/\/.+/.test(process.env.EXPO_PUBLIC_SUPABASE_URL ?? ""));
check("Supabase public key configured", !!process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim());
const plugin = config.plugins.find(p => Array.isArray(p) && p[0] === "@react-native-google-signin/google-signin");
const expectedScheme = iosId ? `com.googleusercontent.apps.${iosId.replace(/\.apps\.googleusercontent\.com$/, "")}` : null;
check("iOS OAuth ID matches app.json URL scheme", !!expectedScheme && plugin?.[1]?.iosUrlScheme === expectedScheme);
for (const file of ["app/login.tsx", "app/signup.tsx"]) {
  const source = fs.readFileSync(file, "utf8");
  check(`${file}: Google button calls real handler`, /provider="google"[\s\S]*?onPress=\{handleGoogleSignIn\}/.test(source));
}
try {
  console.log("Branch:", execFileSync("git", ["branch", "--show-current"], { encoding: "utf8" }).trim());
  console.log("Commit:", execFileSync("git", ["rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim());
} catch { console.log("Git metadata unavailable"); }
console.log("This checks local static configuration only, not the installed binary or Google/Supabase provider settings.");
console.log("For iOS Simulator, build this checkout with: npx expo run:ios");
process.exitCode = failures ? 1 : 0;
