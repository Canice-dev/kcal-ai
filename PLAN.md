# Implementation Plan

## Product target

Build the v1 mobile calorie tracker for adults (18+) in Nigeria, Ghana, and Kenya. Users can log one-bowl meal photos, barcodes, or manual food entries; African-food nutrition should be grounded in the supplied catalog. The app supports weight loss, gain, maintenance, and general awareness, with a seven-day subscription trial and three successful photo scans per day.

## Architecture decisions to preserve

- React Native + Expo for iOS and Android.
- Clerk for authentication; Neon PostgreSQL with pgvector for application and nutrition data; ImageKit for retained meal images; OpenAI for photo food recognition; Trigger.dev for asynchronous scan jobs; Sentry for crash/error reporting.
- Expo Router API routes are the authenticated API entry point and enqueue scans. Trigger.dev performs the durable work and retries. Nutrition values are retrieved from catalog records; OpenAI recognition output is not itself treated as authoritative nutrition.
- No web dashboard. The owner supplies and seeds the catalog. Catalog changes are controlled through seed/import/database operations.
- Expo Hosting is the intended API host, subject to the deployment compatibility gate below.

## Proposed folder and file structure

Keep the mobile app, Expo Router API routes, and Trigger.dev tasks in one TypeScript repository so request contracts and domain types can be shared. This is a target structure for implementation; exact filenames may shift with the confirmed Expo SDK and provider SDKs.

```text
.
├── app/                              # Expo Router screens and server API routes
│   ├── _layout.tsx
│   ├── (auth)/                       # Sign in, sign up, password recovery
│   ├── (onboarding)/                 # Profile and goal setup
│   ├── (tabs)/                       # Home, diary, profile/settings
│   ├── meals/
│   │   ├── capture.tsx               # One-bowl photo capture
│   │   ├── review/[scanId].tsx       # Scan result correction and save
│   │   └── [mealId].tsx              # Meal detail/edit
│   ├── barcode/scan.tsx
│   └── api/                          # Expo Router +api.ts server endpoints
│       ├── scans+api.ts              # Authenticate, quota check, enqueue scan
│       ├── scans/[scanId]+api.ts     # Scan status/result
│       ├── meals+api.ts              # Create/list diary meals
│       ├── meals/[mealId]+api.ts     # Read/update/delete meal
│       ├── foods/search+api.ts       # Catalog search
│       ├── barcodes/[code]+api.ts    # Packaged-food lookup
│       ├── profile+api.ts
│       ├── subscriptions/entitlement+api.ts
│       └── webhooks/                 # Verified provider/store callbacks as needed
├── src/
│   ├── components/                   # Shared UI components
│   ├── features/
│   │   ├── auth/
│   │   ├── onboarding/
│   │   ├── diary/
│   │   ├── food-search/
│   │   ├── photo-scan/
│   │   ├── barcode/
│   │   └── subscription/
│   ├── hooks/
│   ├── lib/
│   │   ├── api-client.ts             # Mobile API client
│   │   ├── auth/                     # Client-side Clerk integration
│   │   ├── storage/                  # Local pending manual-entry queue
│   │   └── validation/               # Shared request/form schemas
│   ├── domain/                       # Shared types and pure domain rules
│   │   ├── food.ts
│   │   ├── meal.ts
│   │   ├── profile.ts
│   │   ├── nutrition.ts
│   │   └── scan.ts
│   └── server/                       # Server-only modules; never import in UI
│       ├── auth/                     # Clerk token verification/authorization
│       ├── db/                       # Neon connection, queries, repositories
│       ├── imagekit/                 # Signed upload and deletion
│       ├── openai/                   # Recognition adapter
│       ├── trigger/                  # Trigger.dev enqueue/status adapter
│       ├── subscriptions/            # Entitlement verification and events
│       └── observability/            # Safe structured logging and Sentry setup
├── trigger/
│   ├── tasks/
│   │   └── analyze-meal.ts           # OpenAI recognition, catalog match, result
│   └── shared/                       # Worker-only helpers/contracts if needed
├── db/
│   ├── migrations/                   # Versioned schema changes
│   ├── seed/                         # Owner-provided catalog import entrypoint
│   └── README.md                     # Data format, provenance, import instructions
├── assets/                           # App icons, fonts, and static assets
├── components/                       # Expo Router template/shared UI only if useful
├── app.config.ts                     # Expo config and public runtime settings
├── trigger.config.ts                 # Trigger.dev project/build configuration
├── metro.config.js
├── tsconfig.json
├── package.json
├── .env.example                      # Variable names only; no secret values
└── README.md
```

Implementation notes:

- Keep server-only code under `src/server` and import it only from API routes or Trigger.dev tasks. Check the Expo bundler/server boundary during setup so secrets and server dependencies cannot enter the native bundle.
- Keep database access in repositories under `src/server/db`; route handlers should validate, authorize, call domain services, and return typed responses rather than embedding business logic.
- Put scan orchestration in `trigger/tasks`; the API route creates an authorized, idempotent job and the task writes status/results through server-side repositories.
- Keep catalog import data out of mobile assets. Seed files should be handled by a controlled import command and should not include private production credentials.
- Do not add a web admin app or dashboard in v1.

