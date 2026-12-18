# ASTRA AI · Phase 4 AI Chat

ASTRA AI is a mobile-first astrology platform with Firebase Authentication, private Firestore conversation storage, and server-side Gemini chat for five clearly disclosed AI personas. The five-minute trial timer, paid consultations, wallet changes, payments, and billing are not active.

## Run locally

Use Node.js 24.x for the Firebase Admin runtime used by this deployment. Firebase Admin's
`jwks-rsa` dependency is pinned to 3.2.2 to avoid an ESM-only dependency in server functions.

1. Copy `.env.example` to `.env.local`.
2. Set the Firebase web app and Admin SDK values, plus `GEMINI_API_KEY` and a currently supported `GEMINI_MODEL`.
3. Install dependencies and start the app:

```bash
npm install
npm run dev
```

Use `npm run build` for a production build, `npm run typecheck` for TypeScript, and `npm run test:ai` for the focused response-safety and request-validation tests.

## Firebase project setup

1. Create a Firebase project and register a Web app.
2. In **Authentication → Sign-in method**, enable Google, Phone, and Anonymous providers. Add the development and production domains to Authorized domains.
3. Create a Cloud Firestore database.
4. Copy `.env.example` to `.env.local`. Set the `NEXT_PUBLIC_FIREBASE_*` values from the Web app config. These are client configuration values, not service-account credentials.
5. Create a service account with only the Firebase Authentication and Firestore permissions required by this app. Set `FIREBASE_ADMIN_PROJECT_ID`, `FIREBASE_ADMIN_CLIENT_EMAIL`, and `FIREBASE_ADMIN_PRIVATE_KEY`. These variables must remain server-only; never add a `NEXT_PUBLIC_` prefix.
6. Change the default project in `.firebaserc` to your Firebase project, then deploy the restrictive rules:

```bash
firebase use <your-project-id>
firebase deploy --only firestore:rules
```

For phone sign-in, Firebase uses its reCAPTCHA flow and sends real verification SMS messages. Configure test phone numbers in Firebase before using production phone numbers during development.

## Gemini setup

1. Create a Gemini API key in Google AI Studio and set it as `GEMINI_API_KEY` in `.env.local`. Do not prefix it with `NEXT_PUBLIC_` or commit it.
2. Set `GEMINI_MODEL` to a model available to your Gemini API project. The example in `.env.example` is only a starting point; the server does not hardcode a model name.
3. Restart the Next.js server after changing environment variables.
4. The server uses Google's official `@google/genai` SDK and the Interactions API. Requests set `store: false`; user conversations are persisted only in this app's Firestore structure. The model response is buffered for server-side safety checks before validated text is streamed to the browser.

AI chat requires both Firebase Admin and Gemini configuration. Without either provider, the app returns an explicit sign-in/configuration error rather than simulating a response.

## Local emulator

Install the Firebase CLI and a supported Java runtime, then start the configured Auth and Firestore emulators:

```bash
firebase emulators:start --only auth,firestore
```

For emulator-only development, set `NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099`, `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099`, and `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080`. Set the web and Admin project IDs to `demo-ai-astro` (matching `.firebaserc`), and use non-secret placeholder web values such as `demo-api-key` and `1:123:web:demo`. When both Admin emulator endpoints are set, service-account credentials are not required. Run the app in a second terminal with `npm run dev`. Emulator sign-in does not send SMS or access production data.

## Authentication and access control

- Firebase client persistence uses browser-local Firebase Auth state. The server exchanges Firebase ID tokens for five-day, HttpOnly, SameSite session cookies and verifies them on protected routes.
- Google, phone OTP, and guest flows all create or resume a Firebase UID. Profile documents are created by trusted server code; passwords and OTPs are never stored in Firestore.
- `/dashboard` requires a valid session. `/admin` additionally requires the server-issued Firebase custom claim `role: "admin"`. A Firestore profile field alone never grants admin access.
- Grant or remove an admin role using a trusted operator environment and a Firebase UID:

