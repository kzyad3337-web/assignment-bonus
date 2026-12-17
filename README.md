# Study Tracker

A small full-stack coursework tracker. Courses group study tasks; tasks have a `todo`, `doing` or `done` status. The React app is served by nginx, which forwards `/api/` to an Express 5 API backed by MongoDB.

## Technologies

- React 19, Vite 6 and React Router 7
- Node.js 26 LTS, Express 5 and Mongoose 9 (ES modules)
- MongoDB 8, Docker Compose and nginx

## Run the Compose stack

Install Docker Desktop and start its engine. From the repository root:

```powershell
Copy-Item .env.example .env
```

Edit `.env`: replace the MongoDB password with a long random alphanumeric value, and put the same username/password in `MONGODB_URI` (URL-encode any non-alphanumeric password characters). Keep `.env` private; it is ignored by Git. Then run:

```bash
docker compose up -d --build
docker compose exec api node seed.js
```

Open `http://localhost:8080` (or the port selected by `CLIENT_PORT`). Only nginx publishes a host port. MongoDB data is stored in the named `mongo_data` volume. `docker compose down` removes containers and network while preserving that volume; `docker compose down -v` also deletes the volume and its database data.

## Environment variables

The root `.env.example` is the Compose template. `MONGO_ROOT_USERNAME` and `MONGO_ROOT_PASSWORD` configure MongoDB's root account; `MONGODB_URI` must use the same credentials and the Compose hostname `mongo`; `PORT` is the API's internal port; `NODE_ENV` selects the runtime mode; `CLIENT_PORT` is the host port for nginx. `server/.env.example` is the standalone API template. Never commit either real `.env` file.

Compose expands `${VARIABLE}` in `compose.yaml` from the root `.env` before creating containers. `environment` passes selected values into the container. `env_file` passes entries from a file into a container; this project uses Compose interpolation and `environment`, so the secret-bearing root file does not need to be copied into either image. In development, Node's built-in `--env-file` option loads `server/.env`; it avoids an extra dotenv dependency. `config.js` is the only server module that reads process environment values (the seed script is allowed to read the connection URI too).

## Run without Docker

Use Node 26 and npm. Start a MongoDB instance with authentication and set `MONGODB_URI` in `server/.env` to its URI. For local development, use `authSource=admin` when the account is a MongoDB root user. The server and client run in separate terminals:

```bash
cd server
npm ci
npm run dev
```

```bash
cd client
npm ci
npm run dev
```

The API listens on port 3000 by default. Vite serves the client at port 5173 and proxies `/api` to the local API. Client requests use relative `/api/...` paths in both development and production. To seed the development database, run `npm run seed` from `server`.

## Project organization

```text
server/models/       Course and Task schemas plus shared JSON transform
server/routes/       Relative course and task resource routers
server/middleware/   HttpError, JSON not-found and central error handler
server/config.js     Environment validation, conversion and frozen config
server/app.js        Express middleware and router composition
server/server.js     Database connection and HTTP listener
server/seed.js       Idempotent sample courses and tasks
client/src/api/      Fetch wrapper and resource-specific API functions
client/src/pages/    Task list and individual course pages
client/src/components/ Task list and status/delete controls
client/nginx.conf    Static hosting, SPA fallback and API reverse proxy
compose.yaml         MongoDB, API and nginx services
```

The error handler is registered after the routers and not-found middleware so it can receive errors passed down the middleware chain. Route handlers throw errors; a single handler converts them to JSON. A server-side 500 response is generic and its original error is logged on the server.

## API

All errors use `{ "error": { "status": number, "message": string, "details"?: [] } }`.

| Method | Path | Purpose |
|---|---|---|
| GET, POST | `/api/courses` | List or create courses |
| GET, PATCH, DELETE | `/api/courses/:id` | Read, update or delete a course; deletion returns 409 while tasks remain |
| GET, POST | `/api/tasks` | List (supports `status`, `course`, `page`, `limit`) or create tasks |
| GET, PATCH, DELETE | `/api/tasks/:id` | Read, update or delete a task |

Task lists are newest first and include populated course summaries. Pagination defaults to page 1 and limit 10; limit is capped at 50. Updates whitelist editable fields and run schema validators. MongoDB's unique index enforces course code uniqueness.

## Seeding

The seed script upserts three courses and one task per course using stable identifying fields, so repeating it does not add duplicate sample records:

```bash
docker compose exec api node seed.js
```

## Testing evidence and current run status

