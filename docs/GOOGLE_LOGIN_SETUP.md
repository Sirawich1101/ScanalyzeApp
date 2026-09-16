# Google login on a teammate's iOS Simulator

The current login/signup buttons invoke native Google Sign-In, not the generic unavailable placeholder. An old checkout or a UI change can still point to a placeholder. Restarting Metro does not update Git or rebuild a native binary.

1. Commit your local UI work first. Fetch and integrate the team's auth changes into your branch; do not reset or overwrite your work.
2. From `frontend/`, run `npm ci`, then `node scripts/check-google-login.mjs`. Share its PASS/FAIL output, not `.env` or tokens.
3. Supply the team's public Supabase configuration and Google OAuth client IDs in your local environment. Use the iOS client associated with the configured bundle ID; its reversed ID must match the Google plugin URL scheme in `app.json`. Public client IDs are not client secrets. Never put service-role keys in the app.
4. Review `.env.local`/shell overrides if the checker and Expo differ. Stop the old Metro process belonging to this checkout, then run `npx expo run:ios` to compile/install a development build on the Simulator. Do not use Expo Go. Simulator builds do not require provisioning a physical device.
5. On later JS-only runs use `npx expo start --dev-client --clear`. If the native configuration changes and an existing generated `ios/` project is stale, preserve any native edits, run `npx expo prebuild --platform ios` and rebuild. Do not use `--clean` without reviewing native changes.
6. Press Continue with Google and complete the real account picker. Do not consider static checks proof of login success.

## Distinguish errors

- `Not available yet`: inspect the rendered button handler and running checkout. Current Google code does not emit this placeholder.
- `[googleAuthNotConfigured]`: missing local client IDs.
- `[googleNativeRebuildRequired]`: missing/partial native Google module; build/install this checkout.
- `[googleNativeAppRequired]`: running the web target, not native iOS.
- Provider/client rejection: inspect Google provider settings in Supabase and the Google OAuth project. Local code cannot enable a disabled provider or grant account access.

The checker verifies only static configuration and does not contact providers, authenticate a user, or print credentials. End-to-end login must still be tested on the teammate's machine.
