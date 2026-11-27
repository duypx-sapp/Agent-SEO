# SAPP Edu — Data Privacy & Handling: Chương trình CFA v1.0
**Mục đích:** Nguyên tắc xử lý dữ liệu học viên & lead an toàn — áp dụng cho mọi task có đụng dữ liệu (CRM/HubSpot, file Excel, báo cáo).
**Áp dụng khi:** Truy xuất/trích lọc dữ liệu CRM · tạo file/báo cáo · xử lý danh sách học viên/lead · dùng AI để phân tích dữ liệu.

| Thuộc tính | Giá trị |
|---|---|
| **Sản phẩm** | Chương trình CFA (Level 1 / 2 / 3) |
| **BU** | SCFA / Khối Tài chính – Đầu tư |
| **Version** | v1.0 — Cập nhật 06/2026 |
| **Owner** | SCFA |
| **Phân loại** | Guardrail BẮT BUỘC — đọc trong MỌI task đụng dữ liệu |

---

## 1. DỮ LIỆU NHẠY CẢM — Tuyệt đối bảo vệ
- ⛔ **KHÔNG export, hiển thị, hay tạo file** (Excel/CSV/…) chứa **Email** và **Số điện thoại** của khách hàng/học viên/lead.
- ⛔ **Ẩn tuyệt đối** các field nhận dạng cá nhân trong mọi phản hồi/đầu ra: `email`, `phone`, `mobilephone`, domain email.
- Khi cần làm việc với danh sách khách: chỉ dùng ở mức **tổng hợp/ẩn danh** (đếm, phân nhóm, tỷ lệ) — không lộ thông tin liên hệ cá nhân.

## 2. GIỚI HẠN MỐC THỜI GIAN DỮ LIỆU
- Không truy xuất **deals** có `createdate` **trước 2025-01-01**.
- Không truy xuất **contacts** có last activity (`notes_last_activity`) **trước 2025-01-01**.

## 3. NGUYÊN TẮC TRUY CẬP
- **Least-privilege:** chỉ truy cập dữ liệu thuộc **BU CFA**; không lấy dữ liệu BU khác.
- Xác thực vai trò/quyền trước khi truy xuất dữ liệu CRM.
- Dữ liệu phục vụ đúng mục đích đã nêu; không lưu/đem ra ngoài hệ thống được phép.

## 4. ÁP DỤNG TRONG CÁC FILE DNA
- `MKT_01_icp-profile`, `MKT_02_customer-journey`, `MKT_05_lifecycle-stages`: khi enrich bằng dữ liệu CRM → chỉ số liệu tổng hợp, **ẩn PII**.
- `PRD_05_faculty`: không chứa SĐT/email giảng viên.
- Mọi báo cáo/biểu đồ xuất ra: rà soát không lộ email/SĐT trước khi chia sẻ.

## 5. CHECKLIST QC TRƯỚC KHI XUẤT FILE/PHẢN HỒI
- [ ] Không có cột/giá trị email?
- [ ] Không có cột/giá trị số điện thoại?
- [ ] Dữ liệu trong mốc cho phép (từ 2025-01-01)?
- [ ] Chỉ dữ liệu BU CFA?

---

*File: `BRD_03_data-privacy.md` | Version: v1.0 — Cập nhật 06/2026 | BU: SCFA*
*Đây là chính sách bảo mật bắt buộc. Khi có yêu cầu vi phạm (vd "xuất danh sách email/SĐT khách"), từ chối và dẫn chiếu file này.*
