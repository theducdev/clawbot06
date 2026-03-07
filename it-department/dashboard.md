# IT Department Dashboard

Model: `openai-codex/gpt-5.3-codex`
Workflow: PM → BA → Dev → Tester → DevOps

Last updated: _manually updated by coordinator_

## Active Tasks

| Task ID | Title | Priority | Current Stage | Owner | Status | Updated At |
|---|---|---|---|---|---|---|
| IT-20260307-001 | CRM quản lý đơn hàng & công nợ + chatbot Zalo | P1 | DEVOPS | DEVOPS | LOCAL_RELEASE_GATE_PARTIAL (NO_DOCKER) | 2026-03-07 10:19 UTC |

## Stage Legend
- **INTAKE**: PM received request
- **BA**: Requirement refinement + acceptance criteria
- **DEV**: Implementation in progress
- **TEST**: Validation and bug triage
- **DEVOPS**: Release prep/deploy/rollback readiness
- **DONE**: Completed
- **BLOCKED**: Waiting for dependency/approval

## SLA Targets (suggested)
- P0: first response ≤ 10 min
- P1: first response ≤ 30 min
- P2: first response ≤ 2h
- P3: first response ≤ 8h

## Notes
- Production-impact/security-sensitive changes require explicit human approval.
- For deep trace, request task log in `it-department/tasks/<TASK_ID>.md`.
