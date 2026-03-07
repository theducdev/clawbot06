# IT-20260307-001 - DevOps Sprint 1 Release Package

## 1) Environments & Infra Baseline
### Kiến trúc dịch vụ
- `crm-api` (REST API)
- `crm-worker` (job xử lý nợ/đối soát)
- `zalo-webhook` (nhận/sync tin nhắn)
- `zalo-bot-service` (logic chatbot)

### Data/Platform
- PostgreSQL (primary)
- Redis (cache + queue)
- Object storage cho export/attachments
- Nginx/Ingress + TLS
- Secret manager
- Metrics + centralized logs + uptime checks

### Baseline theo môi trường
- **DEV**: ưu tiên tốc độ, data seed, DEBUG logs
- **STAGING**: gần PROD, tách DB riêng, deploy từ release branch
- **PROD**: tối thiểu 2 replicas/service, backup tự động, rate limit webhook

## 2) CI/CD Stages + Quality Gates
1. Checkout
2. Build
3. Unit test
4. Lint/static analysis
5. Security scan (SAST + dependencies + image)
6. Package artifact/image
7. Auto deploy DEV
8. Integration/API contract tests
9. Manual approve deploy STAGING
10. E2E + smoke + regression core
11. Manual approve deploy PROD
12. Post-deploy smoke PROD

### Gates
- Unit test >= 90%
- Critical suite 100% pass
- 0 Critical/High SAST
- 0 Critical dependencies/image
- Migration test pass on staging clone

## 3) Deployment Runbook
### Pre-check
- Freeze merge main
- Verify release tag
- Confirm DB backup <24h
- Verify secrets/env
- Check resource headroom
- Notify ops channel

### Migration
- Forward-compatible migrations
- No destructive changes in Sprint 1
- Record migration ID/time

### Deploy
- Sequence: api -> worker -> webhook -> bot-service
- Rolling update with health checks

### Post-check
- Smoke: create order, update debt, chatbot sample response
- Check queue lag / error rate / p95 latency / logs
- Decide stable vs rollback

## 4) Rollback Playbook
### Trigger
- Error rate >5% for 10m
- p95 latency >2x baseline for 10m
- Core business failures (order/debt/webhook)

### Steps
1) Rollback app image/tag
2) Disable new features by flag
3) DB rollback strategy (prefer soft rollback)
4) Re-run smoke tests
5) Broadcast rollback summary

Targets: RTO <= 30m, RPO <= 15m

## 5) Monitoring & Alerts (first 2 weeks)
### Metrics
- Availability, req rate, error rate, p95
- DB connections/slow query
- Queue depth/lag
- Zalo webhook success rate
- Bot response success rate
- CPU/RAM/disk

### Thresholds
- Error rate >3% warning, >5% critical
- p95 >800ms warning, >1500ms critical
- Webhook fail >2% warning, >5% critical
- Queue lag >200 warning, >500 critical
- CPU >75% warning, >90% critical
- RAM >80% warning, >90% critical
- DB disk free <20% warning, <10% critical

## 6) Release Checklist + Go/No-Go
### Checklist
- BA/DEV/QA sign-off
- Security gates pass
- Backup + restore check pass
- Runbook/rollback dry-run on staging
- On-call + war-room ready

### Go-live form
- Release ID
- Planned deploy time
- Scope
- Residual risks + mitigations
- Gate results (PASS/FAIL)
- Decision GO/NO-GO
- Approvers

## 7) Incident SOP (quick)
- SEV1/2/3 classification
- 6-step flow: Detect -> Declare -> Contain -> Diagnose -> Recover -> Review
- Ack SLAs:
  - SEV1 <5m
  - SEV2 <15m
  - SEV3 per backlog
