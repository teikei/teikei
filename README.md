**Production**

![Embed CI](https://github.com/teikei/teikei/actions/workflows/embed-ci.yml/badge.svg)
![API CI](https://github.com/teikei/teikei/actions/workflows/api-ci.yml/badge.svg)
![Admin CI](https://github.com/teikei/teikei/actions/workflows/admin-ci.yml/badge.svg)
![Map CI](https://github.com/teikei/teikei/actions/workflows/map-ci.yml/badge.svg)

**Preview**

![Embed CI](https://github.com/teikei/teikei/actions/workflows/embed-ci.yml/badge.svg?branch=preview)
![API CI](https://github.com/teikei/teikei/actions/workflows/api-ci.yml/badge.svg?branch=preview)
![Admin CI](https://github.com/teikei/teikei/actions/workflows/admin-ci.yml/badge.svg?branch=preview)
![Map CI](https://github.com/teikei/teikei/actions/workflows/map-ci.yml/badge.svg?branch=preview)

# Teikei

Teikei is a web application and API that maps community-supported agriculture (CSA, _Solawi_) in Germany, Switzerland and Austria, based on crowdsourced data. Farms, depots and initiatives are added and maintained by the people who run them.

Teikei powers the map at **[ernte-teilen.org](https://ernte-teilen.org)**. Open the map directly at **[ernte-teilen.org/karte](https://ernte-teilen.org/karte/#/)**.

![The Teikei map showing a farm's profile and the depots it delivers to](screenshot.jpg)

## Partner organizations

- [Ernte teilen](https://ernte-teilen.org)
- [Netzwerk Solidarische Landwirtschaft](https://www.solidarische-landwirtschaft.org) (Germany)
- [Kooperationsstelle für solidarische Landwirtschaft](https://www.solawi.ch) (Switzerland)
- [FRACP – Fédération romande d'agriculture contractuelle de proximité](https://www.fracp.ch) (Switzerland)
- [Solawi Leben](https://www.solawi-leben.at) (Austria)

## Overview

The repository is a monorepo built on npm workspaces and Lerna. It has four packages:

| package                            | what it is                                | stack                                        |
| ---------------------------------- | ----------------------------------------- | -------------------------------------------- |
| [`packages/embed`](packages/embed) | the map frontend, in active development   | Svelte 5, SvelteKit, shadcn-svelte, MapLibre |
| [`packages/api`](packages/api)     | the REST API and background jobs          | Node, Feathers, Express, Kysely, PostgreSQL  |
| [`packages/admin`](packages/admin) | the admin panel for content moderation    | React, react-admin, MUI                      |
| [`packages/map`](packages/map)     | the legacy map frontend, being phased out | React, Redux, Leaflet                        |

### Embed: `packages/embed`

The new map frontend, a rewrite of the legacy map. It is a SvelteKit application running as a single page app with a hash router, built with [shadcn-svelte](https://www.shadcn-svelte.com/) components, Tailwind and [MapLibre](https://maplibre.org/). Translations are handled with Paraglide.

It builds two artifacts:

- the **embed**: the complete map application, which partner websites embed into their own pages
- standalone **widgets**: small components that can be placed on external sites. The search widget is currently in use on [ernte-teilen.org](https://ernte-teilen.org)

See [`packages/embed/README.md`](packages/embed/README.md) for its code organization and build details.

### API: `packages/api`

A [Feathers](https://feathersjs.com/) application on [Express](https://expressjs.com/) that exposes a JSON REST API for the map and separate admin endpoints for the admin panel. Data is stored in [PostgreSQL](https://www.postgresql.org/). Queries are written with [Kysely](https://kysely.dev/), migrations and seeds with [knex](https://knexjs.org/). Recurring jobs (login reminders, email campaigns, audit emails, search index refresh) run on `node-schedule`.

The source is TypeScript that Node runs directly through type stripping, so the API has no build step.

Each resource is split into three layers, and each layer is a factory that takes the database handle and builds the layer below it:

```mermaid
flowchart TD
    clients["embed · map · admin"] -->|HTTP / JSON| feathers

    subgraph api["packages/api"]
        feathers["Feathers app<br/>authentication, authorization hooks"]
        controllers["<b>Controllers</b> · src/services<br/>parse params, serialise responses,<br/>map database errors"]
        domains["<b>Domains</b> · src/domain<br/>validation, transactions,<br/>business rules"]
        repositories["<b>Repositories</b> · src/repositories<br/>Kysely queries, relations,<br/>row types"]
        jobs["Jobs · src/jobs<br/>node-schedule"]

        feathers --> controllers
        controllers --> domains
        jobs --> domains
        domains --> repositories
    end

    repositories -->|Kysely| db[(PostgreSQL)]
    migrations["Migrations & seeds · db/<br/>knex"] --> db
```

- **Controllers** own the Feathers transport: they turn request params and bodies into plain, typed arguments and serialise the records they get back.
- **Domains** hold validation, the transaction boundary and rules that span repositories. They know nothing about Kysely, `pg` or Feathers, which ESLint enforces.
- **Repositories** own persistence: Kysely queries, joins, Feathers query translation and the row types the other layers use.

The full rules for each layer are in [`AGENTS.md`](AGENTS.md#packagesapi-implementation-rules).

### Admin: `packages/admin`

The admin panel lets moderators and administrators review and manage entries, users, badges, email campaigns and jobs. It is a [react-admin](https://marmelab.com/react-admin/) app built with Vite that talks to the admin endpoints of the same API.

### Map (legacy): `packages/map`

The original map frontend, a React/Redux app with Leaflet. It is being replaced by `packages/embed` and only receives production hotfixes. It is still useful as a reference for the rewrite.

## Getting started

### Requirements

- Node 24 and npm 11 (see `.nvmrc`)
- Docker, which runs the development database (PostgreSQL 16)

### Get the code

```sh
git clone https://github.com/teikei/teikei
cd teikei
npm install
```

### Configure environment variables

All packages read their settings from a single `.env` file in the repository root.

1. Copy the sample and fill in the values you need:

   ```sh
   cp .env.sample .env
   ```

2. Symlink it into every package:

   ```sh
   scripts/link-env.sh
   ```

   This creates `packages/{api,admin,map,embed}/.env` as symlinks to `../../.env`, so you only ever edit the root file.

When you work in a git worktree that has no `.env` of its own, `link-env.sh` links the root `.env` to one from another checkout: the path you pass as an argument, `$TEIKEI_ENV_SOURCE`, or the first sibling worktree that has one. Run `scripts/link-env.sh --help` for details.

### Development

The development commands start PostgreSQL in a Docker container, run the migrations and load fresh test data on every start. Make sure Docker is running first.

| command              | starts                                 | URLs                                                   |
| -------------------- | -------------------------------------- | ------------------------------------------------------ |
| `npm run dev`        | database, API and the embed map        | map http://localhost:3000, API http://localhost:3030   |
| `npm run dev:admin`  | database, API and the admin panel      | admin http://localhost:4000, API http://localhost:3030 |
| `npm run dev:legacy` | database, API and the legacy map       | map http://localhost:3000, API http://localhost:3030   |
| `npm run db`         | only the database, migrated and seeded |                                                        |

`npm run dev:no-db` and `npm run dev:admin:no-db` start the apps against a database that is already running.

### Test data

The seeds create these users:

| username               | password | roles      |
| ---------------------- | -------- | ---------- |
| superadmin@example.com | admin    | superadmin |
| admin@example.com      | admin    | admin      |
| user@example.com       | admin    | user       |

The development commands seed the database automatically. To seed it by hand, run `npm run seed:run` in `packages/api`.

### Database migrations

See [`CONTRIBUTING.md`](CONTRIBUTING.md#database-migrations) for how to add a migration and regenerate the Kysely types.

### Tests, linting and formatting

| command                        | what it runs                                            |
| ------------------------------ | ------------------------------------------------------- |
| `npm test` in `packages/api`   | API tests (Vitest, against the test database)           |
| `npm test` in `packages/embed` | embed unit tests and Playwright tests with a mocked API |
| `npm run e2e:integration`      | embed Playwright tests against a real API and database  |
| `npm run webtests`             | Playwright tests for the legacy map                     |
| `npm run lint`                 | ESLint across all packages                              |
| `npm run format`               | Prettier across all packages                            |

### Build for production

`npm run build` builds every package, or run it inside a single package. `packages/api` has no build step.

### Deployment

- Every package is deployed to Dokku from this repository, one app per package and environment. The `.dokku-monorepo` file maps an app to its subfolder by **substring match** on the app name, first match wins — so `teikei-map` and `teikei-map-preview` build from `packages/map`, and `teikei-embed` and `teikei-embed-preview` build from `packages/embed`. Keep the `map` entry last, otherwise it would swallow other names.

  | package          | preview (branch `preview`) | production (branch `main`) |
  | ---------------- | -------------------------- | -------------------------- |
  | `packages/api`   | `teikei-api-preview`       | `teikei-api`               |
  | `packages/map`   | `teikei-map-preview`       | `teikei-map`               |
  | `packages/embed` | `teikei-embed-preview`     | `teikei-embed`             |
  | `packages/admin` | `teikei-admin-preview`     | `teikei-admin`             |

- The API is deployed to Dokku via the Node.js buildpack and runs straight from `src`, without a build step. Its apps (`teikei-api`, `teikei-api-preview`) must therefore have `NPM_CONFIG_PRODUCTION=true` set, so that devDependencies never end up in the deployed image. Everything the API needs at runtime belongs in `dependencies`.
- The frontend apps do need their devDependencies to build, so do **not** set this globally.
- `packages/embed` builds to `build/` via `adapter-static`, so its apps need `NGINX_ROOT=build`. `VITE_API_URL` is baked in at build time and must be set per app — the committed `.env` fallback points at the preview API, so a production app without it would silently talk to preview.

## Contributing

Development happens on the `preview` branch, which deploys to the preview environment; `main` is production. Pull requests go against `preview`.

We use GitHub issues to plan features and track bugs. If you want to help, open issues are a good place to start. Before working on a bigger feature, please get in touch with us first so we can coordinate. See [`CONTRIBUTING.md`](CONTRIBUTING.md) for more.

- Coding conventions and the rules for each package are in [`AGENTS.md`](AGENTS.md).
- Feature specifications live in [`openspec/`](openspec), managed with [OpenSpec](https://github.com/Fission-AI/OpenSpec).

## Report a bug

Bugs and feature requests can be filed as [issues on GitHub](https://github.com/teikei/teikei/issues). Please include as much information as possible, including steps to reproduce the problem.

## Authors & contributors

- [Simon Jockers](https://github.com/sjockers)
- [Christian Rijke](https://github.com/crijke)

## Alumni

- [Tobias Preuss](https://github.com/johnjohndoe)
- [Daniel Mack](https://github.com/zonque)
- Charis Braun
- Maria Dolecek

## License

- The Teikei source code is released under the [AGPL 3.0](https://www.gnu.org/licenses/agpl-3.0.html)
- Assets in this repository are released under the [Attribution-ShareAlike 4.0 International CC license](http://creativecommons.org/licenses/by-sa/4.0/)
