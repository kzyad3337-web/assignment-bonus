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

Running `docker compose exec -T api node seed.js` twice returned `Seed data is ready.` both times and did not create duplicates.

## Testing evidence

The stack was built and started with `docker compose up -d --build` on 17 December 2026. `docker compose ps` showed only nginx publishing a host port:

```text
NAME                       IMAGE                    COMMAND                  SERVICE   CREATED          STATUS                    PORTS
assignment-bonus-api-1     assignment-bonus-api     "docker-entrypoint.s…"   api       54 seconds ago   Up 46 seconds             3000/tcp
assignment-bonus-mongo-1   mongo:8.0.5              "docker-entrypoint.s…"   mongo    54 seconds ago   Up 52 seconds (healthy)   27017/tcp
assignment-bonus-nginx-1   assignment-bonus-nginx   "/docker-entrypoint.…"   nginx    53 seconds ago   Up 45 seconds             0.0.0.0:8080->80/tcp, [::]:8080->80/tcp
```

### API error responses

These were the status lines and JSON response bodies returned by curl through nginx:

```text
$ curl.exe -i -H 'Content-Type: application/json' --data-raw '{"name":' http://localhost:8080/api/courses
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Invalid JSON"}}

$ curl.exe -i http://localhost:8080/api/courses/not-an-id
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Invalid id"}}

$ curl.exe -i http://localhost:8080/api/courses/000000000000000000000000
HTTP/1.1 404 Not Found
{"error":{"status":404,"message":"Course not found"}}

$ curl.exe -i -H 'Content-Type: application/json' --data-raw '{"name":"A","code":"VLD001"}' http://localhost:8080/api/courses
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Validation failed","details":[{"field":"name","message":"Path `name` (`A`, length 1) is shorter than the minimum allowed length (2)."}]}}

$ curl.exe -i -X PATCH -H 'Content-Type: application/json' --data-raw '{"title":""}' http://localhost:8080/api/tasks/6b23dc27d233e97369168399
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Validation failed","details":[{"field":"title","message":"Path `title` is required."}]}}

$ curl.exe -i -H 'Content-Type: application/json' --data-raw '{"name":"Duplicate","code":"web101"}' http://localhost:8080/api/courses
HTTP/1.1 409 Conflict
{"error":{"status":409,"message":"Duplicate value"}}

$ curl.exe -i -X DELETE http://localhost:8080/api/courses/6b23dc27d233e97369168398
HTTP/1.1 409 Conflict
{"error":{"status":409,"message":"Course still has tasks"}}

$ curl.exe -i http://localhost:8080/api/no-such-route
HTTP/1.1 404 Not Found
{"error":{"status":404,"message":"Cannot GET /api/no-such-route"}}

$ curl.exe -i -H 'Content-Type: application/json' --data-raw '{"title":"No course","course":"000000000000000000000001"}' http://localhost:8080/api/tasks
HTTP/1.1 404 Not Found
{"error":{"status":404,"message":"Course does not exist"}}
```

### CRUD and task listing

The live API returned `201 Created` when creating course `TST901` (id `6b23dc7307d15eeb91341b0c`) and its task (id `6b23dc7e07d15eeb91341b0d`). `PATCH /api/tasks/6b23dc7e07d15eeb91341b0d` returned `200 OK` with the changed title and status `doing`. Course PATCH returned `200 OK` when changing the seeded Web Programming name; the original name was restored. After persistence was checked, deleting the task and its course each returned `204 No Content`.

