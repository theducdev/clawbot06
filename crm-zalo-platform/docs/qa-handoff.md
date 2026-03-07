# QA Handoff - Sprint 1 (IT-20260307-001)

## Build info
- Service: `@crm/api`
- Baseline status: build pass
- Persistence modes:
  - In-memory (default)
  - PostgreSQL (set `DATABASE_URL` + migrate + seed)

## Setup for QA
```bash
cd crm-zalo-platform
npm install
npm run build:api
# optional DB mode
docker compose -f infra/docker/docker-compose.dev.yml up -d
export DATABASE_URL=postgres://crm:crm@localhost:5432/crm_zalo
npm run migrate:api
npm run seed:api
npm run dev:api
```

## Test credentials
- admin@techlaai.com / Admin@123
- sales@techlaai.com / Sales@123

## Endpoints to verify
1. Auth/RBAC
   - POST `/api/v1/auth/login`
   - GET `/api/v1/auth/me`
2. Customer
   - GET `/api/v1/customers`
   - POST `/api/v1/customers`
   - PATCH `/api/v1/customers/:id`
3. Orders/Debt/Payment
   - POST `/api/v1/orders`
   - GET `/api/v1/orders`
   - PATCH `/api/v1/orders/:id/status`
   - POST `/api/v1/payments`
   - GET `/api/v1/debts`
4. Reporting
   - GET `/api/v1/dashboard/debt-aging`
   - GET `/api/v1/dashboard/summary`
5. Zalo MVP
   - GET/POST `/api/v1/webhooks/zalo`
   - POST `/api/v1/zalo/verify/start`
   - POST `/api/v1/zalo/verify/confirm`
   - GET `/api/v1/zalo/lookup/order-latest`
   - GET `/api/v1/zalo/lookup/debt-summary`
6. Audit
   - GET `/api/v1/audits`

## Known limitations
- OTP verify currently in-memory session.
- Zalo integration is skeleton (no outbound provider send yet).
- Some paths still use in-memory fallback when DB not configured.
