# IT Department Playbook (Bản đóng gói nhanh)

## Mục tiêu
Xây một “phòng ban IT” vận hành gọn, phản hồi nhanh, và không phụ thuộc vào 1 người duy nhất.

---

## 1) Cấu trúc phòng ban tối giản (nhưng hiệu quả)

### 1.1 Vai trò cốt lõi
- **IT Lead / Head of IT**
  - Chịu trách nhiệm roadmap, ngân sách, tiêu chuẩn vận hành.
- **System & Network Admin**
  - Hạ tầng, server, mạng, backup, giám sát.
- **IT Support / Helpdesk (L1/L2)**
  - Tiếp nhận ticket, xử lý sự cố người dùng, bàn giao escalations.
- **Security Owner (part-time/full-time tùy quy mô)**
  - Chính sách bảo mật, audit, hardening, incident response.
- **Automation/Tools Owner**
  - Chuẩn hóa quy trình, script/tool nội bộ, giảm việc lặp lại.

> Team nhỏ có thể gộp vai trò, nhưng **trách nhiệm vẫn phải rõ ràng**.

### 1.2 Ma trận trách nhiệm (RACI nhẹ)
- Mỗi mảng (mạng, endpoint, tài khoản, backup, bảo mật, SaaS...) phải có:
  - **Owner (A)**: chịu trách nhiệm cuối cùng
  - **Executor (R)**: người làm
  - **Backup owner**: người thay thế khi nghỉ/khẩn cấp

---

## 2) Quy trình vận hành bắt buộc

### 2.1 Ticket-first (không xử lý miệng)
- Mọi yêu cầu đi qua ticket/chat channel có tracking.
- Ticket phải có:
  - Mức độ ưu tiên: P1/P2/P3/P4
  - Ảnh hưởng: bao nhiêu user/hệ thống nào
  - Deadline/SLA

### 2.2 Phân loại mức độ sự cố
- **P1**: Hệ thống trọng yếu down / ảnh hưởng diện rộng.
- **P2**: Dịch vụ degrade nặng, có workaround hạn chế.
- **P3**: Lỗi đơn lẻ hoặc không chặn nghiệp vụ chính.
- **P4**: Yêu cầu cải tiến, tác vụ chuẩn.

### 2.3 SLA đề xuất (tham khảo)
- P1: phản hồi ≤ 10 phút, cập nhật mỗi 30 phút.
- P2: phản hồi ≤ 30 phút.
- P3: phản hồi ≤ 4 giờ làm việc.
- P4: phản hồi ≤ 1 ngày làm việc.

### 2.4 Escalation rõ ràng
- L1 xử lý checklist chuẩn.
- Nếu quá 15–30 phút không tiến triển (P1/P2) -> escalate L2/L3 ngay.
- Có kênh “incident-war-room” cho sự cố lớn.

---

## 3) Bộ tài liệu phải có (nếu thiếu là nghẽn)

- **Runbook theo dịch vụ** (khởi động lại an toàn, rollback, health check).
- **Sơ đồ hạ tầng** (network, server, SaaS, phụ thuộc hệ thống).
- **Asset inventory** (thiết bị, serial, chủ sở hữu, trạng thái).
- **Onboarding/Offboarding checklist**.
- **Backup & Restore playbook** (đã test restore).
- **Incident template + Postmortem template**.

> Quy tắc vàng: “Không có tài liệu = chưa hoàn thành công việc”.

---

## 4) Tool stack tối thiểu

- **Ticketing**: Jira Service Management / Freshservice / Zendesk / Linear + form.
- **ChatOps**: Slack/Discord/Telegram channel riêng cho IT + alerts.
- **Monitoring**: Uptime + metrics + logs (Prometheus/Grafana/Datadog/Sentry…).
- **Password/Secrets**: 1Password/Bitwarden/Vault.
- **MDM/Endpoint**: Intune/Jamf/Workspace ONE (tùy nền tảng).
- **Knowledge base**: Notion/Confluence/Git repo docs.
- **Automation**: Scripts + cron + workflow (GitHub Actions/n8n/Ansible).

---

## 5) Bảo mật tích hợp vào vận hành (không để cuối)

### 5.1 Baseline bảo mật
- MFA bắt buộc cho mọi tài khoản quản trị.
- Principle of Least Privilege (quyền tối thiểu).
- Patch OS/app định kỳ (monthly + emergency patch path).
- Endpoint hardening + disk encryption + screen lock policy.

### 5.2 Data safety
- Backup 3-2-1 (3 bản sao, 2 loại media, 1 bản offsite).
- Test restore định kỳ (ít nhất hàng quý).
- Phân loại dữ liệu + quyền truy cập theo vai trò.

### 5.3 Incident response
- Checklist phát hiện -> cô lập -> khắc phục -> phục hồi -> hậu kiểm.
- Giữ timeline sự cố và bằng chứng log.

---

## 6) Nhịp vận hành (cadence)

- **Daily (15 phút)**: review ticket nóng, blockers, thay đổi trong ngày.
- **Weekly**: review SLA, top vấn đề lặp lại, kế hoạch cải tiến.
- **Monthly**: capacity, cost, security posture, backlog automation.
- **Quarterly**: diễn tập sự cố, test restore, rà quyền truy cập.

---

## 7) KPI để đo “hiệu quả thật”

- MTTA (Mean Time to Acknowledge)
- MTTR (Mean Time to Resolve)
- % ticket đúng SLA
- Tỷ lệ sự cố lặp lại
- % tác vụ đã tự động hóa
- CSAT nội bộ (mức hài lòng người dùng)

> Đừng chỉ đo “đóng bao nhiêu ticket”, hãy đo “giảm bao nhiêu sự cố tái diễn”.

---

## 8) Lộ trình triển khai 30 ngày (siêu thực dụng)

### Tuần 1
- Chốt vai trò + owner từng mảng.
- Chuẩn hóa kênh ticket + quy tắc ưu tiên P1–P4.
- Tạo 5 runbook quan trọng nhất.

### Tuần 2
- Cài dashboard monitoring tối thiểu + alert routing.
- Chuẩn hóa onboarding/offboarding.
- Dựng asset inventory bản đầu.

### Tuần 3
- Áp chính sách MFA + rà soát tài khoản admin.
- Viết backup/restore playbook + test restore 1 lần.
- Setup postmortem template.

### Tuần 4
- Review KPI baseline.
- Chốt danh sách top 10 việc lặp lại để automation.
- Họp retrospective: giữ gì, bỏ gì, tối ưu gì.

---

## 9) Mẫu chuẩn ngắn gọn

### Incident update (mẫu)
- **Sự cố**:
- **Ảnh hưởng**:
- **Nguyên nhân tạm thời**:
- **Hành động đang làm**:
- **ETA cập nhật tiếp**:

### Postmortem (mẫu)
- What happened?
- Impact?
- Root cause?
- What fixed it?
- Action items (owner + deadline)?

---

## 10) Nguyên tắc giúp team chạy “mượt”

1. Ưu tiên rõ ràng hơn là làm nhiều.
2. Tự động hóa việc lặp lại.
3. Không đổ lỗi cá nhân, chỉ sửa hệ thống.
4. Viết tài liệu ngay khi vừa xử lý xong.
5. Mọi thứ quan trọng đều có owner + deadline.

---

## TL;DR
Muốn phòng ban IT hiệu quả: **role rõ + ticket chuẩn + tài liệu sống + monitoring + bảo mật nền + cải tiến liên tục**.  
Làm đúng 30 ngày đầu là thấy khác biệt rõ.
