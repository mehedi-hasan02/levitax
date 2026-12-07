# Levitax

**TDS and VDS compliance for finance teams in Bangladesh, run by an AI office team.**

When a company in Bangladesh pays a supplier, it must keep back income tax (TDS) and VAT (VDS) from the
bill, deposit that money to the government on time, and give the supplier a certificate. Levitax works out
the right deduction for every bill, tracks every deposit and deadline, and has an AI assistant that answers
questions from the company's own data and from the tax law, citing its sources.

| Link                        | URL                                       |
| --------------------------- | ----------------------------------------- |
| Live API (Swagger)          | https://levitax-api.onrender.com/docs     |
| Demo video (Google Drive)   | VIDEO_LINK_HERE                           |
| Git repository              | https://github.com/mehedi-hasan02/levitax |
| Live app (frontend, Vercel) | FRONTEND_LINK_HERE                        |

**Demo accounts** (password `Demo@12345`): `admin@levitax.com`, `accountant@levitax.com` and
`auditor@levitax.com`.

> The live API runs on Render's free plan. If it has been idle, the first request can take about a
> minute while it wakes up.

## The problem

Every company, NGO or factory registered as a withholding entity in Bangladesh has to do this for each
supplier bill:

1. **Deduct TDS** (Income Tax Act 2023) and **VDS** (VAT & SD Act 2012) at the right rate. The rate
   depends on the service, sometimes on the bill size, and on the fiscal year of the payment date.
2. **Deposit** the deducted tax at the bank with a challan, before the monthly deadline.
3. **Issue a certificate** to the supplier (for VAT, Mushak-6.6).
4. **File returns** and be ready to show an auditor which rate and which law each number came from.

Most small and mid-size finance teams do this in Excel. Rates change every year, suppliers are missing
their TIN or BIN, deposits are forgotten, and late deposits mean fines.

**Example:** a consulting firm bills ৳1,00,000 plus ৳15,000 VAT. The company keeps back ৳10,000 TDS and
৳15,000 VDS, pays the supplier ৳90,000, and must deposit ৳25,000 to the government by the 15th of next
month. Levitax does this calculation from the rate table, stores the rate and law reference as proof,
and reminds the team until the deposit and certificate are done.

## Who it is for

- **Main customer:** finance teams of 2 to 10 people in mid-size companies, NGOs and garment factories in
  Bangladesh that pay many suppliers every month.
- **Second customer:** accounting and audit firms that handle withholding tax for several client
  companies.

## Business model

Levitax is sold as a monthly subscription per company:

| Plan     | For                              | Price           | Includes                                                                            |
| -------- | -------------------------------- | --------------- | ----------------------------------------------------------------------------------- |
| Starter  | Small companies and NGOs         | ৳2,500 / month  | Up to 3 users and 100 payments a month                                              |
| Business | Mid-size companies and factories | ৳6,000 / month  | Up to 10 users, unlimited payments, the AI assistant                                |
| Firm     | Accounting and audit firms       | ৳15,000 / month | Auditor accounts, MCP access, and (planned) a separate workspace per client company |

A one-time setup fee of ৳10,000 covers importing the customer's supplier list and opening balances.

**Why a customer would pay:** one missed deposit or wrong rate can cost more in fines and interest than a
year of Levitax. Levitax replaces the Excel sheet with a rate table that is updated every fiscal year,
automatic calculations with the law reference saved as proof, deadline reminders, one-click monthly
deposits and certificates, and an AI assistant that answers "what does the law say?" from real documents
instead of guessing.

## Features

**Backend (FastAPI)**

- **Login and roles:** JWT login with expiry and Argon2 password hashing. Roles (admin, accountant,
  auditor) are read from the database on every request, and only admins can change data.
- **Vendors, rates, payments and deadlines:** full create, list, read, update and delete, with filters
  and search. TIN (12 digits) and BIN (13 digits) are checked.
- **Deduction calculator:** finds the rate slab for the payment date's fiscal year and returns TDS, VDS,
  the net amount to pay and the law references. `POST /payments/preview` shows it without saving.
- **Deposits and certificates:** challan numbers, deposit dates and certificate status, with a dashboard
  of what is pending.
- **AI assistant:** Google Gemini with 6 read-only tools backed by the database. It never does tax
  arithmetic itself: the code does, and the assistant explains. Chats are saved per user.
- **Knowledge search (RAG):** 6 law and how-to documents, chunked and embedded into pgvector. The
  assistant answers law questions only from the retrieved chunks, names the source, and says so when the
  documents don't cover a question.
- **MCP server:** 4 tools, 1 resource and 1 prompt, over HTTP (`/mcp`, with an API key) and stdio.