## Delivery sequence

### 0. Resolve technical and data gates

1. Confirm the Expo SDK and Expo Router versions from current official documentation, then verify Expo Router API route deployment from native iOS and Android builds on Expo Hosting. The current Expo docs describe native server deployment as alpha; do not build dependent features until a minimal authenticated route is proven from both platforms.
2. Confirm supported runtimes and deployment configuration for Neon, Clerk verification, ImageKit signed uploads, OpenAI calls, and Trigger.dev workers. Keep all provider secrets server-side.
3. Obtain a representative sample of the owner-provided food data. Review its schema, nutrient units, source attribution, regional/recipe variants, and commercial-use rights. Define import mapping and reject or quarantine incomplete/ambiguous records.
4. Decide the calorie target formula, including the meaning of gender options `male`, `female`, and `other`; define safe validation for age, height, weight, and activity. Keep recommendations editable and explain estimates to users.
5. Select the Apple/Google subscription implementation and price/period. Verify the 7-day trial, auto-renewal, cancellation, receipt/entitlement verification, restore purchases, and server notification handling for both stores.

**Gate:** move into implementation only after API hosting is viable and the data import contract, target calculation behavior, and subscription approach are concrete enough to implement without placeholders.

### 1. Establish app and environment foundation

1. Create the Expo app structure and configure iOS/Android identifiers, Expo Router, environment configuration, and development builds.
2. Set up separate development, staging, and production configuration boundaries for Clerk, Neon, ImageKit, OpenAI, Trigger.dev, and Sentry. Development is the active environment initially; never reuse production secrets or data in development.
3. Add a server-only API client layer and request validation. Establish typed API error responses, request correlation IDs, and secret-safe logging.
4. Configure Sentry for app and API errors with user identifiers only where appropriate; scrub tokens, meal images, and sensitive profile values.

**Acceptance:** a native iOS and Android development build can reach a protected API route; secrets are absent from the client bundle; failures appear in Sentry without sensitive payloads.

### 2. Authentication, onboarding, and profile

1. Implement Clerk email/password, Google, and Apple sign-in. Handle first sign-in, returning sign-in, sign-out, and account deletion.
2. Create onboarding for age (18+), gender choice, height, weight, workout/activity level, goal, preferred weight unit (kg/lb), and goal pace. Validate values and allow target review/editing.
3. Persist profile and target settings in Neon, linked to the Clerk subject. Define server-side authorization for every user-owned record.
4. When weight changes, calculate a proposed updated calorie target and require user confirmation before applying it. Persist target history/effective date if needed for historical diary correctness.

**Acceptance:** users below 18 cannot proceed; valid users can complete onboarding; profile reads/writes are scoped to the signed-in user; target changes follow the agreed confirmation behavior.

### 3. Nutrition catalog and import

1. Define normalized entities for foods, recipe variants, nutrient facts, source/citation and rights metadata, aliases/search terms, and optional embeddings. Store nutrients in explicit units and retain per-100 g vs recipe-serving basis.
2. Use relational filters and exact identifiers first; use pgvector similarity to rank candidates where useful. A vector match must resolve to a real catalog record and must never manufacture nutrient values.
3. Build a repeatable seed/import command for the supplied Nigeria, Ghana, and Kenya catalog. Make imports idempotent and report inserted, updated, rejected, and duplicate records.
4. Add catalog validation for required nutrients, serving basis, source attribution, duplicate identity, regional variant, and commercial usage rights. Keep uncertain records out of user-facing results pending correction.

**Acceptance:** a sample catalog can be imported repeatably; records can be searched by name/alias and matched by semantic similarity; returned nutrient values preserve their source and units.

### 4. Diary, manual search, and dashboard

1. Implement manual food search, serving/portion selection, add-to-meal, and edits for food, amount, meal time, and ingredients where applicable.
2. Implement meal history, meal detail, edit, and delete. Recompute daily totals from persisted meal items; avoid client-only totals as the source of truth.
3. Build the home screen with calories remaining, protein/carbs/fat progress, and today’s meals. Include clear empty, loading, and error states.
4. Add queued offline manual entries and sync on reconnect. Use stable client-generated operation IDs and server idempotency so retries do not duplicate diary items; resolve conflicts with server data and surface unsynced state.

**Acceptance:** manual meals can be added, corrected, deleted, and reflected in totals; retries do not duplicate items; queued entries show pending/synced/failure state.

### 5. Barcode flow

1. Add barcode capture and lookup against an agreed package-food source/catalog. The exact global packaged-food source is still open; do not assume African catalog coverage includes packaged UPC/EAN data.
2. Prefer verified package nutrition and serving details. Show provenance and allow the user to correct missing/wrong details before save.
3. Handle not-found, partial, and conflicting package records with a manual entry path. Do not silently infer label values.

