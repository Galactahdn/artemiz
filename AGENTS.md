# AGENTS.md

Artemiz is a small business management app (products, orders, clients, deliveries, production,
commissions). UI text and most code identifiers are in Spanish. There is no workspace tooling — two
independent Node packages, each with its own `node_modules` and lockfile. Install and run each separately.

## Layout

- **Root** — React 19 + Vite + TypeScript frontend. Source in `src/` (`componentes/`, `paginas/`,
  `servicios/`, `contexto/`, `utilidades/`). Dev server is Vite's default port (5173).
- **`artemiz-back-nest/`** — the active and only backend: NestJS + TypeORM/`pg` on PostgreSQL.
  Global route prefix `api`, listens on port **3000**.
- **`database/BD`** — current hand-written schema (enums, tables, indexes, seed users). Applied
  manually; TypeORM runs with `synchronize: false` and there are no migrations.
- **`database/*.sql`** — one-off upgrade scripts for databases created from older versions of `BD`,
  not files that run automatically.

## Commands

Frontend (repo root): `npm run dev` · `npm run build` (`tsc -b && vite build`) · `npm run lint`
(oxlint) · `npm run preview`

Nest backend (`artemiz-back-nest/`):
- `npm run start:dev` (watch) · `npm run build` · `npm run start:prod`
- `npm test` (vitest, all `*.spec.ts`) · `npx vitest run src/path/file.spec.ts` (single file)
- `npm run test:watch` · `npm run test:cov` · `npm run test:e2e` (`*.e2e-spec.ts`)
- `npm run lint` (`oxlint --type-aware src/ test/`) · `npm run format` (prettier)

Run backend commands from `artemiz-back-nest/`: Nest loads `.env` from the current working directory.

## Setup / environment

- Create database `BD_Artemiz`, then apply `psql -f database/BD`. It needs the `pgcrypto` extension
  (`crypt`/`gen_salt` used for password hashing). `BD` creates types/tables unconditionally, so it is
  for a fresh database; use the upgrade scripts on an existing older one.
- Seed logins in `BD`: `admin` / `admin123`, `ventas` / `ven12345`, `logistica` / `log12345`.
- The Nest backend needs a `.env` with `PORT, DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME,
  JWT_SECRET`. `.env` is gitignored in `artemiz-back-nest/`. Login signing fails without
  `JWT_SECRET`; only the JWT strategy has a development fallback secret.
- Frontend API URLs are **hardcoded** to `http://localhost:3000/api`: the axios instance in
  `src/servicios/api.ts` plus the login call in `src/paginas/Login.tsx`. There is no env var and no
  Vite proxy, so the backend must be on port 3000 (CORS is enabled server-side).
- `npm run test:e2e` boots the full `AppModule`, so it needs the live PostgreSQL database. The e2e
  test bypasses `main.ts`, so it does **not** get the global `api` prefix or validation pipe.

## Nest backend conventions

- **Auth is global**: `JwtAuthGuard` and `RolesGuard` are registered as `APP_GUARD`s. Endpoints are
  JWT-protected by default. Use `@Public()` for unauthenticated routes (currently login and root) and
  `@Roles(...)` to restrict roles; no `@Roles` means any authenticated role may call it.
- **Data access is mixed** — match the module you touch. `AuthService` and `ClientesService` use the
  raw `pg` `Pool` via `@Inject('PG_POOL')`; every other service uses TypeORM repositories/entities.
- Stock, order totals, and delivery commissions are computed in application services inside
  transactions; there are no DB triggers. `PedidosService` enforces strictly one-step state
  transitions (`Pendiente → Diseno → Sublimado → Costura → Listo_para_entrega → Entregado`).
- Entities map camelCase props to snake_case columns explicitly (e.g. `@Column({ name: 'precio_venta' })`).
  If you change the schema, edit `database/BD` and the entity by hand — nothing auto-syncs.
- PostgreSQL `numeric` columns are returned as strings at runtime despite entity `number` types.
  Follow the existing `Number(...)` conversions before arithmetic.
- Global `ValidationPipe({ whitelist: true, transform: true })`; request shapes live in each
  module's `dto/`.
- Roles and order states are duplicated on both sides — keep in sync: frontend `src/types.ts` vs
  Nest `src/common/enums/rol.enum.ts`, `src/common/enums/categoria-tarea.enum.ts`, and
  `src/pedidos/enums/estado-pedido.enum.ts`.
- Tests use **vitest, not jest**, despite `@types/jest` and `"types": ["node","jest"]` in
  `tsconfig.json`. `vitest.config.ts` runs `**/*.spec.ts`; `vitest.config.e2e.ts` runs
  `**/*.e2e-spec.ts`.
- Module resolution is `nodenext`. `app.controller.ts`, `app.service.ts`, and tests import relatives
  with a `.js` extension; most other files do not. Keep each file's existing style.

## Other gotchas

- Only `artemiz-back-nest/` is a git repo, and it has no commits yet. The repo root is **not**
  version-controlled, so git commands run from the root will fail.
- Root `package.json` carries stray `@nestjs/*`, `typeorm`, and `passport` deps the frontend does not
  use — don't assume they're relevant to frontend work.
- Routing and role gates live in `src/App.tsx` + `src/componentes/ProtectedRoute.tsx`; post-login
  landing is decided by `src/utilidades/rutaInicio.ts`.
