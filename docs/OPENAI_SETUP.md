# OpenAI label analysis

All live generative AI requests now use OpenAI Responses API (default `gpt-4.1-mini`). Barcode lookup remains Open Food Facts + Supabase; Google sign-in is unchanged.

Set `OPENAI_API_KEY` and `OPENAI_MODEL` in backend-only `.env` / `.env.staging` or your hosting secret manager. Never put the key in frontend, `EXPO_PUBLIC_*`, Git or logs. Rotate any key shared in chat. Hosting secrets must be configured separately; a Git push does not transfer local keys.

Start local staging with `cd backend && npm run dev:staging`. The launcher uses staging database settings only and can reuse the local OpenAI key/model if those staging fields are empty. Keep the process and Mac running for LAN access.

Image analysis sends only the label image and analysis instructions, with `store: false`, a 45-second timeout and bounded output. This does not imply zero provider retention; review OpenAI's data controls before release. Existing authentication, rate limiting and production daily quotas remain enabled. Consent and privacy copy identify OpenAI. Reload the development app to receive updated copy.

Legacy `gemini` catalog source values and the existing parser filename remain for compatibility with historical data; they do not invoke Google. Do not relabel historical records as OpenAI.

References: https://developers.openai.com/api/docs/guides/images-vision and https://developers.openai.com/api/docs/models/gpt-4.1-mini
