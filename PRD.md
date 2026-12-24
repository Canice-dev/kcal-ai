# Product Requirements Document

## 1. Product overview

### Working description

A mobile calorie-tracking app that recognizes foods broadly and gives especially reliable nutrition information for African foods. Its initial food focus is Nigeria, Ghana, and Kenya. Users can log meals by photographing one bowl, scanning a packaged-food barcode, or searching and entering a food manually.

### Problem

People who eat African meals often receive inaccurate or missing nutrition results from general-purpose food trackers. Photo recognition alone can identify a dish but may invent or misstate its nutrition. This product pairs recognition with a curated food catalog so logged nutrition comes from matched food or recipe records whenever possible.

### Product principle

AI may identify food, suggest ingredients, and estimate portions. Catalog records are the source for nutrition values when a suitable match exists. Uncertain matches must be clarified or visibly labeled as estimates; the app must not present model-generated values as verified catalog facts.

## 2. Goals and non-goals

### V1 goals

- Make meal logging practical through photo capture, barcode scan, and manual search/edit.
- Provide dependable catalog-backed nutrition for African dishes and foods from Nigeria, Ghana, and Kenya.
- Support packaged foods and common non-African meals as well as African foods.
- Show users calories remaining and protein, carbohydrate, and fat progress alongside the meals logged that day.
- Support nutrition goals for weight loss, weight gain, maintenance, and general nutrition awareness.
- Protect user data and provide a clear subscription and scan-limit experience.

### Out of scope for v1

- Web product or staff web dashboard.
- Social feeds, sharing, coaching, or community features.
- User-authored nutrition records directly entering the trusted catalog.
- Platforms beyond iOS and Android.
- Guaranteed catalog coverage for every African food, recipe, or packaged product.

## 3. Users and markets

- **Primary users:** adults 18 and older who want to track calories and macros and eat foods from Nigeria, Ghana, or Kenya.
- **Additional users:** people eating packaged foods or common meals from other regions who want broad food logging.
- **Platforms:** iOS and Android, built with React Native and Expo.
- **Units:** users can choose kilograms or pounds for body weight. Portion unit conventions and localization remain to be finalized.

## 4. Core user journeys

### 4.1 Sign up and set a goal

1. User creates an account or signs in with email/password, Google, or Apple.
2. User confirms they are at least 18.
3. User enters age, gender (`male`, `female`, or `other`), height, weight, workout/activity level, goal, and a goal pace for losing or gaining weight.
4. The app calculates a suggested calorie target and recommended macro gram targets.
5. User reviews and can edit targets. If weight is later changed, the app proposes a revised calorie target and asks before applying it.

### 4.2 Review daily progress

1. Home displays calories remaining for the day, protein/carbohydrate/fat progress, and meals logged today.
2. User can open a meal, edit its details, or delete it.
3. Daily totals update from saved meal items after each change.

### 4.3 Log a bowl by photo

1. User captures a photo intended to contain one bowl and submits it while online.
2. The app shows analysis progress.
3. The scan identifies the dish or components and estimates portion size. The backend searches the food catalog for suitable food or recipe variants.
4. User reviews the result and can correct food identity, portion, ingredients, and meal time before saving.
5. If multiple regional/recipe variants materially differ and the photo cannot distinguish them, the app asks a concise clarification.
6. If no reliable catalog match is available, the app offers a clearly labeled estimate where possible.
7. The saved meal retains its photo so the user can recognize it in history.

### 4.4 Scan a barcode

1. User scans a packaged-food barcode.
2. The app displays available package nutrition and serving information with its source where available.
3. User can correct the information or enter the product manually if lookup is missing or incomplete.
4. The user reviews and saves the meal entry.

### 4.5 Search and log manually

1. User searches the catalog by food name or alias.
2. User chooses a food or recipe, enters a serving/portion amount, and reviews its nutrition.
3. User saves the entry and can later edit or delete it.
4. If offline, the entry queues for sync and clearly shows whether it is pending, synced, or failed.

