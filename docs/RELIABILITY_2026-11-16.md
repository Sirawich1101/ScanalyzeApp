# Scanalyze availability incident — 16 November 2026

## Cause and recovery

The home screen rendered, but profile, meal and scan-history reads all failed.
The mobile Render API still answered `/health` with HTTP 200 / `{"ok":true}`
while its database-backed serving route returned 503. The Cloudflare website
showed the same misleading healthy process / failed database split.

Direct Auth and REST reads to both configured Supabase project hostnames
initially failed with `ENOTFOUND`. In Supabase Studio the native project's
restoration was already in progress when inspected. The separate website
project explicitly showed **Project is paused**. It was resumed on its existing
Free plan. Both projects subsequently returned real catalog data successfully.
No database was replaced, no migration was rerun, and no real user's data was
edited or deleted. No hosting plan or spending budget was increased.

Supabase Free projects can pause after low activity over seven days. Render Free
can also spin down after 15 idle minutes. Resuming Supabase fixes this incident;
waiting for Render alone would not fix an unavailable Auth/database project.
The mobile and web apps use different Supabase projects; do not redirect either
app to the other's database as an apparent failover. Sessions and user data are
not interchangeable.

## Acceptance checks

- The functional monitor passed for the real mobile and web API origins.
- With explicit user approval, created one disposable QA account in each
  database, with no email sent and credentials held only in memory.
- Both accounts passed password sign-in, profile write/read, barcode scan and
  scan-history read, serving data, meal save, idempotent retry, and meal-history
  read-back with matching nutrition snapshots. Each retry produced one meal,
  not duplicate meals. Unknown nutrient values remained null.
- Deleted only the generated QA users; verified cascading test-meal cleanup
  in both databases. Existing user profiles/meals were not queried.
- Six monitoring regression tests passed, including the misleading healthy
  process/failed dependency case, bounded transient retries, aborted timeouts,
  malformed responses and safe error logging.

No native app code or embedded endpoint changed. Existing TestFlight build 10
can work after retrying/reopening; this repair does not require a new upload.
These API checks do not certify physical iPhone camera behavior, completed
Apple/Google provider login, or OpenAI label analysis. Those were not exercised
or billed in this incident.

## Prevention and monitoring

The user approved scheduled GitHub Actions checks twice daily. The workflow
`Scanalyze service health` runs at **08:17 and 20:17 Asia/Bangkok**, with a manual
Run workflow option. It checks `/health` **and** a real DB-backed serving read
for both APIs. It validates the serving response rather than accepting an HTML
page or a process-only health response. Failures exit nonzero and appear as
failed Actions runs. No service-role key, password, private meal or OpenAI call
is used by the scheduled monitor. Only read-only repository token permission is
granted. The manual QA account-writing script is NOT scheduled.

Existing GitHub notification settings were verified as **on GitHub and Email,
failed workflows only**. They were already enabled and were not broadened.

Monitoring uses the account's existing included GitHub Actions allowance.
Before activation the account showed GitHub Free, no current-month metered
spend, unused included Actions allowance, and an existing **$0 Actions budget
with usage blocked at the limit**. That budget is preserved. The job has a
four-minute ceiling and installs no application dependencies. At two scheduled
runs/day its runner-time ceiling is 248 minutes in a 31-day month, plus manual
or push-triggered runs; normal healthy checks are much shorter. If allowance is
exhausted, monitoring can stop rather than adding paid capacity.

Regular real checks provide activity and earlier failure detection, but do not
guarantee that Supabase will never pause. GitHub schedules can be delayed and
Actions quotas or notification settings can stop checks/alerts. This is not a
keep-awake/SLA guarantee. A failed check alerts through GitHub Actions; it does
not have admin permissions to resume a paused database automatically. Treat
provider inactivity emails and Actions failures as operational alerts.

The app already has account-scoped, date-scoped read caches for saved display
data. They cannot replace online sign-in, new scans/AI requests or cloud writes;
stale cached totals must never be described as newly synchronized. Do not
disable authentication/RLS or invent nutrition values to conceal an outage.

## Recovery runbook

1. Run `node scripts/service-health.cjs`, or run the workflow manually.
2. If `/health` is green but the catalog check fails, inspect the correct
   Supabase project status and Auth/REST health. Resume the same paused project
   on the existing plan. Do not create a replacement project or rerun destructive
   catalog migration 004.
3. Allow restoration to finish; recheck actual database/API reads, not only
   the Studio status badge. A Render cold start may additionally take a minute.
4. Reopen/retry in the app. Do not uninstall it or clear session/cache data as
   a first response to a backend incident.
5. For explicitly approved disposable-account acceptance, run
   `node scripts/recheck-live.cjs mobile` and `node scripts/recheck-live.cjs web`.
   Verify `passed: true` and `cleanup: true` for each. Never schedule that script.

If always-online service without inactivity suspension becomes a firm
requirement, use an appropriate always-on database/hosting plan and monitoring,
with backups and recovery practice. It requires a separate cost decision and
still cannot guarantee zero outages. No paid upgrade was made here.

Official provider references:
- https://supabase.com/docs/guides/platform/free-project-pausing
- https://render.com/docs/free
