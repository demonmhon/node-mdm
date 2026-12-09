# Node MDM — Improvement Backlog

> Prioritized list of bug fixes, core MDM features, security/production hardening, and developer experience improvements identified from a codebase review.

---

## P0 — Immediate Bugs & Runtime Issues

- [ ] **Fix Express 4 async error handling**
  - **Context**: Express 4 (`^4.18.2`) does not automatically forward rejected promises from `async` route handlers to error middleware, causing unhandled promise rejections and hanging requests.
  - **Affected files**:
    - `src/routes/v1/controllers/data-controller.ts` (`getById` throws `BadRequest` / `ResourceNotfound` without `try/catch` + `next(err)`).
    - `src/routes/v1/controllers/manage-controller.ts` (`getAllCollectionById` lacks error forwarding and returns `200 { total: 0, data: [] }` instead of `404` when not found).
  - **Suggestion**: Introduce an `asyncHandler` utility wrapper for all async controllers (or upgrade to Express 5).

- [ ] **Fix middleware registration order**
  - **Context**: `src/app.ts` registers `errorsMiddleware()` *before* `errorNotFoundMiddleware()`.
  - **Suggestion**: Register `errorNotFoundMiddleware()` *before* `errorsMiddleware()` so 404s flow cleanly ahead of centralized error handling.

- [ ] **Map PostgreSQL errors & avoid leaking internal error details**
  - **Context**: In `src/middlewares/errors.ts`, unhandled errors fall through to `500` and return raw `err.message`. Inserting a duplicate collection `key` (`pg` code `23505`) returns a `500` instead of `409 Conflict`.
  - **Suggestion**: Add a `Conflict` custom error, map Postgres error codes (`23505`, `23503`, `22P02`) cleanly, and return a generic message on `500` in production while logging the full stack trace via Winston.

- [ ] **Fix TypeScript `@/*` path aliases in production builds**
  - **Context**: `tsconfig.json` defines `"@/*": ["src/*"]`, but `npm run build` runs plain `npx tsc`, which does not rewrite path aliases in `dist/`. Running compiled JS fails with `MODULE_NOT_FOUND`.
  - **Suggestion**: Add `tsc-alias` to the build script (`tsc && tsc-alias`) or register `tsconfig-paths/register` at runtime.

- [ ] **Fix Docker, Docker Compose, and README mismatches**
  - `docker-compose.yml`: Add a PostgreSQL `healthcheck` and update `migrate.depends_on` to `condition: service_healthy` so Flyway doesn't fail racing DB startup.
  - `Dockerfile`: Align Node versions across builder (`node:22-slim`) and runtime (`keymetrics/pm2:18-alpine`), use `pnpm` (matching `pnpm-lock.yaml`) instead of `npm ci`, and stop copying `src/` into the runtime image.
  - `README.md`: Fix `npm run start:dev` → `pnpm dev` / `npm run dev` and align documented port (`3300`) with default `PORT` (`3000` in `src/config/index.ts`).

---

## P1 — Core MDM Features

- [ ] **Complete stubbed Collection CRUD endpoints**
  - Implement `GET /v1/data` (replace hardcoded placeholder in `src/routes/v1/controllers/data-controller.ts`).
  - Implement `GET /v1/manage/collections`, `PATCH /v1/manage/collections/:id`, and `DELETE /v1/manage/collections/:id` (soft-delete via `is_active = FALSE`).

- [ ] **Enforce `is_active` filtering in database queries**
  - **Context**: `src/routes/v1/services/collection-service.ts` does not filter by `is_active = TRUE`, so deactivated collections and items would still be served.

- [ ] **Add Attributes & Collection Items management APIs**
  - The `attributes` and `collection_items` tables already exist in `migrations/V1__Create_EAV_Tables.sql`.
  - Add endpoints for:
    - `/v1/manage/collections/:key/attributes` (list, create, update, soft-delete attributes).
    - `/v1/manage/collections/:key/items` (list, get, create, update, soft-delete items).

- [ ] **Dynamic `json_data` validation using `attributes` metadata**
  - Validate incoming `collection_items.json_data` payloads against the collection's active `attributes` (`string`, `number`, `boolean`, `date`, `dateTime`).
  - Consider adding `is_required`, `default_value`, and `validation_rules` columns to `attributes` in a future Flyway migration (`V2__...sql`).

- [ ] **Pagination, filtering, and sorting**
  - Add `page`/`limit` (or cursor) pagination, sorting, and `JSONB` field filtering on `/v1/data/:id` and `/v1/manage/collections` to leverage the existing GIN index (`idx_collection_items_json_data`).

- [ ] **Auto-update `updated_at` timestamps**
  - Add a PostgreSQL `BEFORE UPDATE` trigger via a new Flyway migration so `updated_at` stays accurate on `collections`, `attributes`, and `collection_items`.

---

## P2 — Security & Production Readiness

- [ ] **Adopt schema-based request validation**
  - Replace manual `typeof` checks in `src/routes/v1/controllers/manage-controller.ts` with `zod` schemas, including strict slug/key validation (e.g., `/^[a-z0-9-]+$/`).

- [ ] **Add authentication & authorization**
  - Separate read-only `/v1/data/*` access (public or read-only API key) from `/v1/manage/*` write operations (JWT / RBAC / admin API key).

- [ ] **Add standard HTTP security middleware**
  - Install and configure `helmet` for security headers and `express-rate-limit` for rate limiting.

- [ ] **Fail-fast environment configuration**
  - Remove hardcoded fallback database credentials in `src/db.ts` (`admin` / `password`) and validate required environment variables at startup (e.g., via `zod`).

- [ ] **Improve graceful shutdown & health/readiness checks**
  - Close the PostgreSQL connection pool (`await pool.end()`) in `gracefulShutdown` (`src/index.ts`).
  - Add a DB connectivity check (`SELECT 1`) in `src/middlewares/health.ts` (or expose `/health/live` and `/health/ready`).

---

## P3 — Type Safety, Testing & Documentation

- [ ] **Add strict domain types**
  - Define TypeScript interfaces for `Collection`, `Attribute`, and `CollectionItem` instead of `any[]` in `src/routes/v1/transformers/collection-transformer.ts` and untyped `db.query` results in `src/routes/v1/services/collection-service.ts`.
  - Fix incorrect `err: ErrorRequestHandler` parameter typing in `src/middlewares/errors.ts` (should be `Error`).

- [ ] **Expand automated test coverage**
  - Currently `src/app.test.ts` only tests `/health` and a 404 route.
  - Add unit tests for services, transformers, and validators, plus integration tests for `/v1/data` and `/v1/manage/collections`.

- [ ] **Keep OpenAPI / Swagger spec in sync**
  - Update `src/routes/v1/swagger.json` (currently still titled `express-4x-api-starter` with outdated `Collection` schemas and missing `PATCH`/`DELETE` routes).
  - Consider generating OpenAPI specs directly from Zod schemas (e.g., `@asteasolutions/zod-to-openapi`) to prevent doc drift.

- [ ] **Clean up `package.json` dependencies**
  - Remove `eslint` and `eslint-plugin-prettier` from `dependencies` in `package.json` (they are already in `devDependencies`).