**Acceptance:** known barcode records show serving and nutrient data with provenance; unknown barcodes remain loggable manually without fabricated values.

### 6. Photo scan pipeline

1. Build a one-bowl capture/review flow. Upload the image to ImageKit using a server-authorized, user-scoped flow and retain the image with the saved meal until meal/account deletion.
2. The Expo API route authenticates the Clerk user, validates image reference/request, checks subscription entitlement and scan quota, creates an idempotent scan job, then starts Trigger.dev. Enforce the daily quota atomically server-side (three completed successful analyses per user per day; failed scans do not consume a scan).
3. Trigger.dev calls OpenAI to identify dish/components and estimate portion/ingredients where possible. Validate and normalize the model response, then search catalog records. Keep recognition confidence, match confidence, and provenance separate.
4. Return a scan/run identifier. The app shows progress and refreshes/receives status until complete. Add a review screen with food, portion, and confidence; let users correct the food, portion, ingredients, and meal time before saving.
5. If the catalog match is uncertain, request user clarification where it can change nutrition. If no suitable record remains, offer a visibly labeled estimate. Never represent model-generated nutrition as a catalog fact.
6. Retry transient failures with bounded backoff and idempotency. Do not retry permanent validation/auth/quota failures. Preserve the draft/image on failure; offer retry and manual search. A failed analysis does not use quota; guard against double billing/duplicate model calls across retries where provider behavior permits.
7. Delete the stored image when its meal is deleted and support account deletion across app records and ImageKit. Define retry/retention cleanup for abandoned scan uploads.

**Acceptance:** successful scans create reviewable results and count once; transient failure can retry without duplicate meals or quota charge; low-confidence matches trigger clarification/labeled fallback; users can revisit saved images and delete them with their meal.

### 7. Subscription and entitlement

1. Integrate Apple and Google in-app subscriptions with one v1 tier and a seven-day trial. Present trial duration, renewal price/period, renewal date, and cancellation path before purchase.
2. Verify entitlements server-side and keep a normalized subscription state in Neon. Handle store server notifications, renewals, expiration, billing retry/grace states, refunds/revocations, and restore purchases.
3. Permit access during the trial and active subscription; require active entitlement after trial ends. Enforce three successful scans per day for trial and paid users.
4. Add paywall, purchase pending/success/failure states, restore purchases, and subscription management link. Do not trust client entitlement flags for API authorization.

**Acceptance:** sandbox purchases and renewals update server entitlement; access and scan allowance follow server state; restore and cancellation/expiration behavior are clear.

### 8. Observability, privacy, and operational readiness

1. Track scan success/failure, model/catalog match confidence, correction rate, scan latency, provider cost, subscription conversion, and API error rates. Do not send images, meal text, or sensitive profile details to analytics.
2. Add alerts for sustained scan failures, queue backlog, API/provider errors, and cost anomalies. Define dashboards and an owner for responding.
3. Review data deletion, access controls, signed image access, secret rotation, rate limiting/abuse protection, and database backups/restore before production.
4. Verify privacy disclosures and store listing statements match photo processing, retention, analytics, and subscription behavior.

### 9. Release validation

1. Validate development and staging end-to-end with store sandbox accounts and representative foods from all three launch countries.
2. Confirm the core release bar on both iOS and Android: sign-in, onboarding, trial/subscription, manual logging, barcode lookup, photo scan/retry, meal editing/deletion, daily totals, and account deletion.
3. Confirm poor-network behavior: scans require connectivity; manual entries queue and sync; upload/job failures preserve a recoverable draft.
4. Confirm accessibility basics, readable units, date/time handling, and empty/loading/error states. Check localization needs before launch; language coverage is not yet specified.
5. Release gradually, watch Sentry and scan/cost metrics, and keep rollback/configuration steps ready.

## Cross-cutting implementation rules

- Keep all API keys and privileged database/storage credentials on trusted server/task runtimes.
- Authorize every user-owned resource by verified Clerk identity; never trust user IDs supplied by the client.
- Use explicit database constraints and idempotency for meal writes, scan creation, quota consumption, and subscription event processing.
- Store calories/macros with units and basis; preserve food source and recipe variant through every scan result and diary entry.
- Distinguish measured/published catalog data, calculated recipe data, and fallback estimates in both storage and UI.
- Do not silently widen scope to admin web tools, social features, coaching, or other platforms in v1.

## Open decisions to resolve during phase 0

- Calorie-target formula and behavior for `other` gender selection.
- Subscription price and billing period, plus the specific store subscription implementation.
- Packaged-food barcode data provider and its coverage/licensing/cost.
- Food dataset schema, source/rights, and how recipe portions are represented.
- Exact deployment compatibility and version set for Expo Router API routes on Expo Hosting; have a documented fallback host decision if native deployment cannot meet requirements.
- Whether users can select a preferred language and which languages ship at launch.
- Cost ceiling and thresholds for OpenAI/ImageKit/hosting alerts.
