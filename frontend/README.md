# Levitax Frontend

The web app for **Levitax**, TDS and VDS compliance for finance teams in Bangladesh. It is a 3D office
where each AI tool is an employee at a desk and the signed-in user is the manager. The real work happens
in a side panel that opens from **Reception**.

The project overview, business model and backend setup are in the [root README](../README.md). The API
is described in [backend/README.md](../backend/README.md).

## What you can do

**The office (home page)**

- A realistic office drawn in the browser with three.js: wood floor, windows with a city view, monitors
  and a wall TV that shows live notes from each desk.
- The camera stands inside the entrance. Drag to look around and scroll to zoom.
- The staff walk to each other and talk about real data, such as "2 vendors have no TIN".
- Click an employee to open their desk, or press **Talk to Reception**.

**Reception**

- **Today's work:** what needs doing now for the signed-in role, with late items first. Each line has a
  button that opens the right screen: deposit a month's tax, follow a deadline, issue certificates, or fix
  a vendor's TIN or BIN.
- **AI chat:** ask about rates, deadlines, vendors or the law. The receptionist walks to the desks of the
  tools the AI used, and answers list the law documents they came from. **Past chats** reopens old
  conversations.

**Desks**

| Desk      | Everyone                                                        | Admins only                                                                                 |
| --------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Vendors   | List, search, "Missing TIN/BIN" filters                         | Add, edit, turn off or on, delete                                                           |
| Payments  | List, filters, check a bill's deduction, monthly deposit sheets | Record bills, deposit one payment or a whole month, issue certificates (one or all), delete |
| Deadlines | Open, overdue and done lists, "Do it" guides                    | Add, edit, mark done, reopen, delete                                                        |
| Rates     | Rate table by fiscal year, search                               | Add, edit and delete rate slabs                                                             |
| Tax law   | Search the law documents, list of documents                     | –                                                                                           |
| Team      | Your own account                                                | List staff, add an employee, change roles, turn accounts off                                |

Accountants prepare the work (deduction checks and deposit sheets) and auditors review it. Only admins
change data, matching the backend rule.

## Tech stack

| Part      | Choice                                                            |
| --------- | ----------------------------------------------------------------- |
| Framework | Next.js 16.5 (App Router, Cache Components, `proxy.ts`), React 19 |
| Language  | TypeScript (strict)                                               |
| Styling   | Tailwind CSS 4                                                    |
| 3D        | three.js, @react-three/fiber, @react-three/drei                   |
| Quality   | ESLint, Prettier (with the Tailwind plugin)                       |

## How it talks to the backend

The browser never calls the API directly (a backend-for-frontend setup):

1. The login form calls a Next.js server action, which posts to `POST /api/v1/auth/login`.
2. The JWT is stored in an **httpOnly cookie** (`levitax_session`), so page scripts can't read it.
3. Pages and server actions call the API on the server with that token, through `API_URL` +
   `/api/v1`. Because the browser never talks to the API, no CORS setup is needed.
4. `src/proxy.ts` sends visitors without a session to `/login`. If the API answers 401, the user is sent
   back to `/login`.
5. After a change, server actions refresh the data with `revalidatePath` and redirect with a short
   "Done!" message.

## Run it on your computer

Start the backend first (see the [root README](../README.md#run-it-on-your-computer)). Then, from the
`frontend` folder:

```bash
cp .env.example .env.local
npm install
npm run dev
```

Open http://localhost:3000 and sign in with a demo account (password `Demo@12345`):
`admin@levitax.com`, `accountant@levitax.com` or `auditor@levitax.com`.

| Setting   | Example                 | What it is                                          |
| --------- | ----------------------- | --------------------------------------------------- |
| `API_URL` | `http://localhost:8000` | The backend address, without `/api/v1`. Server-only |

## Scripts

| Command                | What it does                         |
| ---------------------- | ------------------------------------ |
| `npm run dev`          | Development server on port 3000      |
| `npm run build`        | Production build                     |
| `npm run start`        | Serve the production build           |
| `npm run lint`         | ESLint                               |
| `npm run typecheck`    | Route types and the TypeScript check |
| `npm run format`       | Format with Prettier                 |
| `npm run format:check` | Check formatting                     |

## Project structure

```
src/
├── app/
│   ├── login/                   sign-in page
│   ├── (office)/layout.tsx      the 3D office, kept on screen between pages
│   ├── (office)/reception/      Reception hub, and /reception/[task] for each desk
│   └── error.tsx                friendly page when the API can't be reached
├── features/
│   ├── office/                  3D scene: room, desks, people, camera, walking and errands
│   ├── reception/               Today's work, task list, AI chat and past chats
│   ├── vendors/  payments/  deadlines/  rates/  library/  team/
│   │                            each with api.ts (reads), actions.ts (server actions) and components/
│   ├── desks/                   side panel and shared confirm button
│   ├── auth/                    login form, sign-out
│   └── dashboard/               summary used by Reception and the office notes
├── lib/                         api.ts (fetch to the backend), auth.ts, session.ts, format.ts
└── proxy.ts                     redirects to /login without a session
```

## Deploy on Vercel

1. In Vercel, choose **Add New → Project** and import the GitHub repository.
2. Set **Root Directory** to `frontend`. Vercel detects Next.js.
3. Add the environment variable `API_URL` = `https://levitax-api.onrender.com`.
4. Deploy.
5. In **Settings → Functions**, set the region to **Portland, USA (pdx1)**, close to the Render API in
   Oregon, then redeploy.

The Render free plan sleeps when idle, so the first sign-in after a quiet period can take about a minute.

## Notes

- The 3D office needs WebGL. People who prefer reduced motion see the office without walking animations.
- All textures are drawn in code, so there are no image or model files to download.
