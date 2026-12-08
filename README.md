# Spendwise

A full-stack monthly budget tracker. Enter your pay, log what you spend each day, and at the end of the month see where the money went, what it would take to save 10%, 15% or 20%, and which areas to trim.

**Stack:** Java 21 + Spring Boot (REST API, JPA), Python + FastAPI (AI advisor), React 19 + Vite (SaaS-style dashboard with light and dark themes), Docker Compose.

## Screenshots

![Dashboard, light theme](docs/screenshots/dashboard-light.png)

| Savings plan | Dark theme | Mobile |
| --- | --- | --- |
| ![Savings plan](docs/screenshots/savings-plan.png) | ![Dark theme](docs/screenshots/dashboard-dark.png) | ![Mobile layout](docs/screenshots/mobile.png) |

_Screenshots use sample data._

## What it does

- **Pay and daily spending.** Set the pay for a month, then add expenses as they happen. Each month is tracked separately.
- **Where it went.** A donut chart and ranked list of spending by category, with essentials (rent, bills, groceries, transport, health) tagged apart from flexible spending.
- **Spending through the month.** A running-total chart with a dashed spending limit for the savings goal you pick, plus a dotted line showing where today's pace ends up.
- **Savings options.** Cards for saving 10%, 15% and 20% (or your own percentage). Each shows how much you would need to trim, and the dashboard lists the cut for each flexible category.
- **AI advice.** One click asks Claude to explain the month and give specific tips for each option. Without an API key, rule-based tips are used instead.

## How it fits together

```
 React dashboard  --/api-->  Spring Boot API  --POST /advise-->  FastAPI advisor
 (Vite)                      (Java 21, JPA, H2)                  (Claude, or rules if no key)
```

- The **Spring Boot API** owns the data and the maths: monthly totals, the savings scenarios, and the cut for each category.
- The **Python advisor** only writes the wording. It is given the already-calculated numbers and is told to use nothing else, so the AI never decides how much you should cut.
- The **React 19 dashboard** has a sidebar, goal hero, KPI cards, a trend chart, a category donut and an add-expense dialog (native `<dialog>` + `useActionState`). Charts are plain SVG (no chart library).

## Run it

### With Docker

```bash
cp .env.example .env        # optional: add ANTHROPIC_API_KEY for AI-written advice
docker compose up --build
```

Open http://localhost:3000. The API is on :8080 and the advisor on :8000.

### Without Docker

```bash
# 1. Advisor (optional)
cd advisor-service
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
ANTHROPIC_API_KEY=your-key uvicorn app:app --port 8000

# 2. Backend (Java 21, Maven)
cd backend
ADVISOR_SERVICE_URL=http://localhost:8000 mvn spring-boot:run

# 3. Dashboard
cd web
npm install
npm run dev        # http://localhost:5173
```

Leave `ADVISOR_SERVICE_URL` unset and the savings maths still works; only the written advice is unavailable.

## Tests

```bash
cd backend && mvn test                                      # unit + API integration tests
cd advisor-service && python -m unittest discover -s tests  # advisor tests
```

## API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/categories` | Spending categories and whether each is essential |
| PUT | `/api/months/{yyyy-MM}/income` | Set the pay for a month `{incomeCents}` |
| GET | `/api/months/{yyyy-MM}/summary` | Totals, per-category spend, daily running total, projection |
| GET | `/api/months/{yyyy-MM}/expenses` | Expenses for the month, newest first |
| GET | `/api/months/{yyyy-MM}/plan?targets=10,15,20&advice=false` | Savings scenarios; `advice=true` adds AI tips |
| POST | `/api/expenses` | Add an expense `{date, category, amountCents, note}` |
| DELETE | `/api/expenses/{id}` | Delete an expense |

## Design decisions

- **Money is integer cents.** No floating point drift, and cuts always add up exactly.
- **Proportional cuts with a cap.** The shortfall to a savings goal is spread across flexible categories in proportion to what was spent in each, and no category is asked to drop by more than half. Whatever flexible spending can't cover is reported separately, so the app says plainly when a goal would also need rent, bills or income to change.
- **Essentials are never suggested for cuts.** Rent, bills, groceries, transport and health are left alone.
- **Rent and bills count once in the projection.** The "on pace for" figure scales day-to-day spending to the end of the month but counts rent and bills as the single payments they are.
- **The AI is kept on a short leash.** The model receives the finished numbers, must reply as JSON, and any reply that is missing, malformed or off-topic falls back to rule-based tips. The API call to the advisor has short timeouts, so a slow or absent advisor never breaks the dashboard.
- **Accessible charts.** Charts have text alternatives and a "view as a table" option, colour is never the only signal (essential and flexible are also labelled), and light and dark themes are both supported.

## Ideas for next steps

- User accounts (Spring Security + JWT) and PostgreSQL instead of the file-based H2 database
- Recurring expenses and pay dates
- Month-over-month comparison
- CSV import from a bank export
