# AGENTS.md

Guidelines and conventions for AI agents and contributors working on **node-mdm**.

---

## 1. Git Flow & Commit Rules

- **Always work on a branch**: Before making any edits, switch to or create a branch following Git Flow naming:
  - `feature/<short-description>` for new features or enhancements
  - `fix/<short-description>` for bug fixes or runtime/build fixes
  - `docs/<short-description>` or `chore/<short-description>` when appropriate
  - Never commit directly to `main`.
- **Small, atomic commits**:
  - Commit each significant, self-contained change separately.
  - Do **not** bundle multiple unrelated features or large multi-topic changes into a single commit.
  - Follow [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`.
- **Verify before committing**: Run `pnpm test` and `pnpm build` (and `pnpm lint` / `pnpm prettier` when relevant) before committing code changes.

---

## 2. Project Overview

**node-mdm** is a TypeScript + Express.js RESTful API for Master Data Management (MDM) backed by PostgreSQL using an EAV + `JSONB` schema.

### Directory Layout
- `src/` — Application source code
  - `src/app.ts` — Express app wiring & middleware registration
  - `src/index.ts` — Server startup & graceful shutdown
  - `src/db.ts` — PostgreSQL connection pool (`pg`)
  - `src/config/` — Environment & application configuration
  - `src/middlewares/` — Health check, logging, favicon, 404 & error handlers
  - `src/routes/v1/` — Versioned API routes, controllers, services, transformers, Swagger spec
  - `src/utils/` — Logger (`winston`), custom error classes, shared helpers
- `migrations/` — Flyway SQL migrations (`V1__...sql`, `V2__...sql`, ...)
- `docs/` — Co-development documentation
  - `docs/ideas/` — Rough brainstorming notes
  - `docs/specs/` — Scoped feature specifications & API/DB designs
  - `docs/backlog/` — Prioritized task & improvement checklists (e.g., `improvements.md`)
  - `docs/adr/` — Architecture Decision Records

---

## 3. Commands & Tooling

Use **`pnpm`** as the package manager (Node.js `>=18`).

| Command | Purpose |
| --- | --- |
| `pnpm install` | Install dependencies |
| `pnpm dev` | Start development server with `nodemon` + `ts-node` |
| `pnpm build` | Compile TypeScript to `dist/` |
| `pnpm test` | Run Jest test suite with coverage summary |
| `pnpm test:watch` | Run Jest in watch mode |
| `pnpm lint` | Run ESLint on `src/` |
| `pnpm prettier` | Check Prettier formatting on `src/**/*.ts` |
| `docker compose up -d` | Start PostgreSQL, Flyway migrations, and Adminer (`:8081`) |

---

## 4. Coding Conventions

- **Formatting**: 2-space indent, single quotes, semicolons, ES5 trailing commas (`.prettierrc`).
- **Async route handlers**: Always wrap Express `async` controllers with `asyncHandler` (or forward errors to `next(err)`) so rejected promises reach centralized error middleware.
- **Error handling**: Use custom error classes in `src/utils/custom-errors.ts` (`BadRequest`, `ResourceNotfound`, `Conflict`, etc.). Never leak raw internal/database error details in production `500` responses.
- **Database**:
  - Use parameterized SQL queries (`$1`, `$2`, ...) via `src/db.ts`.
  - Schema changes must go into new versioned Flyway migration files in `migrations/`.
- **Backlog tracking**: When completing items from `docs/backlog/improvements.md`, mark their checkboxes `[x]`.
