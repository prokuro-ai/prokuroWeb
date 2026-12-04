# Agent instructions — prokuroWeb

## Working agreement

Applies to `prokuroBackend`, `prokuroInfrastructureCDK`, and `prokuroWeb`. Keep the three copies in sync.

### Design before code

Every story gets a rough one-pager before implementation: what it does, which services and repos it touches, how it fits the current architecture, and the failure modes. Rough is fine — the point is that the team sees the architecture evolve instead of discovering it in a diff.

In this repo they live in `design/`, **not** `docs/` — `docs/` is the generated GitHub Pages output and anything committed there is published on `prokuro.ai`.

### Verify on a real deployed stack

A feature is not done because it worked locally or behind a throwaway UI. Deploy it and exercise it end to end on AWS. The expensive bugs are the ones that only surface when the CloudFormation stack is re-deployed against an evolved codebase.

Deploys bill by the hour. Get a go-ahead before deploying, and when verification is finished, destroy the stack or scale the Fargate service to 0 — and say which one you did.

When testing the deployed app, log in with a `@prokuro.ai` account. Those addresses are operators in the gateway and skip the “waiting for access” gate. A normal address such as Gmail stays locked until a Prokuro admin enables it. Do not use a `@prokuro.ai` login to test the billing lock: an operator account never locks.

### Small PRs, cross-reviewed

Story → tasks → one small PR per task, opened after the design doc. Never push to `main` directly; branch as `feat/<short-name>`. Whoever picks up a feature asks the other person for a sanity check before merge. Large PRs hide small mistakes — that is the entire reason for this rule.

### Stack recreate is a new world

Destroying `Prokuro` and redeploying mints new Cognito, Amplify app ID, ALB DNS, and ACM cert. Never hardcode those ARNs/IDs across deploys. After recreate: GoDaddy ACM validation CNAME, then CNAME `api` → new `AlbDnsName`; Amplify URL is `AmplifyAppId` from stack outputs. See CDK `AGENTS.md` (Gateway TLS).

### Google Sheets OAuth (GCP projects)

- **Production Sheets OAuth:** GCP project `575689358060` ("Prokuro"), owned by `billing@prokuro.ai` (AWS secret `prokuro/google/sheets`, callback `https://api.prokuro.ai/v1/integrations/google/callback`, success redirect `https://home.prokuro.ai/account`).
- **Local dev Sheets OAuth:** GCP project `851446515837` ("Prokuro Sheets", in `prokuroBackend/.env`). Changing Audience/Test users there does **not** affect production.
- **Cognito Google sign-in:** separate GCP project `463899320777` (AWS secret `prokuro/google/oauth`). Never reuse it for Sheets.
- Project `575689358060` is **In production** (unverified — users click *Advanced → Go to prokuro.ai (unsafe)*; 100-lifetime-user cap until verified). Do **not** submit for Google OAuth verification while `drive.metadata.readonly` (Restricted scope → CASA security audit) is requested — deploy the `drive.file` + Google Picker migration first (see `prokuroWeb/design/google-sheets-picker-drive-file.md`), then remove the old scopes in GCP Data Access and submit Brand verification.

## After frontend changes: always publish

Pushing source to `main` alone does **not** update the live marketing site. Two deploy paths exist:

### 1. GitHub Pages (`prokuro.ai` marketing)

After any change to landing, pricing, schedule, privacy, terms, or shared marketing CSS/components:

```bash
npm run pages:branch
git add docs/
git commit -m "Update GitHub Pages site"
```

Put the regenerated `docs/` in the same PR as the source change. GitHub Pages serves committed files from `/docs` on `main`, so the site only moves once that PR merges. Skipping `pages:branch` leaves production stale even when `components/` and `app/` are merged.

See `GITHUB-PAGES.md` for details.

### 2. AWS Amplify (full SSR app)

The Amplify app is created by the `Prokuro` stack, so it only exists while that stack is deployed and its ID changes on every recreate. Never hardcode an app ID here — read the CloudFormation output `AmplifyAppId` (or the Amplify console) each time.

Amplify rebuilds on push to `main` when the GitHub webhook is connected. If the live app at `https://main.<appId>.amplifyapp.com` looks stale after a push, trigger a manual build:

```bash
export AWS_PROFILE=default
aws amplify start-job \
  --app-id <AmplifyAppId> \
  --branch-name main \
  --job-type RELEASE
```

Product routes (dashboard, BOMs, account, export, etc.) ship via Amplify only — not GitHub Pages.

See `prokuroInfrastructureCDK/docs/GO-LIVE.md` for SES / Stripe / domain blockers.

## Checklist before marking UI work done

- [ ] Source on a `feat/*` branch, PR opened and sanity-checked by the other person
- [ ] Marketing/visual changes: `npm run pages:branch` + regenerated `docs/` committed in the same PR
- [ ] Amplify build succeeded (auto or manual `start-job`) when SSR/product UI changed
- [ ] Spot-check live URLs after deploy completes

## Repo notes

- Need-by is set in the product (banner / edit), not from a BOM file column. Column mapping must not offer Need by.
- Do not name Digi-Key or Mouser in buyer-facing sourcing copy (`lib/purchaseDisplay.ts`).

## Do not

- Edit files under `docs/` by hand — regenerate with `pages:branch`
- Set `STATIC_EXPORT=1` on Amplify (SSR build uses default `npm run build`)
