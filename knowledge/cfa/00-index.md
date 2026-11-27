# 00_INDEX — Bộ DNA Chương trình CFA (SCFA) v1.2
**Mục đích:** Bản đồ tổng của bộ tài liệu DNA — giúp người & AI biết **task nào đọc file nào**, ai sở hữu, và quy ước cập nhật.
**Cập nhật:** 07/2026 (8 ICP — bổ sung ICP 08 Du học sinh) · **BU:** SCFA / Khối Tài chính – Đầu tư.

> Bộ DNA gồm **5 nhóm**, tiền tố theo nhóm. Mọi file dùng chung house style (header thuộc tính → KHI NÀO DÙNG → glossary → nội dung → footer). Tagline chính thức: **"Học viện đào tạo CFA hàng đầu Việt Nam"**.

---

## 1. CẤU TRÚC 5 NHÓM

| Nhóm | Tiền tố | Vai trò | Owner chính | Readers |
|---|---|---|---|---|
| **Product** | `PRD_` | Sản phẩm/chương trình là gì | Học thuật / Sản phẩm | Market, Sales, Content, Event |
| **Market** | `MKT_` | Khách hàng & định vị thị trường | Market / Insight | Sales, Content, Event, Product |
| **Message** | `MSG_` | Thông điệp, giọng văn, content | Content / MKT Leader | Sales, Event, Design |
| **Sales** | `SLS_` | Công cụ tư vấn & chốt | Sales | Content, Market |
| **Brand & Guardrails** | `BRD_` | Quy tắc đọc trong MỌI task | Brand / MKT Leader / SCFA | Tất cả |

---

## 2. DANH MỤC FILE (20 file)

**PRD — Product (5/5)**
- `PRD_01_overview` — cửa ngõ: định vị, tagline, tổng quan, bản đồ file
- `PRD_02_curriculum` — 3 Level, syllabus, điều kiện, quy chế thi, triển khai SAPP
- `PRD_03_outcomes` — năng lực đầu ra, pass rate (🔒 nội bộ), timeline
- `PRD_04_pricing` — học phí + lệ phí CFA + ưu đãi phân khúc + guard rail báo giá
- `PRD_05_faculty` — đội ngũ giảng viên (đang public), quy tắc nhãn CFA®

**MKT — Market (4/5)**
- `MKT_01_icp-profile` — 8 ICP (ICP 01–08: SV năm 1 / SV năm 2–4 / SV trái ngành / NĐL 0–3 / NĐL 3–5 / NĐL >5 / NĐL trái ngành / Du học sinh) **[v2.1]**
- `MKT_02_customer-journey` — 5 giai đoạn tâm lý, commitment ladder, điểm rò rỉ
- `MKT_03_positioning` — định vị + 3 trụ + RTB
- `MKT_04_competitor-landscape` — SAPP vs đối thủ (🔒 nội bộ)
- `MKT_05_lifecycle-stages` — ⏸️ **tạm bỏ qua** (chờ định nghĩa CRM)

**MSG — Message (3/3)**
- `MSG_01_messaging-framework` — core message, message house, proof, message theo persona/funnel
- `MSG_02_content-pillars` — 3 tuyến nội dung + ma trận kênh
- `MSG_03_tone-and-voice` — giọng văn, xưng hô, từ cấm/nên dùng, CTA, hashtag

**SLS — Sales (3/3)**
- `SLS_01_sales-script-framework` — 4 bước Inbound + GPCTBA + điều hướng hình thức học
- `SLS_02_objection-library` — objection theo persona/đối thủ + script
- `SLS_03_faq-sales` — FAQ 6 phần (A-F)

**BRD — Brand & Guardrails (5/5) — đọc trong MỌI task**
- `BRD_01_visual-identity` — font, màu, token, 7 nguyên tắc bất biến
- `BRD_02_cfa-compliance` — nhãn CFA®, pass rate, "cam kết đầu ra ≠ đảm bảo đậu"
- `BRD_03_data-privacy` — không lộ email/SĐT, ẩn PII, giới hạn mốc dữ liệu
- `BRD_04_glossary` — naming chuẩn + thuật ngữ
- `BRD_05_proof-points` — kho proof point chính thức

---

## 3. TASK NÀO ĐỌC FILE NÀO