**Frontend (Next.js)**

- A 3D office: each AI tool is an employee at a desk, and the logged-in user is the manager.
- **Reception** shows **Today's work** for the signed-in role: deposits due, deadlines, certificates to
  issue, and suppliers missing a TIN or BIN, each with a button that opens the right screen.
- Desks for vendors, payments (record bills, deposit a whole month with one challan, issue certificates),
  deadlines (step-by-step "Do it" guides), rates, tax law search, and the team.
- The AI chat makes the receptionist walk to the desks of the tools it used, and shows its law sources.

## Roles

| Role       | Job in a real company | In Levitax                                                                            |
| ---------- | --------------------- | ------------------------------------------------------------------------------------- |
| Admin      | Finance manager       | Records bills, deposits tax, issues certificates, manages the team and the rate table |
| Accountant | Prepares the work     | Sees everything, checks deductions, gets monthly deposit sheets ready                 |
| Auditor    | Reviews the records   | Sees everything, changes nothing                                                      |

## Tech stack

| Part       | Choice                                                                       |
| ---------- | ---------------------------------------------------------------------------- |
| API        | Python 3.13, uv, FastAPI, Pydantic v2, pydantic-settings                     |
| Database   | PostgreSQL 17 with pgvector, async SQLAlchemy 2, asyncpg, Alembic            |
| AI         | Google Gemini (tool calling), Hugging Face TEI with `BAAI/bge-small-en-v1.5` |
| MCP        | Official MCP Python SDK                                                      |
| Frontend   | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, three.js      |
| Deployment | Docker, docker compose, Render (API), Vercel (frontend)                      |

## Architecture

```
 Browser ──> Next.js frontend (server-side calls, login cookie)
                        │  Authorization: Bearer <JWT>
                        v
 Swagger / curl ──> FastAPI /api/v1 ──> controllers ──> services ──> repositories ──> PostgreSQL + pgvector
 MCP client ──> /mcp or stdio ─────────────┘    │
                                                ├──> AI agent ──> Gemini (tool calls run our services)
                                                └──> knowledge search ──> TEI embedding service
```

The AI agent and the MCP server call the same services as the API, so every tax rule lives in one place.
More detail: [backend/README.md](backend/README.md) and [frontend/README.md](frontend/README.md).

## Project structure

```
levitax/
├── backend/              FastAPI app: app/modules/<feature>/{controllers,services,repositories,schemas,models,dependencies}.py
│   ├── app/agent/        AI assistant prompt and tools
│   ├── app/mcp/          MCP server (HTTP and stdio)
│   ├── app/seed/         demo data, law documents, seed and ingest scripts
│   └── alembic/          database migrations
├── frontend/             Next.js app: src/app (routes), src/features/<area>, src/lib
├── docker-compose.yml    database, embedding service and backend
└── render.yaml           Render deployment
```

## Run it on your computer

