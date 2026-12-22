# Corpsum

Corpsum is a Nuxt 4 application for managing NoSketch Engine instances, queries, and
visualizations. The frontend lives in `app/`; Nitro server routes, MongoDB models, and server-side
helpers live in `server/`; shared/generated types live in `lib/`.

## Architecture

- Nuxt serves the Vue application and Nitro API from the same Node process.
- MongoDB stores users, saved queries, visualizations, NoSketch Engine instances, and per-user
  NoSketch credentials.
- The app does not call NoSketch Engine directly from the browser. Client code talks to
  `/api/noske/:instanceId/**`, and the server resolves the configured instance from MongoDB,
  checks access permissions, decrypts stored credentials when needed, and proxies the request.
- The browser uses one canonical NoSketch API contract: `public/noske.json`. When a configured
  NoSketch instance has version `bonito`, the server proxy rewrites canonical paths to the upstream
  Bonito shape before forwarding. For example, `/search/corp_info` becomes `/corp_info`, and
  `/ca/api/corpora` becomes `/corpora`. Instances with version `openapi` forward canonical paths
  unchanged.
- NoSketch Engine API types are generated from `public/noske.json` into `lib/noske-types.d.ts`.
  `public/noske-bonito.json` is generated as an upstream validation/documentation spec for the
  Bonito translation. To add another NoSketch API variant later, add its generated validation spec,
  extend the instance version enum, and register a server-side path translator.

## Requirements

