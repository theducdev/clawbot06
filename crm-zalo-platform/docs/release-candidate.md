# Release Candidate Notes - Sprint 1 API

## Candidate
- RC tag target: `sprint1-api-rc1`
- Scope: Auth, Customer, Orders, Debt, Payment, Dashboard, Zalo skeleton, Audit

## Pre-release checklist
- [x] Build passes (`npm run build:api`)
- [x] Migration scripts available (`001`, `002`)
- [x] Seed script available
- [x] Basic rate-limit on sensitive endpoints
- [x] QA handoff document prepared

## Runbook (quick)
```bash
npm install
npm run build:api
# with DB
export DATABASE_URL=postgres://crm:crm@localhost:5432/crm_zalo
npm run migrate:api
npm run seed:api
npm run dev:api
```

## Go/No-Go gates (for QA)
- Go if:
  - Critical flows pass: login, customer CRUD, create order, pay debt, aging summary
  - No Sev-1 defects
- No-Go if:
  - Payment/debt calculation mismatch
  - Auth bypass or major RBAC leak
  - Zalo verify flow broken end-to-end