You need **Git**, **Docker Desktop** and a **Google Gemini API key**
([get one here](https://aistudio.google.com/apikey)). For the frontend you also need **Node.js 20 or
newer**.

### 1. Clone and add settings

```bash
git clone https://github.com/mehedi-hasan02/levitax.git
cd levitax
cp backend/.env.example backend/.env
```

Open `backend/.env` and change these four lines:

| Setting          | What to put                                                                      |
| ---------------- | -------------------------------------------------------------------------------- |
| `DB_PASSWORD`    | Any password for the local database                                              |
| `JWT_SECRET_KEY` | A random text of at least 32 characters, for example from `openssl rand -hex 32` |
| `GEMINI_API_KEY` | Your Gemini API key                                                              |
| `MCP_API_KEY`    | A random text of at least 16 characters, for example from `openssl rand -hex 16` |

### 2. Start the backend with Docker

From the `levitax` folder:

```bash
docker compose --env-file backend/.env up --build
```

`--env-file backend/.env` gives the database container the same user and password as the API.

On start, the backend container runs these steps by itself:

1. **Migrations:** `alembic upgrade head` creates the tables.
2. **Seed:** `python -m app.seed.run` loads the demo users, vendors, rates, payments and deadlines.
3. **Ingest:** `python -m app.seed.ingest` chunks and embeds the law documents into pgvector.
4. The API starts on port 8000.

The first start downloads the embedding model and can take a few minutes. It is ready when
http://localhost:8000/api/v1/health shows `{"status":"ok","database":"connected"}`. Then open
**http://localhost:8000/docs**.

To run a step again by hand, use a second terminal in the same folder:

```bash
docker compose exec backend alembic upgrade head
docker compose exec backend python -m app.seed.run
docker compose exec backend python -m app.seed.ingest
```

### 3. Start the frontend

In a new terminal, from the `levitax` folder:

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Open **http://localhost:3000** and sign in with a demo account.

| Service      | Address                    |
| ------------ | -------------------------- |
| Frontend     | http://localhost:3000      |
| API and docs | http://localhost:8000/docs |
| PostgreSQL   | localhost:5433             |
| Embedder     | http://localhost:8080      |

## Example requests

These work against the live API. For your own computer, use `BASE=http://localhost:8000`.

**Log in** and keep the token:

```bash
BASE=https://levitax-api.onrender.com
TOKEN=$(curl -s -X POST $BASE/api/v1/auth/login \
  -d "username=admin@levitax.com&password=Demo@12345" \
  | python3 -c "import sys, json; print(json.load(sys.stdin)['access_token'])")

curl -s $BASE/api/v1/auth/me -H "Authorization: Bearer $TOKEN"
```

```json
{ "id": "5ab27dd8-…", "email": "admin@levitax.com", "full_name": "Nasrin Sultana", "role": "admin", "is_active": true, … }
```

**CRUD on vendors.** List with a filter (vendors without a TIN):

```bash
curl -s "$BASE/api/v1/vendors?has_tin=false" -H "Authorization: Bearer $TOKEN"
```

Create (201):

```bash
curl -s -X POST $BASE/api/v1/vendors -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "Teesta Catering", "vendor_type": "company", "tin": "123456789012", "phone": "01711000000"}'
```

```json
{ "id": "704d2d56-…", "name": "Teesta Catering", "vendor_type": "company", "tin": "123456789012", "bin": null, "is_active": true, … }
```

Get one, update, and delete (204):

```bash
curl -s $BASE/api/v1/vendors/<id> -H "Authorization: Bearer $TOKEN"
curl -s -X PATCH $BASE/api/v1/vendors/<id> -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" -d '{"bin": "1234567890123"}'
curl -s -X DELETE $BASE/api/v1/vendors/<id> -H "Authorization: Bearer $TOKEN"
```

Errors have one shape. Creating a second vendor with the same TIN gives 409:

```json
{
  "error": {
    "code": "VENDOR_TIN_EXISTS",
    "message": "A vendor with this TIN already exists.",
    "details": null
  }
}
```

An accountant trying to create a vendor gets 403 `ADMIN_REQUIRED`.

**Calculate a deduction** without saving:

```bash
curl -s -X POST $BASE/api/v1/payments/preview -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"vendor_id": "<vendor id>", "service_code": "CONSULTANCY", "base_amount": "100000", "vat_amount": "15000", "payment_date": "2026-11-04"}'
```

```json
{ "fiscal_year": "2026-27", "tds_percent": "10.00", "vds_percent": "15.00", "tds_amount": "10000.00", "vds_amount": "15000.00", "net_payable": "90000.00", "tds_law_ref": "Income Tax Act 2023, withholding on professional services (sample)", … }
```

**Chat with the AI assistant:**

```bash
curl -s -X POST $BASE/api/v1/chat -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"message": "How much TDS and VDS on a 50,000 taka IT services bill from Surma IT Solutions?"}'
```

```json
{
  "session_id": "db2acc4c-…",
  "answer": "For a bill of BDT 50,000.00 from Surma IT Solutions Ltd for IT and software services … TDS: BDT 5,000.00 (10.00%) … VDS: BDT 2,500.00 (5.00%) …",
  "tool_calls": [
    { "name": "search_rates", "status": "ok" },
    { "name": "get_vendor_status", "status": "ok" },
    { "name": "calculate_deduction", "status": "ok" }
  ],
  "sources": []
}
```

Send `session_id` back with the next message to continue the same chat. A law question such as
`"How do I issue Mushak 6.6?"` uses the knowledge search and fills `sources` with the documents it used.

**MCP:** connect any MCP client to `$BASE/mcp` with the header `X-API-Key: <MCP_API_KEY>`, or run it over
stdio. See [backend/README.md](backend/README.md#mcp-server).

## Deployment

- **API:** Render, from [render.yaml](render.yaml): a free PostgreSQL database, the embedding service and
  the API built from `backend/Dockerfile`. Migrations, seed and ingest run on every start.
- **Frontend:** Vercel, with Root Directory `frontend` and the environment variable
  `API_URL=https://levitax-api.onrender.com`. See [frontend/README.md](frontend/README.md#deploy-on-vercel).

## Disclaimer

The rates, deadlines and law summaries in the demo data are **samples for this project**, not official
figures, and Levitax is not legal advice. A real deployment must load the current rates from the Finance
Act and NBR instructions.