### 4.6 Subscription and trial

1. User starts a seven-day free trial through Apple or Google in-app purchase.
2. The purchase experience explains the trial end date, renewal price and period, and how to cancel.
3. Trial and paid users receive up to three successful photo analyses per day. Failed scans do not consume a scan.
4. After the trial, an active subscription is required to continue using the product.
5. Users can restore purchases and manage/cancel a subscription through the applicable store.

### 4.7 Account and data deletion

Users can delete a meal and its retained image, and request deletion of their account and associated data.

## 5. Functional requirements

### 5.1 Authentication and account

- Support Clerk authentication with email/password, Google, and Apple.
- Require sign-in before meal logging.
- Enforce minimum age 18.
- Scope all user-owned data to the authenticated account.
- Support sign-out and account/data deletion.

### 5.2 Profile and targets

- Collect age, gender, height, weight, activity/workout level, goal, and goal pace.
- Support weight entry in kg or lb.
- Support goals of weight loss, weight gain, maintenance, and general nutrition awareness.
- Calculate an initial calorie target and recommended protein, carbohydrate, and fat targets in grams.
- Allow users to edit targets.
- Propose, rather than silently apply, a revised calorie target when profile weight changes.

### 5.3 Food catalog and nutrition

- Support food records with nutrient values per 100 g and recipe records with ingredients and amounts.
- Preserve source, nutrient basis/units, and regional or recipe variant information.
- Prioritize supplied catalog records for nutrition. Catalog search may use PostgreSQL relational search and pgvector similarity to find candidate matches.
- A similarity result must point to a real catalog record; vector similarity does not itself supply nutrient values.
- Distinguish published/measured data, calculated recipe values, and fallback estimates in stored data and user-facing results.
- Catalog is supplied and seeded by the product owner. V1 has no web dashboard and no direct user catalog publishing.

### 5.4 Photo analysis

- Capture a single bowl per photo flow.
- Estimate portion size from the photo and allow user correction.
- Detect dish/components and resolve likely catalog foods/recipes.
- Ask for clarification when uncertainty could materially change nutrition.
- Clearly label any non-catalog fallback estimate.
- Retain a meal image through ImageKit for the meal’s history; deletion of the meal or account removes the associated image.
- Provide analysis progress, retry, and manual-search fallback.
- Require connectivity for AI analysis.

### 5.5 Barcode and manual logging

- Support camera barcode capture for packaged foods.
- Prefer specific package-label nutrition when available and expose its source.
- Provide correction/manual entry when lookup is unavailable, incomplete, or conflicting.
- Allow manual food search, portion entry, and edits.
- Permit manual meal entries to queue offline and sync later without duplication.

### 5.6 Diary and dashboard

- Show calories remaining, macro progress, and today’s meal list.
- Support viewing, editing, and deleting saved meal entries.
- Recalculate daily totals after meal changes.
- Provide clear empty, loading, pending-sync, and failure states.

### 5.7 Scan quota and asynchronous work

- Enforce three successful photo analyses per user per day for trial and subscribed users.
- Failed analyses do not consume quota.
- Preserve a scan draft on transient provider or network failure and offer retry or manual search.
- Use idempotent scan creation and meal saving so retries do not create duplicate meals or consume quota twice.
- Show progress while a Trigger.dev job runs and expose a recoverable final failure state.

### 5.8 Subscription

- Offer one subscription tier in v1 with a seven-day free trial.
- Trial auto-renews unless canceled; clearly show renewal details before starting.
- Support Apple and Google in-app subscriptions, restore, cancellation/expiration handling, and server-verified entitlement.
- Require an active entitlement after trial expiry.
- Subscription price and billing period are not yet chosen.

## 6. Data entities

Logical entities expected for v1:

