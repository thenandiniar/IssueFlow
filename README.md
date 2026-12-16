# IssueFlow

IssueFlow is a MERN application for organizing software projects, tracking issues, and keeping issue discussions in one place. Each account has its own workspace.

## Features

- Register and sign in with email and password.
- Create projects and track issues by project, priority, status, and due date.
- Move issues through Open, In Progress, Review, and Done on a Kanban board.
- Search and filter issues, post comments, and view comment activity.
- Use the API to rename or delete projects, edit or delete issues, and assign issues to project members.

## Architecture

The React 19 and TypeScript client runs on Vite and uses Axios to call the Express 5 JSON API. Routes use JWT authentication, and controllers validate input with Zod and check project ownership. Passwords are hashed with bcryptjs. Helmet, CORS, and rate limiting provide middleware-level protections.

Controllers call store adapters for users, projects, issues, comments, and activities. Non-test runs use Mongoose and MongoDB. Models store UUID strings in MongoDB's `_id` fields and in references. The API presents the same identifiers as `id`. Startup connects to MongoDB and initializes the unique email and project-key indexes before listening. Jest and Supertest use in-memory adapters.

## Run locally

Use Node.js 24, npm, and a MongoDB database. For Atlas, create a database user with permissions for the application database and allow your development machine to connect.

In `server/`, copy `.env.example` to `.env`, fill in the required values, and run:

```sh
npm ci
npm run dev
```

| Server variable | Purpose |
| --- | --- |
| `MONGODB_URI` | Required MongoDB connection string, including the database name |
| `JWT_SECRET` | Required long, randomly generated signing secret |
| `JWT_EXPIRES_IN` | Token lifetime. Defaults to `1d`. |
| `PORT` | API port. Defaults to `5000`. |
| `CLIENT_URL` | Allowed browser origin. Defaults to `http://localhost:5173`. |
| `MONGODB_DNS_SERVERS` | Optional comma-separated DNS resolvers if the environment cannot resolve Atlas SRV records |

In another terminal, run these commands from `client/`:

```sh
npm ci
npm run dev
```

Open [IssueFlow in your browser](http://localhost:5173). The client defaults to `http://localhost:5000/api`. Set `VITE_API_BASE_URL` in `client/.env` before starting or building if your API uses a different address. Match `CLIENT_URL` to the browser's exact origin. Keep credentials in server-side configuration.

## API

The base path is `/api`. Send `Authorization: Bearer <token>` on protected routes. Registration, login, and health are public.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | API liveness and current Mongoose connection state in `database` |
| POST | `/auth/register`, `/auth/login` | Create an account or issue a JWT |
| GET | `/auth/me` | Current user |
| GET, POST | `/projects` | List or create projects |
| GET, PATCH, DELETE | `/projects/:id` | Read, update, or delete a project |
| GET | `/issues?projectId=<id>` | List issues for the selected project |
| POST | `/issues` | Create an issue |
| GET, PATCH, DELETE | `/issues/:id` | Read, update, or delete an issue |
| GET, POST | `/issues/:issueId/comments` | List or add comments |
| GET | `/projects/:projectId/activities` | Read project activity |

## Testing

- Run `npm test` in `server/`. The suite passed 27 tests across 5 suites and runs without MongoDB.
- Run `npm run lint` and `npm run build` in `client/`. Both passed.
- An Atlas-backed API smoke test verified registration and login, duplicate rejection, project and issue writes and updates, comments, activity history, and reads of all five record types after a server restart. It also verified deletion of disposable projects and issues.

## Local walkthrough

Register, sign out, and sign back in. Create a project and an issue, open **Board**, and move the issue to **In Progress**. Open the issue, post a comment, then select **Activity** to see the comment event. Restart the API and reload to check that the project, issue status, comment, and activity are still available.

The workflow was verified in Chrome against Atlas using a demo account.

![IssueFlow Kanban board with an issue in progress](screenshots/board.jpg)

[Overview](screenshots/overview.jpg) · [Projects](screenshots/projects.jpg) · [Issue details and comments](screenshots/issue-details.jpg) · [Activity feed](screenshots/activity.jpg)

## Known limitations

- Projects are owner-only. The application has no invitation or shared membership workflow.
- The activity feed records comment events. Project and issue edits have no activity entries.
- Deletions do not cascade, so dependent records can remain in MongoDB. A comment and its activity are written separately, so a partial database failure can leave the comment without an activity event.
- The browser stores JWTs in local storage. Signing out clears the browser's token, and issued tokens expire at the configured lifetime.
- Run locally using the steps above. A hosted deployment has yet to be verified.

## Code0 development experience

The [Frigga Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) returned the findings below in two read-only requests covering three review activities. Codex submitted the requests on the candidate's behalf and reviewed the findings against the source and tests. The candidate's own verification has yet to be recorded.

| Activity | How Code0 assisted | Follow-up check and outcome |
| --- | --- | --- |
| MongoDB startup and health | Identified the awaited database connection before the server listens and explained that a disconnected database is reported in the health response with HTTP 200. | Codex checked [startup](server/src/server.js#L14) and the [health route](server/src/app.js#L29), then ran the health tests. The endpoint reports liveness and exposes the database state for callers to inspect. |
| Comment authorization | Identified the project owner check in `findAccessibleIssue`. | Codex checked that [comment creation calls the helper](server/src/controllers/collaborationController.js#L45) and that the [helper rejects a missing project or mismatched owner](server/src/controllers/collaborationController.js#L30). The review required no code changes. |
| Comment activity coverage | Pointed out the HTTP 201 and single activity assertions in the first collaboration test. | Codex checked the [three assertions](server/tests/collaboration.test.js#L53), including the returned comment text. The health and collaboration suites passed all 7 tests in the follow-up run. |
