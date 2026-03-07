# IT Department (24/7) - OpenClaw Setup

Model baseline: `openai-codex/gpt-5.3-codex`
Roles: PM, BA, Dev, Tester, DevOps

## Sessions
- `it-pm`
- `it-ba`
- `it-dev`
- `it-tester`
- `it-devops`

## Operating model
1. PM receives request and creates task brief.
2. BA refines requirement into stories + acceptance criteria.
3. Dev implements and returns implementation note.
4. Tester validates against AC and returns pass/fail + bugs.
5. DevOps prepares release/deploy/rollback plan and executes when approved.

## Handoff contract
Every handoff must include:
- Task ID
- Context
- Input artifacts
- Expected output format
- Deadline/priority
- Risks/blockers

## 24/7 policy
- Keep sessions persistent.
- Trigger tasks into PM first.
- PM orchestrates cross-role handoff.
- Any production/security-sensitive action must require explicit human approval.

## Suggested channel policy
- Inbound requests -> PM session
- PM delegates by sending messages to role sessions
- PM sends final summary back to user