This workspace has Node `v24.18.0`, npm `11.16.0` and Docker CLI `29.9.3`. Both lockfiles were generated, and the client production build succeeded twice, including after adding the course form to the course details page. The server dependency resolution reported **0 vulnerabilities**; the client lock generation reported **3 high severity advisories** (npm's output did not include advisory details). The Docker images target Node 26 LTS, which is newer than the installed local Node, so the API and Compose stack still need to be built on a compatible runtime. Review the client advisories before submission.

Client build output from `npm run build`:

```text
> study-tracker-client@1.0.0 build
> vite build

vite v6.3.5 building for production...
transforming...
✓ 46 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.41 kB │ gzip:  0.29 kB
dist/assets/index-BK1EQ1aC.css    4.97 kB │ gzip:  1.72 kB
dist/assets/index-WBunjMBe.js   228.55 kB │ gzip: 73.06 kB
✓ built in 1.40s
```

The Docker daemon was not running during this work. The actual `docker info --format '{{.ServerVersion}}'` output was:

```text
failed to connect to the docker API at npipe:////./pipe/dockerDesktopLinuxEngine; check if the path is correct and if the daemon is running: open //./pipe/dockerDesktopLinuxEngine: The system cannot find the file specified.
```

Because the daemon was unavailable, no Compose services, curl API scenarios, MongoDB authentication/persistence checks, browser refresh check, or deliberate API-stop check have been run. No terminal output is claimed for those scenarios. After starting Docker Desktop, capture the real outputs for:

```bash
docker compose up -d --build
docker compose ps
curl -i http://localhost:8080/api/courses
```

Then exercise each error case and list request with curl, save the actual response/status evidence here, create a task and confirm it remains after `docker compose down` / `up -d`, refresh `/courses/<id>` in a browser, and test nginx while only the API is stopped. MongoDB auth can be checked with `docker compose exec mongo mongosh --quiet --eval "db.adminCommand('listDatabases')"` (unauthenticated) and then with `-u "$MONGO_ROOT_USERNAME" -p "$MONGO_ROOT_PASSWORD" --authenticationDatabase admin`. The first command should be rejected; record the observed output rather than assuming it.

## Self-study

### Waiting for MongoDB

Compose's Mongo service has a health check that runs a MongoDB ping. `depends_on` with `condition: service_healthy` holds API startup until that check succeeds, avoiding the race where the API starts before MongoDB accepts connections. This project uses that Compose health-check approach; the API still exits non-zero if its initial connection fails, and its restart policy lets Compose try again.

### Mongoose pagination

`sort({ createdAt: -1 })` places newest tasks first. `skip((page - 1) * limit)` moves past earlier results and `limit(limit)` bounds the returned page; `countDocuments(filter)` provides the matching total for page controls. The server caps limit at 50 so a client cannot request an unbounded result set and consume excessive memory or database work.

### Compose environment handling

`${VARIABLE}` interpolation substitutes values from the root `.env` while Compose reads the file. `environment` sets variables in a service container, while `env_file` loads a group of variables from a file into that container. Here Compose interpolates the root secrets and passes only the needed settings with `environment`; the `.env` itself is not copied into an image.

## Reasoning questions

1. **Why separate `app.js` and `server.js`?** `app.js` describes the Express application, routes and middleware without opening a network port. `server.js` handles infrastructure startup: it connects to MongoDB and only then starts listening. This keeps application setup easier to inspect and reuse independently from the process lifecycle.

2. **Why register the error handler last?** Express moves forward through middleware, so the handler must come after routers and the not-found middleware to receive errors they pass with `next` or throw. If it came before the routers, it would not see errors produced later in the chain, and those failures could fall through to Express's default response.

3. **Why can a refreshed course URL return 404, and what does `try_files` do?** On refresh, the browser asks the web server for `/courses/<id>` directly. A static file server looks for a matching file and has no file at that path, so it can answer 404. nginx's `try_files` checks for a real file and falls back to `index.html`, allowing React Router to render the course page.

4. **Why use `mongo:27017` in Compose?** Compose gives each service a DNS name equal to its service name, so the API can locate MongoDB as `mongo` on the internal network. `localhost` inside the API container refers to that API container itself, where MongoDB is not running.

5. **Why not publish the database port?** The application can reach MongoDB over Compose's private network without exposing it to the host, which reduces accidental access from outside the stack. A host firewall is not a dependable substitute for leaving the port unpublished because container runtimes can install forwarding rules that route published container ports around ordinary host firewall handling.

6. **Express or nginx for the React build?** Serving a small build from Express can be convenient for a simple app with one process and few deployment needs. nginx is a dedicated static file server and reverse proxy, so it fits this assignment's separate client/API containers and makes the frontend/API boundary explicit. For this project I would choose nginx.

7. **What is the difference between `down` and `down -v`?** `docker compose down` stops and removes the project's containers and network but leaves named volumes in place. `docker compose down -v` also removes those volumes, so the persisted MongoDB records are deleted.

## Challenges

- The provided workspace did not contain a Git repository, so a new repository was initialized for this standalone project.
- Docker CLI is installed, but its engine was not available during implementation; integration evidence remains uncollected until Docker Desktop is running.
- The supplied repository, [`kzyad3337-web/assignment-bonus`](https://github.com/kzyad3337-web/assignment-bonus), was used for delivery. Its commit messages show the implementation stages, but the commits were made on the same day and do not show work spread across multiple days.