- **User profile:** Clerk user reference, age, gender selection, height, weight and unit, activity level, goal, pace, target settings, and timestamps.
- **Food:** canonical name, aliases, region/cuisine labels, food type, nutrient facts, units, serving basis, source, rights/provenance, and timestamps.
- **Recipe variant:** recipe name, region/style, ingredients and amounts, calculated nutrient basis, source, and distinction from other variants.
- **Meal:** owner, meal time/date, image reference, creation/update state, and source flow (photo, barcode, or manual).
- **Meal item:** food/recipe reference or labeled estimate, portion amount/unit, nutrient snapshot used for diary totals, and user corrections.
- **Scan job:** owner, status, request idempotency key, image reference, model identification, candidate matches/confidences, errors, and quota outcome.
- **Subscription entitlement:** owner, store/provider identifiers, state, trial/renewal dates, and processed notification/event identifiers.

PostgreSQL is the source of truth for user data, catalog records, diary records, scan state, and normalized entitlement state. ImageKit stores image assets. Clerk is authoritative for authentication identity; app records reference the Clerk subject.

## 7. Architecture and integrations

- **Mobile app:** React Native with Expo for iOS and Android.
- **API:** Expo Router API routes, hosted on Expo Hosting as selected by the product owner. Routes authenticate requests, authorize records, validate inputs, enforce quota, and enqueue scan jobs.
- **Authentication:** Clerk.
- **Database/search:** Neon PostgreSQL with pgvector.
- **Photo storage:** ImageKit.
- **Recognition:** OpenAI model selected for food/photo recognition; model output is input to matching, not a nutrition authority.
- **Background work:** Trigger.dev for scan processing, retry, and job status.
- **Monitoring:** Sentry for app/API errors, with privacy-conscious product/operational events for scan outcomes, match confidence, corrections, cost, and subscription conversion.
- **Billing:** Apple and Google in-app subscription systems. Exact subscription implementation/provider abstraction is undecided.

Expo documents API routes as server-executed and requiring a deployed server; current documentation describes native deployment support as alpha. Production suitability must be verified before dependent implementation is committed.

## 8. Privacy, security, and reliability

- Keep OpenAI and other privileged API credentials out of the mobile bundle.
- Verify identity and authorization server-side on all protected endpoints.
- Restrict saved image access to the owning user through an appropriately secured delivery/upload design.
- Do not include meal photos or sensitive profile details in analytics events or routine logs.
- Support account and meal deletion across database and image storage.
- Retry transient scan failures with bounded retries; do not retry permanent validation, authorization, or quota failures.
- Make scan, quota, meal, and subscription-event processing idempotent.
- Show a recoverable draft/manual path when scan providers fail.

## 9. Success measures

V1 should be evaluated on:

- Meal logging completion rate by photo, barcode, and manual path.
- Photo scan success rate, time to result, and final failure rate.
- Catalog match confidence and frequency of user food/portion corrections.
- Coverage and successful matching for the supplied Nigerian, Ghanaian, and Kenyan catalog.
- Daily/weekly returning use and meals logged per active user.
- Trial start-to-paid conversion, subscription retention, and restore/purchase failure rates.
- Provider cost per successful scan and overall cost per active user.
- Crash-free sessions and API error rates in Sentry.

Numerical launch targets are not yet specified.

## 10. Assumptions and open questions

These items remain to be resolved and should not be silently guessed during implementation:

1. Calorie-target formula and how the `other` gender choice affects its calculation.
2. Subscription price, billing period, and concrete Apple/Google purchase implementation.
3. Barcode/package-food data source, coverage, rights, and cost.
4. Food dataset format, nutrient completeness, provenance/usage rights, and recipe serving definitions.
5. Expo SDK/Router versions and verified production compatibility of Expo Hosting API routes with native clients.
6. Launch languages/localization and portion unit conventions.
7. AI, image, hosting, and database cost thresholds for alerts; no cost ceiling is set yet.
8. Numerical success targets and expected launch scale.
9. Data retention details for abandoned photo scans and failed uploads.