```bash
npm run admin:set-role -- <firebase-uid>
npm run admin:set-role -- <firebase-uid> --remove
```

The command revokes existing refresh tokens; the user must sign in again for the change to take effect. Never expose the service-account key or run this command with untrusted input.

## Firestore paths and rules

- `users/{uid}` — server-created account profile
- `users/{uid}/chats/{chatId}` — owner-readable, server-write-only chat records
- `users/{uid}/conversations/{conversationId}` — server-managed conversation metadata, summary, and one selected AI consultant
- `users/{uid}/conversations/{conversationId}/messages/{messageId}` — server-managed ordered user/assistant turns
- `users/{uid}/birthInformation/profile` — optional birth details saved only with explicit consent; not sent to Gemini or used to calculate a chart in Phase 4
- `users/{uid}/transactions/{transactionId}` — owner-readable, server-write-only records; Phase 2 creates none
- `users/{uid}/trial/status` — owner-readable, server-write-only one-time trial status
- `trialClaims/{sha256}` — server-only claim guard keyed by a verified phone hash when available, otherwise by Firebase UID
- `aiConfiguration/runtime` and `aiConfiguration/personas/items/{slug}` — admin-only model, limits, and persona configuration
- `astrologyKnowledge/{articleId}` — admin-managed retrieval notes with source/type and uncertainty metadata
- `serverRateLimits/{sha256}` — server-only per-account request windows for chat and conversation creation

The rules in `firestore.rules` deny client reads and writes to conversations, messages, birth information, AI configuration, knowledge articles, rate-limit records, and all other unlisted data. Chat APIs verify the existing HttpOnly Firebase session cookie, use the session UID for all paths, check ownership, validate inputs, and write through the Admin SDK. The browser cannot supply a UID or admin role. Only Firebase custom-claim admins can use `/api/admin/ai-config` and `/api/admin/knowledge`.

Seed the initial editorial knowledge notes using a configured trusted server environment:

```bash
npm run knowledge:seed
```

The notes are educational/traditional summaries authored for ASTRA AI, not citations to scientific evidence. Retrieval filters by the persona's configured knowledge categories and ranks matching terms, including Bengali and Hindi keywords. No personal birth-chart calculation engine is connected.

The five-minute trial is an atomic, one-time eligibility grant checked on the server. It is not a running chat timer; consultation use, AI responses, wallet debits, and billing are not implemented. Verified phone hashes reduce ordinary account-switch reuse; UID fallback cannot prevent all multi-account abuse.

## Verification

Run:

```bash
npm run test:ai
npm run typecheck
npm run build
```

Provider sign-in, persistent chat, Firestore ownership/rules, rate limits, admin endpoints, and Gemini generation need configured Firebase/Gemini credentials. Firestore/Auth emulator tests additionally require the emulators and a supported Java runtime. These live integrations were not testable without those local services and credentials.

## Phase 4 limits

- Google, phone OTP, guest sign-in, logout, and protected routes continue to use the existing Firebase implementation.
- Authenticated users can create persistent conversations with Acharya Dev, Meera, Vikram, Tara, and Aryan; change response language among English, Hindi, and Bengali; load earlier messages; retry failed responses; and see recent chats on the dashboard.
- The admin dashboard still displays fictional sample metrics and records. Protected server APIs provide persona/runtime configuration and knowledge CRUD; user management, reporting, wallet management, payments, and billing are not implemented.
- Rate limiting is per Firebase UID in Firestore. Configure Firestore TTL on the `expiresAt` field in `serverRateLimits` if automatic cleanup is desired.
- The AI does not calculate birth charts, draw physical tarot cards, guarantee predictions, or use saved birth information. It must not be used for medical, legal, or financial decisions.
- Safety checks use bounded phrase-based validation plus model instructions; they reduce risk but cannot guarantee that every generated answer is correct or harmless. Review AI output before production use.