```text
$ curl.exe -i -H 'Content-Type: application/json' --data-raw '{"name":"Integration Testing","code":"TST901"}' http://localhost:8080/api/courses
HTTP/1.1 201 Created
{"name":"Integration Testing","code":"TST901","createdAt":"2026-12-17T12:58:27.673Z","updatedAt":"2026-12-17T12:58:27.673Z","id":"6b23dc7307d15eeb91341b0c"}

$ curl.exe -i -H 'Content-Type: application/json' --data-raw '{"title":"Exercise task endpoints","course":"6b23dc7307d15eeb91341b0c","status":"todo"}' http://localhost:8080/api/tasks
HTTP/1.1 201 Created
{"title":"Exercise task endpoints","course":{"name":"Integration Testing","code":"TST901","id":"6b23dc7307d15eeb91341b0c"},"status":"todo","createdAt":"2026-12-17T12:58:38.581Z","updatedAt":"2026-12-17T12:58:38.581Z","id":"6b23dc7e07d15eeb91341b0d"}

$ curl.exe -i -X PATCH -H 'Content-Type: application/json' --data-raw '{"status":"doing","title":"Exercise task endpoints (updated)"}' http://localhost:8080/api/tasks/6b23dc7e07d15eeb91341b0d
HTTP/1.1 200 OK
{"title":"Exercise task endpoints (updated)","course":{"name":"Integration Testing","code":"TST901","id":"6b23dc7307d15eeb91341b0c"},"status":"doing","createdAt":"2026-12-17T12:58:38.581Z","updatedAt":"2026-12-17T12:59:00.855Z","id":"6b23dc7e07d15eeb91341b0d"}

$ curl.exe -i 'http://localhost:8080/api/tasks?status=doing'
HTTP/1.1 200 OK
{"items":[{"title":"Exercise task endpoints (updated)","course":{"name":"Integration Testing","code":"TST901","id":"6b23dc7307d15eeb91341b0c"},"status":"doing","createdAt":"2026-12-17T12:58:38.581Z","updatedAt":"2026-12-17T12:59:00.855Z","id":"6b23dc7e07d15eeb91341b0d"}],"page":1,"limit":10,"total":1}

$ curl.exe -i 'http://localhost:8080/api/tasks?course=6b23dc7307d15eeb91341b0c'
HTTP/1.1 200 OK
{"items":[{"title":"Exercise task endpoints (updated)","course":{"name":"Integration Testing","code":"TST901","id":"6b23dc7307d15eeb91341b0c"},"status":"doing","createdAt":"2026-12-17T12:58:38.581Z","updatedAt":"2026-12-17T12:59:00.855Z","id":"6b23dc7e07d15eeb91341b0d"}],"page":1,"limit":10,"total":1}

$ curl.exe -i 'http://localhost:8080/api/tasks?page=2&limit=2'
HTTP/1.1 200 OK
{"items":[{"course":{"code":"CS201","name":"Data Structures","id":"6b23dc27d233e9736916839a"},"title":"Review Data Structures","createdAt":"2026-12-17T12:57:11.024Z","status":"todo","updatedAt":"2026-12-17T12:57:11.024Z","id":"6b23dc27d233e9736916839b"},{"course":{"code":"WEB101","name":"Web Programming","id":"6b23dc27d233e97369168398"},"title":"Review Web Programming","createdAt":"2026-12-17T12:57:11.017Z","status":"todo","updatedAt":"2026-12-17T12:57:11.017Z","id":"6b23dc27d233e97369168399"}],"page":2,"limit":2,"total":4}

$ curl.exe -i 'http://localhost:8080/api/tasks?status=invalid'
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Invalid status"}}

$ curl.exe -i 'http://localhost:8080/api/tasks?page=0&limit=2'
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Invalid pagination values"}}
```

### Persistence and browser refresh

Created the `TST901` task above, ran `docker compose down`, then `docker compose up -d`. The following request still returned the same task (`total: 1`), confirming the named volume retained it:

```text
$ docker compose down
$ docker compose up -d
$ curl.exe -i http://localhost:8080/api/tasks?course=6b23dc7307d15eeb91341b0c
HTTP/1.1 200 OK
{"items":[{"title":"Exercise task endpoints (updated)","course":{"name":"Integration Testing","code":"TST901","id":"6b23dc7307d15eeb91341b0c"},"status":"doing","createdAt":"2026-12-17T12:58:38.581Z","updatedAt":"2026-12-17T12:59:00.855Z","id":"6b23dc7e07d15eeb91341b0d"}],"page":1,"limit":10,"total":1}
```

`docker compose down -v` would also remove the named volume and delete the persisted database data. In the Compose stack, opening or refreshing `/courses/6b23dc27d233e97369168398` returned `200 OK` with `Content-Type: text/html`; nginx served `index.html` for the direct React Router URL. The course URL was opened in Edge as well.

```text
$ curl.exe -i http://localhost:8080/courses/6b23dc27d233e97369168398
HTTP/1.1 200 OK
Content-Type: text/html
<!doctype html> ... <title>Study Tracker</title> ...
```

### API outage and MongoDB authentication

After `docker compose stop api`, requesting `/api/tasks` through nginx returned:

```text
$ docker compose stop api
$ curl.exe -i http://localhost:8080/api/tasks
HTTP/1.1 502 Bad Gateway
Content-Type: text/html
$ docker compose start api
```

nginx returns 502 because its API upstream is stopped; `docker compose start api` restored the service.

An unauthenticated MongoDB command failed, while the authenticated command succeeded:

```text
$ docker compose exec -T mongo mongosh --quiet --eval "db.adminCommand('listDatabases')"
MongoServerError: Command listDatabases requires authentication

$ docker compose exec -T mongo sh -c 'mongosh --quiet -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --eval "db.adminCommand({listDatabases:1}).ok"'
1
```

### Build and dependency audit

The client was built locally and in the multi-stage Docker build with Vite `6.4.6`. `npm audit` for the client reported `found 0 vulnerabilities`; the API Docker build also reported `found 0 vulnerabilities`.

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
- Docker Desktop was unavailable at first; it was started later and the full Compose build, API checks, persistence check, and authentication check were completed.
- The supplied repository, [`kzyad3337-web/assignment-bonus`](https://github.com/kzyad3337-web/assignment-bonus), was used for delivery. Its commit messages show the implementation stages, but the commits were made on the same day and do not show work spread across multiple days.