| Khi bạn cần… | Đọc trước (cùng nhóm BRD) | File chính |
|---|---|---|
| Viết caption/ads/social | BRD_02, BRD_03, BRD_04 | MSG_01, MSG_03, MKT_01, BRD_05 |
| Viết landing page | BRD_01, BRD_02, BRD_03 | MSG_01, PRD_01, PRD_04, BRD_05 |
| Lên kế hoạch content | — | MSG_02, MSG_01, MKT_02 |
| Thiết kế slide/poster/visual | BRD_01, BRD_02 | MSG_03, BRD_05 |
| Tư vấn / onboard Sales | BRD_02, BRD_03 | SLS_01, MKT_01, SLS_03, PRD_04 |
| Xử lý khách so sánh/từ chối | BRD_02 | SLS_02, MKT_04, MKT_03 |
| Báo giá khách | BRD_03 | PRD_04 (guard rail), MKT_01 |
| Trình bày kết quả/proof | BRD_02 | BRD_05, PRD_03 (🔒 nội bộ) |
| Brief định vị/positioning | — | MKT_03, PRD_01, MKT_04 |
| Làm việc với data CRM/HubSpot | **BRD_03 (bắt buộc)** | MKT_01, MKT_02 |

> **Quy tắc vàng:** Trước mọi task có **content public** → đọc `BRD_02` (compliance) + `BRD_04` (naming) + `MSG_03` (giọng). Trước mọi task đụng **dữ liệu khách** → đọc `BRD_03`.

---

## 4. GUARDRAILS CỐT LÕI (rút gọn — chi tiết trong BRD)

- ⛔ KHÔNG "đảm bảo đậu / pass 100%"; KHÔNG nêu **số pass rate** trên content public → dùng **"1000+ học viên thành công"** (`BRD_02`, `BRD_05`).
- ⛔ KHÔNG lộ **email/SĐT** khách; ẩn PII; chỉ dữ liệu BU CFA, từ 2025-01-01 (`BRD_03`).
- ✅ Nhãn **CFA®** dùng như tính từ; naming chuẩn (`BRD_02`, `BRD_04`).
- ✅ Xưng hô: **SV = "bạn"**, **NĐL = "Anh/Chị"** (`MSG_03`).
- ✅ Visual: SVN-Gilroy, headers UPPERCASE, green #009C67 (`BRD_01`).
- ⛔ KHÔNG nhắc tên đối thủ trên content public (`MKT_04`).

---

## 5. QUY ƯỚC CẬP NHẬT

- Mỗi file có header **Version + Owner**; sửa nội dung → tăng version + đổi ngày `Cập nhật`.
- File có **single source of truth**, các file khác **tham chiếu chéo** (không copy số liệu). VD: giá chỉ ở `PRD_04`; proof chỉ ở `BRD_05`; quy chế thi ở `PRD_02`.
- Thay đổi **tagline / positioning / giọng văn** cần MKT Leader duyệt.
- Vùng `[CẦN XÁC NHẬN]` / `[SAPP fill-in]` phải điền & dẫn nguồn trước khi dùng cho content chính thức.

## 6. CÔNG VIỆC CÒN MỞ

- **[07/2026] Tái cấu trúc 5 → 7 ICP:** đã đồng bộ `MKT_01` (v2.0), `MKT_02`, `MKT_03`, `MSG_01`, `PRD_01`, `SLS_01`, `SLS_02`. Cần rà nhanh khi động tới: `SLS_03_faq-sales`, `MKT_04`, `MSG_02` (nếu có nhắc chân dung).
- **[07/2026] Số liệu ICP cần điền `[CẦN XÁC NHẬN]`:** thu nhập/lương theo mốc kinh nghiệm (ICP 04/05/06/07); ngành gốc thực tế của NĐL trái ngành (ICP 07); cơ chế thanh toán quốc tế cho du học sinh (ICP 08).
- `MKT_05_lifecycle-stages` — chờ định nghĩa lifecycle CRM (Lead/MQL/SQL/Customer + tiêu chí vào-ra).
- `PRD_05_faculty` — chốt hướng xử lý claim "100% GV pass 3 Level/charterholder" (3 GV hiện chỉ Pass Level 2).
- Số liệu `[CẦN XÁC NHẬN]` còn lại: phí hội viên CFA, chính sách trả góp/hoàn tiền chi tiết, số liệu ROI nội bộ.
- ⚠️ **KHÔNG dùng public** số liệu quy mô thị trường CFA Việt Nam đang trôi nổi (số charterholder, % nữ) — nguồn cũ (~2016), chưa xác minh. Chỉ dùng proof "1000+ học viên thành công".

---

*File: `00_INDEX.md` | Version: v1.2 — Cập nhật 07/2026 | BU: SCFA*
*Bộ DNA: 20 file (19 hoàn thành + MKT_05 tạm hoãn). Đọc file này đầu tiên khi bắt đầu bất kỳ task nào.*
