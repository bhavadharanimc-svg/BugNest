# BugNest

BugNest is a small, calm issue tracker for a software team. It keeps everyday bugs and tasks in one place with status, priority, labels, optional due dates, and quick search.

## Features

- Create, edit, delete, and search issues.
- Filter by status and priority.
- Update status directly from the issue list.
- See live counts for open, in progress, resolved, and total issues.
- Validate fields in the browser and again in the API.
- Store issues in MongoDB with created and updated timestamps.
- Show clear loading, empty, retry, and error states.

## Tech and architecture

- React 19 and Vite client in `client/`.
- Node.js and Express 5 API in `server/`.
- Mongoose models connect the API to MongoDB.
- `server/src/validation` contains shared request rules; API routes and model schemas provide separate validation boundaries.

```text
React UI (5173) → Express JSON API (4000) → Mongoose → MongoDB (27017)
```

## Requirements

- Node.js 20.19+ (or 22.12+).
- npm.
- MongoDB Community Server running locally, or a MongoDB Atlas connection string. See the [MongoDB installation guide](https://www.mongodb.com/docs/manual/administration/install-community/) if it is not installed.

## Setup and run

1. Clone this repository and open the `BugNest` folder.
2. Install dependencies from the project root and each app folder:

   ```sh
   npm install
   npm --prefix server install
   npm --prefix client install
   ```

3. Copy `server/.env.example` to `server/.env`. Set `MONGODB_URI` to your MongoDB URI. The example uses a local database at `mongodb://127.0.0.1:27017/bugnest`. For Atlas, use your own connection string and keep it in `.env`; never commit credentials.
4. Start MongoDB if you use a local database. On Windows, create a data directory and start the server in a separate PowerShell window:

   ```powershell
   New-Item -ItemType Directory -Force "$env:LOCALAPPDATA\BugNestMongo"
   mongod --dbpath "$env:LOCALAPPDATA\BugNestMongo"
   ```

   Keep that window open while using BugNest. With Atlas, allow your current IP and use the Atlas URI in `server/.env` instead.
5. From the root, run:

   ```sh
   npm run dev
   ```

6. Open [http://localhost:5173](http://localhost:5173). The API is at [http://localhost:4000/api/health](http://localhost:4000/api/health).

The client reads `VITE_API_URL` when configured and otherwise uses `http://localhost:4000/api`. For a deployed client, set `VITE_API_URL` to the deployed API base URL and set the API's `CLIENT_ORIGIN` to the client URL.

## API overview

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | API/database status |
| GET | `/api/issues?q=&status=&priority=` | List, search, and filter (maximum 100 results) |
| GET | `/api/issues/:id` | Read one issue |
| POST | `/api/issues` | Create an issue |
| PATCH | `/api/issues/:id` | Update supplied fields |
| DELETE | `/api/issues/:id` | Delete an issue |

Issue fields: title (3–120 characters), description (up to 2000 characters), priority (`Low`, `Medium`, `High`, `Critical`), status (`Open`, `In Progress`, `Resolved`), up to 8 labels (24 characters each), and optional due date.

## Verification

Run the API and validation tests with:

```sh
npm test
```

Build the client bundle with:

```sh
npm run build
```

The API tests use an in-memory model to verify HTTP contracts, validation, search (including regex punctuation), filtering, CRUD, and error responses without requiring a database. The app itself uses the real Mongoose model and MongoDB connection. I also ran a live smoke test against local MongoDB: health reported `connected`, then create, search, status update, and delete returned the expected results. In the browser I created an issue, submitted invalid labels, verified the field-level error appeared, corrected the labels, and saved successfully.

## Demo walkthrough

1. Open the Issues page and review the four live issue counters.
2. Create an issue with a title, description, priority, labels, and due date.
3. Search for the issue by a word in its title or description, then filter the list by status or priority.
4. Change status in the row, edit the issue, and delete it after confirming.
5. Stop MongoDB and restart the API to see the connection error; restart MongoDB and reconnect.

## Code0 development notes

I used the Code0 VS Code extension in the BugNest workspace. I asked it to inspect source and explain behavior; I reviewed its claims against the implementation and live API before acting on them.

| Development activity | Code0 contribution | Independent verification and outcome |
| --- | --- | --- |
| Development activity | Code0 prompt and contribution | Independent verification and outcome |
| --- | --- | --- |
| Trace issue creation | “Trace how a React issue create request reaches Express validation and the Mongoose model.” Code0 mapped `App.jsx` → `POST /api/issues` → `validateIssue` → `Model.create` → `Issue` schema and error handling. | Compared each link with the cited source files and created an issue through the UI and API. The flow matched the implementation. |
| Review validation and update behavior | Asked Code0 to explain its concern that partial updates might conflict with Mongoose's required title. | The first review called this a possible gap. I sent a status-only PATCH to the real MongoDB-backed API; it succeeded. Code0 then corrected its claim: Mongoose validates updated paths, so the missing title is expected on a partial update. This was a false positive, not a defect. |
| Improve form recovery | “Review the issue-list workflow for empty, API-error, retry, and form-validation states. Identify one concrete usability improvement.” Code0 noted that the API returns field-level `details`, while the form only showed a generic error. | Verified the API 422 response and the client error handling in source. Updated the form to show server validation details beside the matching inputs and reran the client build and API tests. |

Code0 also mentioned CSRF checks and rate limiting. Since this demo has no cookie-based authentication, I treated those as future hardening ideas rather than confirmed defects.

## Known limitations

- No authentication, user roles, comments, or team collaboration yet.
- The interface currently presents one workspace and a 100-issue API list limit.
- Search is a simple case-insensitive text match; it is not a full-text index.
- The demo requires a MongoDB service or a valid Atlas URI; it does not provide hosted data storage.
