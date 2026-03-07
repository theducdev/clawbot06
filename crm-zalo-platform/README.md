# CRM Zalo Platform (Sprint 1 bootstrap)

Implemented now (code started):
- API bootstrap (`apps/api`)
- Auth login/me with JWT
- RBAC middleware
- Customer APIs (list/create/update)
- Health check endpoint

## Quick start
```bash
cd crm-zalo-platform
npm install
npm run dev:api
```

## Test credentials (dev)
- admin@techlaai.com / Admin@123
- sales@techlaai.com / Sales@123

## Current endpoints
- `GET /health`
- `POST /api/v1/auth/login`
- `GET /api/v1/auth/me`
- `GET /api/v1/customers?q=`
- `POST /api/v1/customers`
- `PATCH /api/v1/customers/:id`
- `GET /api/v1/orders?status=&customerId=`
- `POST /api/v1/orders`
- `PATCH /api/v1/orders/:id/status`
- `POST /api/v1/payments`
- `GET /api/v1/debts`
- `GET /api/v1/dashboard/debt-aging`
- `GET /api/v1/dashboard/summary`
- `GET /api/v1/audits`
- `GET /api/v1/webhooks/zalo` (verify)
- `POST /api/v1/webhooks/zalo` (ingest)
- `POST /api/v1/zalo/verify/start`
- `POST /api/v1/zalo/verify/confirm`
- `GET /api/v1/zalo/lookup/order-latest?zaloUserId=`
- `GET /api/v1/zalo/lookup/debt-summary?zaloUserId=`
- `GET /api/v1/zalo/events`

Persistence mode:
- Mặc định: in-memory
- Nếu set `DATABASE_URL`: dùng PostgreSQL cho customer/order/debt/payment

DB setup (dev):
```bash
docker compose -f infra/docker/docker-compose.dev.yml up -d
export DATABASE_URL=postgres://crm:crm@localhost:5432/crm_zalo
npm run migrate:api
npm run seed:api
```

Hardening baseline added:
- Basic rate-limit for login, Zalo webhook, verify-confirm
- Standard response helpers (`success/error` envelope)
- Seed script for test data

Current next step:
- TESTER executes QA handoff checklist and returns Go/No-Go.

Local web UI MVP:
- File: `apps/web/index.html`
- Run: `python3 -m http.server 5173 --directory /home/techla/.openclaw/workspace/crm-zalo-platform/apps/web`
- Open: `http://localhost:5173` hoặc `http://<LAN_IP>:5173`
- Features: Login, Customers, Orders, Payments, Debts, Dashboard, Zalo verify flow, Audits
- Demo data: preloaded in memory (KH001..KH003) for instant testing
- PostgreSQL seed: `npm run seed:api`
