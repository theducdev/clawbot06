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

Next coding chunk:
- PostgreSQL + migrations (replace in-memory store)
- Aging report API
- Zalo webhook skeleton
- Audit log persistence