- [Node.js 26.15.1 or later 26.x](https://nodejs.org/en/download)
- [pnpm 12.30.1](https://pnpm.io/installation)
- Rootless Podman with a Compose provider (`docker-compose` or the Docker Compose plugin) for the local deployment

Install pnpm with `npm install --global pnpm@12.30.1`. Corepack does not support pnpm 12. When running
package scripts, pnpm downloads the Node.js version required by `devEngines.runtime`.

## Local Development

Create the local environment file:

```bash
cp local.env.example local.env
```

Install dependencies and start Nuxt:

```bash
pnpm install
pnpm dev
```

The app runs at `http://localhost:3000` when started with `pnpm dev`.

When running Nuxt directly on the host, `DATABASE_URL` must point to a MongoDB host that the host
can resolve. If you use the Compose MongoDB service but run Nuxt with `pnpm dev`, change the host in
`DATABASE_URL` from `corpsum-mongodb` to `localhost`.

## Local Podman Deployment

The canonical local deployment uses `docker-compose.yaml`.

Before starting Compose, make sure the host directories configured in `local.env` exist:

```bash
set -a
. ./local.env
set +a
mkdir -p "$DOCKER_MONGODATA_DIR" "$DOCKER_MONGODUMPS_DIR"
```

Start the stack:

```bash
podman compose --env-file local.env up --build
```

Compose starts:

- `corpsum-mongodb`: MongoDB 7.0, exposed on `127.0.0.1:27017`. Data is in
  `DOCKER_MONGODATA_DIR` on the host.
- `corpsum-app`: the Dockerfile `dev` target, using `local.env`, exposed at
  `http://localhost:3001`.

The entire repository is mounted into the app container, so changes to translations, configuration,
public assets, and source files are visible to Nuxt. Nuxt reloads or restarts as appropriate for
the changed file. Container dependencies and generated `.nuxt` files use separate volumes,
keeping them independent of the host installation. Dependencies are installed from the lockfile on
container startup. After changing `package.json` or `pnpm-lock.yaml` while it is running, restart the
app container to install the updated dependencies:

```bash
podman compose --env-file local.env restart corpsum-app
```

To add a dependency from inside the container, run `podman compose --env-file local.env exec
corpsum-app pnpm add <package>` (or `pnpm add -D <package>` for a development dependency), then
restart the app container. The updated manifest and lockfile are written to the repository.

For Compose, `DATABASE_URL` should use the service hostname `corpsum-mongodb`, as shown in
`local.env.example`. If you want generated metadata to point at the Compose app instead of the
direct Nuxt dev server, set `NUXT_PUBLIC_APP_BASE_URL` to `http://localhost:3001` in `local.env`.

### Documentation and Nuxt Studio

Documentation lives in `content/docs/en/` and `content/docs/de/`. The
Documentation menu displays the active language's content tree. To add
a section, create a folder with an `index.md` and put its article files
alongside it. Give each page a frontmatter title. Use matching relative
paths for translations so readers can switch languages on the same article.

The home intro lives in `content/app/en/index.md` and
`content/app/de/index.md`. Edit the paragraphs in Studio to update the
matching home page. The collection prefixes and `index.md` filenames give Studio
the localized home URLs for preview. Add documentation images using
Studio’s media library.

In development, open the Studio button on an app page. Studio writes
edits and uploads into the working tree, which Compose mounts into the app.
For a deployed instance, configure the separate GitHub OAuth credentials,
session secret, and moderator emails from `local.env.example`. Register
`/__nuxt_studio/auth/github` on the deployed origin as the OAuth callback.
Open `/_studio`, sign in as an approved editor, and use Studio’s preview
before publishing. Sign in to CorpSum as well to view its protected pages.
Publishing requires GitHub write access to `acdh-oeaw/corpsum-ts`. Studio defaults to `dev`.
Production builds set `STUDIO_REPOSITORY_BRANCH=main` in GitHub Actions. Published edits appear
after deployment.

The docs reader adapts
[shadcn-docs-nuxt at b40f17d](https://github.com/ZTL-UwU/shadcn-docs-nuxt/tree/b40f17d7c616bb7846a5e2103272c09cb2eb9db5).
The upstream MIT notice is in
[shadcn-docs-nuxt.LICENSE](app/components/shadcn-docs-nuxt.LICENSE).

Create a gzipped MongoDB archive dump from the running Compose MongoDB service:

```bash
pnpm db:dump
```

The dump is written inside the MongoDB container under `/data/dumps` and appears on the host in the
directory configured as `DOCKER_MONGODUMPS_DIR`. Use `pnpm db:dump -- --help` to see options for a
different env file, service name, output directory, or archive name.

## Production Deployment

Production deployment is handled by GitHub Actions in `.github/workflows/build-deploy.yml`.

- `main` deploys to the `production` environment.
- `development` deploys to the `development` environment.
- other branches deploy to `review/<branch-name>` environments.

The workflow builds the Docker image, pushes it to GitHub Container Registry, and deploys it through
`acdh-oeaw/gl-autodevops-minimal-port`. Public build-time settings come from GitHub environment
variables; server secrets come from GitHub environment secrets.

### Sync GitHub Environment Values

`dev.env` can be synced to the `acdh-oeaw/corpsum-ts` GitHub environment `review/dev` with:

```bash
pnpm github:env:sync
```

For the `production` environment, the script reads the git-ignored `prod.env` by default:

```bash
pnpm github:env:sync -- --env production --dry-run
pnpm github:env:sync -- --env production
```

The script requires an authenticated GitHub CLI session with access to the repository:

```bash
gh auth status
```

Use `pnpm github:env:sync -- --dry-run` to print the GitHub variables and secrets that would be
updated without writing values. The script maps local dotenv names to the deployment workflow's
expected GitHub names, including the `K8S_SECRET_` prefix used by
`acdh-oeaw/gl-autodevops-minimal-port`, and ignores local-only `DOCKER_*` and `MONGO_ROOT_*`
settings.

## Environment Variables

`local.env` is the canonical local environment file. Package scripts load it through
`--dotenv local.env`.

The server checks runtime configuration at startup. Supply the auth secret and JWT lifetime
to the running server. Production image builds only need the public build settings, including the
Redmine ID for imprint prerendering. Keep the existing credential encryption key across deployments.
If no separate credential secret is configured, the app uses the auth secret as the encryption key.

| Variable                               | Required   | Scope        | Description                                                                                     |
| -------------------------------------- | ---------- | ------------ | ----------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                         | yes        | server       | MongoDB connection string. Use `corpsum-mongodb` for Compose and `localhost` for host-run Nuxt. |
| `NUXT_AUTH_SECRET`                     | yes        | server       | Secret used for auth/session JWT signing. Use at least 32 characters.                           |
| `NUXT_CREDENTIAL_SECRET`               | no         | server       | Secret used to encrypt stored NoSketch credentials. Use at least 32 characters.                 |
| `NUXT_JWT_EXPIRATION`                  | yes        | server       | Positive integer JWT lifetime in milliseconds.                                                  |
| `NUXT_OAUTH_GITHUB_CLIENT_ID`          | no         | server       | GitHub OAuth app client id. GitHub sign-in is unavailable when unset.                           |
| `NUXT_OAUTH_GITHUB_CLIENT_SECRET`      | no         | server       | GitHub OAuth app client secret. Keep this value secret.                                         |
| `NUXT_PUBLIC_APP_BASE_URL`             | no         | public/build | Canonical HTTP(S) URL. Defaults to `http://localhost:3000`.                                     |
| `NUXT_PUBLIC_REDMINE_ID`               | yes        | public/build | ACDH Redmine service id used by the imprint component and deployment metadata.                  |
| `NUXT_PUBLIC_BOTS`                     | no         | public/build | Set to `disabled` or `enabled` for robots handling. Defaults to `disabled`.                     |
| `NUXT_PUBLIC_MATOMO_BASE_URL`          | no         | public/build | Matomo base URL. Analytics loads only when this and `NUXT_PUBLIC_MATOMO_ID` are set.            |
| `NUXT_PUBLIC_MATOMO_ID`                | no         | public/build | Matomo site id.                                                                                 |
| `NUXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | no         | public/build | Google Search Console verification token.                                                       |
| `MONGO_ROOT_USER`                      | local only | Compose      | MongoDB root username for the local Compose service.                                            |
| `MONGO_ROOT_PASSWORD`                  | local only | Compose      | MongoDB root password for the local Compose service.                                            |
| `DOCKER_MONGODATA_DIR`                 | local only | Compose      | Host directory bind-mounted to MongoDB `/data/db`.                                              |
| `DOCKER_MONGODUMPS_DIR`                | local only | Compose      | Host directory bind-mounted to MongoDB `/data/dumps`.                                           |

For GitHub sign-in, create a GitHub OAuth app and set its callback URL to
`<NUXT_PUBLIC_APP_BASE_URL>/api/auth/sso/github/callback`, for example
`http://localhost:3000/api/auth/sso/github/callback` in local development.

## Commands

```bash
pnpm dev                 # run Nuxt locally with local.env
pnpm build               # build the production bundle with local.env
pnpm db:dump             # create a MongoDB archive dump through podman compose
pnpm github:env:sync     # sync dev.env to the review/dev GitHub environment
pnpm start               # preview the built app locally
pnpm generate            # generate a static build when applicable
pnpm generate:noske-api  # regenerate canonical types and the Bonito validation spec
pnpm format:check        # check formatting
pnpm lint:check          # run code and style linters
pnpm types:check         # run Nuxt type checking
pnpm validate:noske-paths # validate server-side NoSketch path translation rules
pnpm validate:noske-bonito # validate the generated Bonito spec against the CLARIN Bonito base
pnpm test                # run component and browser tests in Chromium
pnpm test:ct             # run Playwright component tests
pnpm test:e2e            # run Playwright browser tests against the built app
pnpm validate            # run formatting, linting, type checking, and tests
```

The browser tests create a user, so they never use `DATABASE_URL`. Run `pnpm build`, make sure port
3000 is free, and start a throwaway database first:

```bash
podman run -d --rm --name corpsum-e2e-mongo -p 127.0.0.1:27018:27017 docker.io/library/mongo:7.0
```

Set `E2E_DATABASE_URL` to use another test database.
