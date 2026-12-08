# Prelegal Project

## Overview

This is a SaaS product to allow users to draft legal agreements based on templates in the templates directory.
The user can carry out AI chat in order to establish what document they want and how to fill in the fields.
The available documents are covered in the catalog.json file in the project root, included here:

@catalog.json

The target is all document types via AI chat, with full user authentication and document persistence. See "Current status" below for what is built so far.

Note: the `filename` values in the root catalog.json (e.g. `Mutual-NDA.md`) don't match the actual files in templates/, which are lowercase (e.g. `mutual-nda.md`). templates/catalog.json has the real ids and file names.

## Development process

When instructed to build a feature:
1. Use your Atlassian tools to read the feature instructions from Jira
2. Develop the feature - do not skip any step from the feature-dev 7 step process
3. Thoroughly test the feature with unit tests and integration tests and fix any issues
4. Submit a PR using your github tools

## AI design

When writing code to make calls to LLMs, use your Cerebras skill to use LiteLLM via OpenRouter to the `openrouter/openai/gpt-oss-120b` model with Cerebras as the inference provider. You should use Structured Outputs so that you can interpret the results and populate fields in the legal document.

The OPENROUTER_API_KEY goes in the .env file in the project root. The start scripts pass .env to the container at run time; it is never copied into the image.

## Technical design

The entire project should be packaged into a Docker container.  
The backend should be in backend/ and be a uv project, using FastAPI.  
The frontend should be in frontend/  
The database should use SQLLite and be created from scratch each time the Docker container is brought up, allowing for a users table with sign up and sign in.  
The frontend is statically exported (`output: "export"`, `trailingSlash: true`) and served by FastAPI. Static export rules out server-only Next.js features: no API routes, server actions, middleware, rewrites, `cacheComponents`/partial prerendering, or dynamic routes without `generateStaticParams`. All server logic goes in the FastAPI backend under `/api`.  
There should be scripts in scripts/ for:  
```bash
# Mac
scripts/start-mac.sh    # Start
scripts/stop-mac.sh     # Stop

# Linux
scripts/start-linux.sh
scripts/stop-linux.sh

# Windows
scripts/start-windows.ps1
scripts/stop-windows.ps1
```
Backend available at http://localhost:8000

## Current status

Implemented so far (PL-2 to PL-6):
- **Frontend** (Next.js 16.4 + Tailwind 4 + vitest): one builder at `/` (`components/DocumentBuilder.tsx`): an AI chat (`components/ChatPanel.tsx`, `lib/chat/api.ts`) that picks a document and fills it in, a live preview, and PDF download via `@react-pdf/renderer`. Read frontend/AGENTS.md before writing Next.js code.
- **Documents**: all 11 templates in `templates/catalog.json` are supported. The Mutual NDA keeps its typed cover-page form (`NdaDocument`, `lib/nda/`, text bundled from `templates/mutual-nda.md`). Every other document is generic (`AgreementDocument`, `lib/documents/`): its catalog `variables` become a name-to-value map shown as a "Key Terms" table, followed by the full template text (`lib/documents/parse.ts` parses the markdown; `templates.ts` lazy-loads it with `?raw`). Values are kept per variable name, so they carry over when the user switches documents. A new document needs only a catalog.json entry and a loader in `lib/documents/templates.ts`.
- **Fake login**: `/login` accepts any name and email and stores them in localStorage (`frontend/lib/auth/session.ts`). `AuthGate` redirects signed-out users and `UserBar` signs out. There is no real authentication yet.
- **Backend** (`backend/`): `app/main.py` has a `create_app()` factory that includes the `/api` router (`app/api/`: `/api/health`, `/api/chat`, plus a JSON 404 catch-all) and then mounts the static frontend at `/`. Add feature routers in `app/api/__init__.py`.
- **AI chat**: `POST /api/chat` is stateless. The browser sends the conversation plus `{documentId, nda, values}` and gets back `{reply, documentId, nda, values}`. `documentId` is null until the user has chosen a document; the assistant explains that unsupported documents (e.g. a lease) can't be generated and offers the closest catalog document. `app/llm.py` is the only module that imports LiteLLM (`complete_structured`). The model, provider routing and timeout are set in `app/config.py`. `app/assistant.py` holds the structured-output model and the system prompt, which lists the catalog, the still-missing fields, and requires a follow-on question whenever something is missing. `app/catalog.py` reads `templates/catalog.json` (the Docker image copies `templates/`). `app/nda.py` holds the NDA field models, which mirror `frontend/lib/nda/types.ts`, so a field change must be made in both files. The models clamp years to 1–99, blank invalid dates, and cap text at 2,000 characters. The model returns variables as a `{name, value}` list (Structured Outputs can't take free-form maps); the API turns it into a map and drops names the document doesn't have. A missing `OPENROUTER_API_KEY` gives a 503, and an LLM failure gives a 502 (the real cause is only in the backend log, e.g. `docker logs prelegal`; an OpenRouter 402 `in_flight_budget_exhausted` means too little credit, retry after ~2 minutes or add credits). Tests never call the real LLM: an autouse fixture in `tests/conftest.py` blocks it. The chat needs the backend on the same origin, so run the app with the start scripts, because `npm run dev` alone has no `/api`.
- **Database**: `app/db.py` deletes and recreates SQLite with a `users` table on every startup. The table is not used yet. The path comes from `PRELEGAL_DB_PATH`, the static dir from `PRELEGAL_STATIC_DIR`, and the templates dir from `PRELEGAL_TEMPLATES_DIR`.
- **Docker**: a multi-stage `Dockerfile` (Node build, then Python + uv runtime), plus the start/stop scripts above.
- **Tests**: `cd frontend && npm test`, `cd backend && uv run pytest`.

Not built yet: real sign up and sign in, and document persistence.
