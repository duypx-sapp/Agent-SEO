# Kiến Trúc Lời Chào Hàng Theo Hình Mẫu — SC (Offer Architecture) · SAPP Academy

> **Nguồn:** Tài liệu **SC-only**. Hoàn thiện bộ ba tài liệu SC cùng *Phân Tích Hình Mẫu Người Mua SC* (v3.0) và *Thang Cam Kết SC* (v1.0). 12 loại offer (#1–12) dùng chung vocabulary với hệ thống CMA để đối chiếu chéo giữa các sản phẩm không bị nhiễu.
>
> **Trạng thái:** Bản dựng mới **v1.0**. Toàn bộ ma trận ★ là **suy luận lần đầu** — SC trước đây chưa có ma trận offer/anti-pattern riêng theo hình mẫu, cần Sales/BUH review và pilot trước khi dùng làm chuẩn chính thức.
>
> **Phạm vi áp dụng:** SC Core (Quản Trị Tài Chính Doanh Nghiệp) — **DUY NHẤT**.
>
> **Nền tảng ứng dụng:** Đọc cùng *Thang Cam Kết SC v1.0* (bắt buộc đọc trước) — tài liệu này chỉ trả lời "offer nào, ưu tiên ra sao, trình tự thế nào", không lặp lại phần tâm lý/pain đã có ở đó.

---

## Tóm Tắt Điều Hành

Tài liệu chuẩn hóa **Kiến trúc lời chào hàng (Offer Architecture)** riêng cho SC theo từng **hình mẫu N0–N4 / ICP2 / ICP3**. Mỗi hình mẫu quy định trong một thẻ: danh mục offer theo 4 tầng ưu tiên (Cốt lõi / Hỗ trợ / Tùy chọn / Cấm dùng) + trình tự phễu (Entry → Core → Closing) + Cấm dùng riêng.

**3 điểm lệch chuẩn của SC — phải nhớ trước khi dùng tài liệu này:**

1. **N0-SC không có offer enrollment**, giống nurture-only của các sản phẩm khác — cấm tuyệt đối #4, #5, #7, #9, #11, #12.
2. **N1-SC phải giữ #12 (Trải nghiệm thử + Gói cam kết) ở mức NHẸ NHẤT** (1 CĐ, không combo lớn) — đây là hình mẫu DUY NHẤT trong toàn hệ thống SC mà cam kết ở L7 không tỷ lệ thuận với urgency, vì rào cản là ngân sách thật chứ không phải nhận thức giá trị.
3. **N2-SC cần "khơi đau" ở tầng Nhận diện (#1/#2) trước khi bất kỳ offer nào khác kích hoạt** — khác các hình mẫu urgency-cao (N1/N3) nơi pain đã hiển nhiên, N2 "dễ thở nhưng đau ẩn" nên bán offer cấp cao quá sớm sẽ thất bại.

Nguyên tắc cốt lõi (giữ nguyên từ hệ thống gốc): **Loại lời chào hàng phải khớp chính xác với mức độ tin tưởng và tâm lý ra quyết định của khách hàng, không phụ thuộc vào những gì đội ngũ đang có sẵn.**

---

## Phần 1 — Khung Tư Duy: Offer Architecture Là Gì

### 1.1 Ba Tầng Quyết Định Khi Thiết Kế Lời Chào Hàng

| Tầng quyết định | Câu hỏi cốt lõi | Người chịu trách nhiệm | Lỗi phổ biến |
|---|---|---|---|
| **Tầng 1 — Kiến trúc** | Với hình mẫu SC này, **loại offer nào** là chính xác? | S&M Leader / BUH | Dùng một loại offer rập khuôn cho mọi hình mẫu SC (vd. luôn mở đầu bằng combo lớn) |
| **Tầng 2 — Trình tự** | Offer này ở **bậc nào** trên Thang cam kết SC (L1→L7)? | Marketing Lead | Thúc ép offer cấp cao quá sớm (VD: mời N0 vào buổi tư vấn 1:1, hoặc pitch combo 5A cho N1) |
| **Tầng 3 — Thực thi** | Offer nói **nội dung gì, định khung ra sao, chạy kênh nào**? | Đội Content/Creative | Định khung sai hình mẫu — VD dùng ngôn ngữ "cứu hỏa dòng tiền" (N1) cho N2 vốn chưa thấy đau cấp tính |

### 1.2 Nguyên Lý Trung Tâm: Loại Offer = Hàm Số Của (Mức Độ Tin Tưởng × Tâm Lý Ra Quyết Định)

Ví dụ cùng ở bậc L3 (Tín hiệu phù hợp), loại offer đúng cho từng hình mẫu SC khác biệt hoàn toàn:

* **N0 (Hộ vừa lên đèn):** *(Không áp dụng L3 chuẩn)* — N0 dừng ở L1–L4, xem Phần 3.
* **N1 (Người sống sót):** Công cụ tự chẩn đoán tối giản (bảng dòng tiền ngắn hạn/điểm hòa vốn) — trả kết quả ngay, KHÔNG cần backend phức tạp.
* **N2 (Người mù số):** Quiz "Đọc vị Tài chính Doanh nghiệp" — đã có sẵn (`quiz_chan_doan_tai_chinh.html`), trả kết quả cá nhân hóa theo 3 nhóm (A/B/C).
* **N3 (Người cất cánh):** Proof point cụ thể theo ngành/case thật — KHÔNG dùng proof chung chung, vì skepticism ở N3 là thiếu bằng chứng, không phải thiếu động lực.
* **N4 (Người giữ thành):** *(Ở bậc L3, offer là đánh giá nhanh tình trạng phân bổ vốn 1:1 kín đáo)* — không public, không đại trà.
* **ICP2 (KTT/Trưởng phòng TC-KT):** Bài tự đánh giá "khoảng trống giữa kỹ thuật và tư duy quản trị" — theo đúng làn.
* **ICP3 (Quản lý cấp trung):** Bài tự chẩn đoán "vì sao đề xuất trước bị từ chối" — theo đúng chức năng (Sales/Marketing/Ops/HR).

---

## Phần 2 — Phân Loại: 12 Loại Lời Chào Hàng Chuẩn (Giữ Nguyên Vocabulary Chung)

Số hiệu offer (#1–12) dùng nhất quán với hệ thống CMA — không đổi để tránh gây nhiễu khi đối chiếu chéo giữa các sản phẩm.

**Nhóm I — Nhận diện (L1–L2)**
* **#1. Nội dung thụ động (Passive Content):** Nội dung không kêu gọi hành động mạnh, khiến khách dừng lại vì thấy liên quan trực tiếp.
* **#2. Tấm gương phản chiếu bản thân (Identity Mirror):** Nội dung/trắc nghiệm ngắn giúp khách tự nhận diện vấn đề của mình.

**Nhóm II — Chẩn đoán (L3)**
* **#3. Nam châm thu hút chiều sâu (Lead Magnet):** Tài liệu chuyên sâu có giá trị dùng ngay (template dòng tiền, checklist).
* **#4. Bài đánh giá/Chẩn đoán (Assessment):** Bài kiểm tra trả kết quả cá nhân hóa ngay lập tức.
* **#5. Xác nhận điều kiện (Eligibility Confirm):** Câu trả lời chắc chắn về điều kiện đầu vào.
* **#6. Bộ bằng chứng thực tế (Proof-of-Reality Pack):** Câu chuyện/case thật của người đi trước.

**Nhóm III — Bằng chứng xã hội & Giáo dục (L3–L4)**
* **#7. Lớp học chuyên sâu/Webinar (Masterclass):** Sự kiện trực tuyến chứng minh tính khả thi.
* **#8. Hội thảo/Sự kiện cộng đồng (Workshop):** Sự kiện trực tiếp tại cộng đồng nghề nghiệp/tiểu thương.
* **#9. Bàn tròn giám đốc (Executive Roundtable):** Sự kiện khép kín dành cấp điều hành, thư mời đích danh.
* **#10. Xem trước lớp học (Cohort Preview):** Cho thấy hồ sơ/chức danh người học cùng.

**Nhóm IV — Tư vấn, Trải nghiệm & Cam kết (L5–L7)**
* **#11. Buổi tư vấn (Advisory Session):** Làm việc 1:1 với TVTS/cố vấn để định hình combo + tính giá trị thực tế.
* **#12. Trải nghiệm thử & Gói cam kết (Trial + Enrollment):** Học thử (L6) + đòn bẩy giá + nghi thức chào mừng (L7).

---

## Phần 3 — Kiến Trúc Offer Theo Từng Hình Mẫu SC (N0 → N4, ICP2, ICP3)

**Ký hiệu ưu tiên:** ★★★ Cốt lõi bắt buộc · ★★ Hỗ trợ có điều kiện · ★ Tùy chọn phụ · ✕ Cấm dùng.

### 3.1 Bảng Kim Chỉ Nam SC — Tra 1 Phút

| Hình mẫu | ★★★ Cốt lõi | ★★ Hỗ trợ | ★ Tùy chọn | ✕ Cấm dùng |
|---|---|---|---|---|
| **N0** Hộ vừa lên đèn | 1, 2, 6, 8 | 3, 10 | — | **4, 5, 7, 9, 11, 12** |
| **N1** Người sống sót | 1, 3, 6, 11, **12 (nhẹ)** | 2, 4, 10 | — | 7, 8, 9 |
| **N2** Người mù số | 1, 2, 4, 6, 10, 11, 12 | 3, 5, 7, 8 | 9 | — |
| **N3** Người cất cánh | 1, 2, 6, 10, 11, 12 | 3, 4, 5, 9 | 7, 8 | — |
| **N4** Người giữ thành | 9, 11 | 6, 10 | 1, 12 | 2, 3, 4, 5, 7, 8 |
| **ICP2** *(4 làn)* | 1, 2, 4, 6, 10, 11, 12 | 3, 5, 7 | 8 | 9 |
| **ICP3** *(4 làn)* | 1, 2, 4, 6, 10, 11, 12 | 3, 5, 7, 8 | — | 9 |

**Khác biệt đáng chú ý:**
- N0 cấm tới **6/12 loại offer** (nhiều nhất toàn hệ thống SC) — vì không có mục tiêu enrollment, y hệt logic A0-CMA.
- N1 có **#12 ở mức Cốt lõi nhưng ghi rõ "(nhẹ)"** — duy nhất trong toàn bảng có chú thích điều kiện ngay tại Kim chỉ nam, vì đây là ngoại lệ dễ bị vi phạm nhất.
- N4 cấm **6/12 loại offer** giống N0 nhưng theo hướng ngược lại — N0 cấm mọi thứ "cấp cao", N4 cấm mọi thứ "đại trà".
- N2/N3/ICP2/ICP3 không có ô Cấm nào ở N2/N3 — đây là các hình mẫu "trung tâm" của hệ thống, hầu hết loại offer đều có chỗ dùng, chỉ khác mức ưu tiên.

### 3.2 Ba Điều Đọc Ngang Bảng Cho Thấy Ngay

1. **#11 Buổi tư vấn 1:1 là cốt lõi của 6/7 hình mẫu** (trừ N0) — đúng định vị advisory-led xuyên suốt hệ thống SC.
2. **N0 và N4 là hai cực đối lập:** N0 cấm mọi offer "cấp cao" (5,9,11,12 — chưa kể 4,7); N4 cấm mọi offer "đại trà" (2,3,4,7,8). Ở giữa là dải chuyển tiếp dần từ N1 đến N3.
3. **#4 Bài đánh giá đổi vai trò theo hình mẫu:** Cốt lõi ở N2 (khơi đau ẩn — dùng quiz đã có sẵn) và ICP2/ICP3 (tự chẩn đoán gap kỹ năng/vì sao đề xuất bị từ chối), chỉ Hỗ trợ ở N1/N3 (họ đã biết đau, không cần chẩn đoán sâu bằng hành động ngay), và cấm hẳn ở N0 (chưa tin tool) lẫn N4 (dị ứng công cụ đại trà, thay bằng đánh giá 1:1 kín đáo).

### 3.3 Bảy Thẻ Chi Tiết Theo Từng Hình Mẫu SC

---

#### 🌱 N0 — Hộ Vừa Lên Đèn · SC: Nurture (không enroll)

* **Câu hỏi tâm lý chốt:** *"Tôi cần làm gì để không bị phạt, và có cần thuê ai giúp không?"*
* **Tư duy kiến trúc:** Content về tuân thủ pháp lý, **không giới thiệu SC Core cụ thể**. Không có sản phẩm chính thức để bán (SC Starter/Dòng ③ chưa launch).

**Danh mục offer**

| Ưu tiên | Offer |
|---|---|
| ★★★ Cốt lõi | #1 Nội dung hóa đơn điện tử/kê khai thuế mới<br>#2 Câu chuyện hộ KD khác đã chuyển đổi thành công<br>#6 Proof Pack — case chuyển đổi thật<br>#8 Hội nhóm địa phương/sự kiện tiểu thương |
| ★★ Hỗ trợ | #3 Checklist tổng quan (không phải lộ trình SC Core)<br>#10 Gặp gỡ đại lý thuế/kế toán dịch vụ không chính thức |
| ★ Tùy chọn | — |
| ✕ Cấm | #4 Bài đánh giá · #5 Xác nhận điều kiện · #7 Webinar · #9 Bàn tròn giám đốc · **#11 Tư vấn 1:1 · #12 Trải nghiệm thử + enrollment** |

**Trình tự phễu**

| Giai đoạn | Nội dung |
|---|---|
| Entry | Nội dung mạng xã hội về hóa đơn điện tử/kê khai — không nhắc SC Core |
| Core | → Câu chuyện hộ KD chuyển đổi thành công · Hội nhóm tiểu thương |
| Closing | *(Không áp dụng)* |

* **Cấm dùng:** Bất kỳ offer nào có CTA "đăng ký SC Core"; đo lường bằng SQL/OPP (đúng ra đo bằng engagement); tạo urgency giả ngoài urgency thật từ chính sách thuế.

---

#### 🆘 N1 — Người Sống Sót · Đỉnh tử thần #1

> ⚠️ **Điều chỉnh quan trọng nhất của toàn tài liệu:** #12 phải NHẸ (1 CĐ SC7) — ngược với nguyên tắc anchor-cao áp dụng cho mọi hình mẫu SC khác.

* **Câu hỏi tâm lý chốt:** *"Tôi cần biết ngay bây giờ phải làm gì để không hết tiền — không phải học một khóa dài."*
* **Tư duy kiến trúc:** Tốc độ là tất cả. Offer phải giải quyết được ngay trong tuần, không phải chương trình dài hơi.

**Danh mục offer**

| Ưu tiên | Offer |
|---|---|
| ★★★ Cốt lõi | #1 Nội dung cứu hỏa dòng tiền ("bán được hàng mà sao vẫn thiếu tiền")<br>#3 Template dòng tiền ngắn hạn/điểm hòa vốn (tải về, không backend phức tạp)<br>#6 Proof Pack — câu chuyện "thoát hiểm" thật<br>#11 Tư vấn nhanh, trực tiếp<br>**#12 Đăng ký 1 CĐ SC7 (nhẹ)** |
| ★★ Hỗ trợ | #2 Tấm gương<br>#4 Tự chẩn đoán nhanh (ngắn, không sâu như N2)<br>#10 Cohort preview cùng cảnh ngộ vốn mỏng |
| ★ Tùy chọn | — |
| ✕ Cấm | #7 Masterclass · #8 Workshop *(quá chậm cho urgency N1)* · #9 Bàn tròn giám đốc |

**Trình tự phễu**

| Giai đoạn | Nội dung |
|---|---|
| Entry | "Bán được hàng mà sao vẫn thiếu tiền" — nội dung cứu hỏa dòng tiền |
| Core | → Template dòng tiền/điểm hòa vốn tải về ngay → Câu chuyện thoát hiểm thật → Cohort cùng cảnh ngộ |
| Closing | → Tư vấn nhanh, trực tiếp (không chờ lịch) → **Đăng ký 1 CĐ SC7, KHÔNG upsell combo lớn** |

* **Cấm dùng:** Đề xuất combo 3A/5A ở bất kỳ bậc nào trong lần tư vấn đầu; mời tham gia sự kiện/webinar dài (mất thời gian của nhóm cần hành động ngay); phóng đại kiểu "1 ngày cứu cả công ty".

---

#### 🌊 N2 — Người Mù Số · Lõi của ICP1, dễ thở nhưng đau ẩn

* **Câu hỏi tâm lý chốt:** *"Tôi có đang thực sự kiểm soát được công ty, hay chỉ đang may mắn?"*
* **Tư duy kiến trúc:** Đau bị che giấu — offer ở Nhóm I (#1/#2) phải khơi đau trước, bán urgency trực tiếp sẽ thất bại vì họ chưa thấy vấn đề rõ.

**Danh mục offer**

| Ưu tiên | Offer |
|---|---|
| ★★★ Cốt lõi | #1 Nội dung khơi đau ẩn ("doanh thu tăng mà lãi không tăng")<br>#2 Tấm gương ("bạn đang quản lý hay đang may mắn?")<br>#4 Quiz "Đọc vị Tài chính Doanh nghiệp" *(đã có sẵn — `quiz_chan_doan_tai_chinh.html`)*<br>#6 Proof Pack alumni cùng ngành<br>#10 Cohort preview<br>#11 Tư vấn theo industry lane<br>#12 Đăng ký combo ⭐5A |
| ★★ Hỗ trợ | #3 Tài liệu tổng quan<br>#5 Xác nhận điều kiện<br>#7 Masterclass khơi đau quy mô lớn<br>#8 Workshop cộng đồng CEO |
| ★ Tùy chọn | #9 Bàn tròn *(chỉ nếu N2 quy mô gần N3)* |
| ✕ Cấm | — *(không có cấm cứng — hầu hết offer đều có chỗ dùng, chỉ khác mức ưu tiên)* |

**Trình tự phễu**

| Giai đoạn | Nội dung |
|---|---|
| Entry | "Doanh thu tăng mà lãi không tăng?" — khơi đau ẩn, KHÔNG bán urgency trực tiếp |
| Core | → Tấm gương identity threat → Quiz cá nhân hóa → Alumni cùng ngành → Cohort preview |
| Closing | → Tư vấn đúng industry lane → Học thử preview SC1/SC2 → **Đăng ký ⭐5A (anchor mặc định)** |

* **Cấm dùng:** Bán urgency trực tiếp ở Entry (họ chưa thấy đau); mở đầu bằng combo 1 CĐ lẻ thay vì anchor 5A; dùng proof/case sai ngành nếu đã xác định ngành cụ thể.

---

#### 🚀 N3 — Người Cất Cánh · Đỉnh tử thần #2 · WTP cao nhất

> ⚠️ **Skepticism = thiếu bằng chứng, không phải thiếu động lực.** #6 Proof-of-Reality phải cụ thể theo ngành/case thật — dùng proof chung chung ở N3 là lỗi vận hành nghiêm trọng nhất của hình mẫu này.

* **Câu hỏi tâm lý chốt:** *"Chương trình này có thực sự hiểu bài toán ngành/quy mô của tôi, hay lại chung chung như mấy lớp CEO tôi đã học?"*
* **Tư duy kiến trúc:** Hai biến thể (đa điểm/gọi vốn) dùng chung khung offer nhưng khác nội dung Entry/Core.

**Danh mục offer**

| Ưu tiên | Offer |
|---|---|
| ★★★ Cốt lõi | #1 Thought leadership theo biến thể ("lãi mà tiền cạn" hoặc gọi vốn)<br>#2 Tấm gương ("đã học vài lớp CEO rồi, thất vọng vì chung chung")<br>#6 Proof Pack theo ngành/case thật *(cốt lõi tuyệt đối)*<br>#10 Cohort preview cùng quy mô/ngành<br>#11 Tư vấn, cân nhắc Senior nếu B2B/gọi vốn<br>#12 Đăng ký 5A/5B/5C/3D hoặc CEO VVIP L2 |
| ★★ Hỗ trợ | #3 Lead magnet chuyên sâu<br>#4 Bài đánh giá nếu cần<br>#5 Xác nhận điều kiện<br>#9 Bàn tròn *(nếu hướng gọi vốn/investor)* |
| ★ Tùy chọn | #7 Masterclass<br>#8 Workshop |
| ✕ Cấm | — *(không cấm loại offer nào tuyệt đối, nhưng cấm THỰC THI sai — xem cấm dùng)* |

**Trình tự phễu**

| Giai đoạn | Nội dung |
|---|---|
| Entry | Theo biến thể: "Lãi mà tiền cạn" (đa điểm) hoặc thought leadership gọi vốn |
| Core | → Thừa nhận thẳng thất vọng trước đó → Proof point NGÀNH CỤ THỂ → Cohort preview đúng quy mô |
| Closing | → Tư vấn (Senior nếu B2B/gọi vốn) → Cho phép mang business case thật vào → Đăng ký combo hoặc CEO VVIP L2 |

* **Cấm dùng:** Dùng proof/case chung chung để trả lời phản đối "có fit ngành không?"; giới thiệu chương trình trước khi thừa nhận thất vọng của họ với các lớp CEO trước; bỏ qua bước "mang business case thật vào" — đây là điểm khác biệt lớn nhất so với các hình mẫu khác.

---

#### 🏔️ N4 — Người Giữ Thành · Hiếm, giá trị cao, không phải khối lượng

* **Câu hỏi tâm lý chốt:** *"Đây có phải đối tác đủ tầm để bàn chuyện phân bổ vốn/kế nhiệm của tôi không?"*
* **Tư duy kiến trúc:** Chỉ vào phễu qua Referral/sự kiện điều hành. Gần như không chạy quảng cáo đại trà.

**Danh mục offer**

| Ưu tiên | Offer |
|---|---|
| ★★★ Cốt lõi | #9 Roundtable/sự kiện kín cho chủ DN tầm cao<br>#11 Tư vấn cấp cao — **bắt buộc Senior Advisor/BUH** |
| ★★ Hỗ trợ | #6 Proof/peer signal cấp điều hành<br>#10 Cohort preview theo tier |
| ★ Tùy chọn | #1 Thought leadership (LinkedIn organic)<br>#12 Enrollment có nghi thức phù hợp cấp điều hành |
| ✕ Cấm | #2 Tấm gương đại trà · #3 Lead magnet công khai · #4 Bài đánh giá công khai · #5 Xác nhận điều kiện đại trà · #7 Masterclass · #8 Workshop cộng đồng |

**Trình tự phễu**

| Giai đoạn | Nội dung |
|---|---|
| Entry | Referral hoặc LinkedIn thought leadership (làm quen, không bán) |
| Core | → Roundtable/sự kiện kín → Proof/peer signal cấp điều hành |
| Closing | → Tư vấn cấp cao (BUH) → Đăng ký 7CĐ/CEO VVIP, nghi thức phù hợp — không rình rang |

* **Cấm dùng:** Đưa vào bất kỳ chiến dịch quảng cáo đại trà nào; public quiz/lead magnet; junior advisor tiếp nhận; đối xử như nguồn khối lượng.

---

#### 📊 ICP2 — KTT / Trưởng Phòng TC-KT · 4 Làn *(2.1 CFO/FD · 2.2 SME · 2.3 Startup Scale · 2.4 Fractional CFO)*

* **Câu hỏi tâm lý chốt:** *"Tôi có kỹ thuật rồi — tôi còn thiếu gì để được nhìn nhận ở tầng quản trị?"*
* **Tư duy kiến trúc:** 4 làn chỉ đổi nội dung Entry/Core (#1/#2/#10) — Closing (#12) giữ nguyên combo theo ICP, không đổi theo làn.

**Danh mục offer**

| Ưu tiên | Offer |
|---|---|
| ★★★ Cốt lõi | #1 Theo làn (career ceiling)<br>#2 Tấm gương career ceiling<br>#4 Tự đánh giá "khoảng trống kỹ thuật-quản trị"<br>#6 Proof Pack<br>#10 Cohort preview **đúng làn**<br>#11 Tư vấn<br>#12 Đăng ký 5D (mặc định) hoặc 3B |
| ★★ Hỗ trợ | #3 Lead magnet<br>#5 Xác nhận điều kiện<br>#7 Masterclass |
| ★ Tùy chọn | #8 Workshop cộng đồng nghề |
| ✕ Cấm | #9 Bàn tròn giám đốc |

**Trình tự phễu**

| Giai đoạn | Nội dung |
|---|---|
| Entry | Theo làn — 4 hook riêng |
| Core | → Tự đánh giá gap → Cohort preview đúng làn (peer sai làn là lỗi vận hành) |
| Closing | → Tư vấn xác nhận mục tiêu → Đăng ký 5D/3B |

* **Cấm dùng:** Mời chéo làn ở #10 (vd mời Làn 2.4 xem cohort của Làn 2.1); đổi combo đề xuất theo làn — chỉ hook được đổi.

---

#### 📋 ICP3 — Quản Lý Cấp Trung Vận Hành · 4 Làn *(3.1 Sales · 3.2 Marketing · 3.3 Operations · 3.4 HR)*

* **Câu hỏi tâm lý chốt:** *"Tôi giỏi việc của mình — vậy sao tôi không bảo vệ được ngân sách bằng ngôn ngữ tài chính?"*
* **Tư duy kiến trúc:** 4 làn theo chức năng, không theo ngành như N2/N3. Có thể cần hỗ trợ ngân sách công ty duyệt (khác ICP1 tự chi).

**Danh mục offer**

| Ưu tiên | Offer |
|---|---|
| ★★★ Cốt lõi | #1 Theo làn/chức năng<br>#2 Tấm gương "đề xuất bị từ chối"<br>#4 Tự chẩn đoán "vì sao đề xuất trước bị từ chối"<br>#6 Proof Pack<br>#10 Case đúng chức năng<br>#11 Tư vấn (+ template đề xuất nội bộ nếu cần)<br>#12 Đăng ký 3E |
| ★★ Hỗ trợ | #3 Lead magnet<br>#5 Xác nhận điều kiện<br>#7 Masterclass<br>#8 Workshop |
| ★ Tùy chọn | — |
| ✕ Cấm | #9 Bàn tròn giám đốc |

**Trình tự phễu**

| Giai đoạn | Nội dung |
|---|---|
| Entry | Theo làn — 4 hook chức năng |
| Core | → Tự chẩn đoán → Case đúng chức năng (sai chức năng giảm sức thuyết phục) |
| Closing | → Tư vấn (hỗ trợ đề xuất nội bộ nếu công ty trả) → Đăng ký 3E, có thể qua HR/L&D |

* **Cấm dùng:** Giới thiệu SC7/SC8/SC9 (quá kỹ thuật, không liên quan vai trò); dùng ưu đãi làm cứu cánh đầu tiên cho objection "công ty không có ngân sách" — dùng template đề xuất nội bộ trước.

---

## Phần 4 — Offer Evolution Theo Vòng Đời Doanh Nghiệp: Bản Đồ Vòng Đời SC

**Lộ trình vòng đời điển hình xuyên ICP1:**

> Hộ kinh doanh buộc kê khai thực (**N0**, nurture) → *(nếu khủng hoảng)* đốt vốn mồi trước hòa vốn (**N1**) → ổn định 1 đơn vị nhưng mù số (**N2**, lõi) → tăng trưởng nhanh, đa điểm hoặc cần vốn (**N3**) → dòng tiền dư, câu hỏi phân bổ vốn (**N4**, hiếm).

ICP2 và ICP3 KHÔNG đi theo lộ trình này — vòng đời của họ là **cá nhân** (thăng tiến nghề nghiệp), độc lập với DN đang ở ngưỡng nào.

**Hàm ý chiến lược riêng SC:**

1. **N2 là lõi khối lượng nhưng chu kỳ bán chậm nhất** — khác N1/N3 (có thể chốt rất nhanh vì urgency rõ), N2 cần đầu tư nội dung khơi đau dài hạn trước khi bán được. Đo KPI tốc độ chuyển đổi cho N2 theo kỳ vọng khác N1/N3. **⚠️ Hệ quả đo lường (bổ sung v1.1):** đuôi lead N2 thường **vượt cửa sổ attribution chuẩn (30 ngày)** — booking chín muộn rơi ra ngoài kỳ → **Cost/Booking của N2 bị hiểu thấp hơn thực tế**. Khi pilot N2, chốt trước với BUH: chấp nhận số bị hiểu thấp, hay nới cửa sổ attribution riêng cho N2.
2. **N1 không tạo doanh thu lớn trực tiếp — chỉ có giá trị nếu nuôi thành công lên N2 sau khủng hoảng.** Đo lường sai (kỳ vọng combo lớn từ N1) sẽ khiến đội ngũ bỏ nhóm này hoặc cố ép sai offer.
3. **N2/N3 là lõi khối lượng, N4 là lõi quan hệ/uy tín.** N2/N3 chạy performance marketing số lượng lớn; N4 chạy quan hệ 1:1/referral giá trị cao — không dùng chung kênh/ngân sách.
4. **ICP2/ICP3 là kênh B2C song song, không phụ thuộc chu kỳ DN** — có thể chạy always-on, không cần đợi mùa cao điểm như ICP1.

---

## Phần 5 — Danh Mục Cấm Dùng (Anti-Pattern) Tổng Hợp SC

| # | Anti-pattern | Áp dụng cho | Vì sao cấm |
|---|---|---|---|
| 1 | Dùng offer cần backend build phức tạp chưa tồn tại (calculator, score-simulator mới) | Tất cả | Không khả thi vận hành — ngoại lệ: quiz N2 đã có sẵn, không tính vào cấm này |
| 2 | Bịa số benchmark (stat, testimonial) chưa có dữ liệu thật | Tất cả | Phá uy tín — `12_social-proof.md` còn nhiều slot placeholder, không tự chế số |
| 3 | Áp KPI enrollment/SQL cho N0 | N0 | N0 là nurture, đo bằng engagement |
| 4 | Giới thiệu offer cấp cao (#9/#11/#12) cho N0 | N0 | Vi phạm cứng — N0 không có mục tiêu chốt |
| 5 | Đề xuất combo 3A/5A cho N1 ngay ở lần tư vấn đầu | N1 | Ngược nguyên tắc L7-nhẹ — rào cản N1 là ngân sách thật |
| 6 | Bán urgency trực tiếp cho N2 ở Entry | N2 | N2 chưa thấy đau — cần khơi đau trước, bán urgency thẳng sẽ thất bại |
| 7 | Dùng proof/case chung chung khi N3 phản đối "có fit ngành không?" | N3 | Skepticism = thiếu bằng chứng cụ thể, không phải thiếu động lực |
| 8 | Mời chéo ngành lane (vd mời case XD/SX cho lead Thương mại) ở N2/N3 | N2, N3 | Giảm sức thuyết phục, đôi khi phản tác dụng |
| 9 | Dồn ngân sách marketing đại trà vào N4 | N4 | N4 là quan hệ/referral, không phải nguồn khối lượng |
| 10 | Junior advisor tiếp N4 hoặc lead có Cờ B2B lớn | N4, Cờ B2B | Một câu sai bản chất = mất deal giá trị cao vĩnh viễn |
| 11 | Kéo dài L1-L4 khi lead đã có Cờ Cú Sốc Kiểm Soát | Bất kỳ hình mẫu nào có cờ | Lead đã có pain cấp tính — kéo dài xây nhận thức làm mất trust |
| 12 | Ép cá nhân chốt riêng khi tín hiệu B2B/Doanh nghiệp nhóm đã rõ | Bất kỳ hình mẫu nào có Cờ B2B | Mất cơ hội lớn hơn — chuyển ngay sang quy trình doanh nghiệp |
| 13 | Mời chéo làn ở #10 Cohort Preview cho ICP2/ICP3 | ICP2, ICP3 | Peer sai làn/chức năng giảm sức thuyết phục |
| 14 | Đổi combo đề xuất theo làn nội bộ ICP2/ICP3 | ICP2, ICP3 | Combo cố định theo ICP — chỉ hook/case được đổi theo làn |

---

## Phần 6 — Nguyên Tắc Kiến Trúc Cứng (SC)

1. **Không dùng offer cần backend build mới** (calculator, quiz phức tạp) trừ tài sản đã có sẵn (quiz N2). Thay bằng bằng chứng người thật.
2. **Không bịa số benchmark.** Số liệu dẫn chứng tra tại `12_social-proof.md` — nhiều trường còn là placeholder, dùng authority proof đã xác nhận (100+ giờ nghiên cứu, giảng viên CEO/CFO ACCA/CFA/CMA) khi chưa có số.
3. **N0-SC không có mục tiêu enrollment** — đo bằng engagement, không SQL/OPP; cấm mọi offer cấp cao (#9/#11/#12).
4. **Mô hình advisory-led** — marketing không bao giờ chốt trực tiếp; mọi trường hợp bắt buộc bước tư vấn 1:1 (trừ N0).
5. **Phân loại theo ngưỡng tài chính DN (ICP1) hoặc tâm lý vai trò (ICP2/ICP3)** — không theo ngành/quy mô đơn thuần; đặc thù ngành chỉ là ghi chú bên trong N2/N3.
6. **Format ≠ Function.** Cùng một loại offer (vd #10 Cohort Preview) phục vụ chức năng khác tùy hình mẫu — luôn hỏi "offer này giữ chức năng gì trên ladder cho hình mẫu này".
7. **Không đòi mức cam kết cao hơn mức tin tưởng hiện tại; không nhảy cóc quá 2 bậc.**
8. **L3 bắt buộc trả giá trị/kết quả ngay lập tức** — không kết thúc bằng "chúng tôi sẽ liên hệ lại".
9. **N1 phải giữ #12 ở mức NHẸ** (1 CĐ) — ngoại lệ duy nhất với nguyên tắc anchor-cao mặc định của toàn hệ thống SC.
10. **N2 bắt buộc khơi đau (#1/#2) trước khi kích hoạt offer khác** — bán urgency trực tiếp khi chưa khơi đau sẽ thất bại. **Sắc hóa ở tầng campaign (v1.1):** cụ thể là **tầng nhận diện (L1-L2 ≈ TOFU) KHÔNG đặt mục tiêu thu lead, không CTA cứng, không form** — chỉ khơi đau + nuôi pool retargeting; **lead chỉ sinh ở tầng MOFU** (trên tệp đã ấm). Đây là ràng buộc kết cấu, không chỉ là tông giọng.
11. **Urgency chỉ dựa căn cứ thật:** chính sách thuế 2026 (N0), khủng hoảng dòng tiền thực tế (N1), mốc mùa vụ/budget planning (ICP2/ICP3) — không dùng đếm ngược giả.

---

## Phần 7 — Quy Trình Tra Cứu 2 Bước & Offer Fit Card

### Bước 1 — Xác Định Hình Mẫu + Làn (nếu có)
Dùng bộ câu hỏi chẩn đoán của *Thang Cam Kết SC v1.0* (Phần 3.0) — đặc biệt câu hỏi #4 (tách N1) và câu hỏi Cờ Cú Sốc Kiểm Soát/B2B (Phần 3, hỏi ở mọi ngưỡng).

### Bước 2 — Tra Kim Chỉ Nam (3.1) → Mở Thẻ Hình Mẫu (3.3) → Viết Nội Dung Theo Tầng 3 (Phần 1.1)

### Offer Fit Card — QC Trước Khi Brief

```
┌─────────────────────────────────────────────────────────────┐
│  OFFER FIT CARD — SC                                          │
│  1. Hình mẫu mục tiêu (N0-N4/ICP2/ICP3) + làn:  _______       │
│  2. Bậc Ladder của offer (L1–L7):               _______       │
│  3. Loại offer (#1–12 theo Phần 2):             _______       │
│  4. Mức ưu tiên (★★★/★★/★/✕, Phần 3.1):          _______       │
│     (Nếu ✕ → DỪNG, chọn lại loại offer)                       │
│  5. Câu hỏi tâm lý duy nhất offer này trả lời:                │
│     "________________________________________"                │
│  6. [N0] Có vô tình dùng offer #4/5/7/9/11/12 không?          │
│     [ ] Không  [ ] N/A                                        │
│  7. [N1] #12 có đang NHẸ (1 CĐ) không, hay vô tình lên combo? │
│     [ ] Đúng nhẹ  [ ] N/A                                     │
│  8. [N2] Đã khơi đau (#1/#2) trước khi bán urgency chưa?      │
│     [ ] Có  [ ] N/A                                           │
│  9. [N3] Đã có proof/case NGÀNH CỤ THỂ, hay đang chung chung? │
│     [ ] Cụ thể  [ ] N/A                                       │
│ 10. [N4] Có đang bị xử lý như nguồn khối lượng không (sai)?   │
│     [ ] Không  [ ] N/A                                        │
│ 11. Có Cờ Cú Sốc Kiểm Soát/B2B chồng lên không — đã xử lý     │
│     đúng quy trình cờ chưa?                                   │
│     [ ] Có, đã xử lý đúng  [ ] Không áp dụng                  │
│ 12. Có vi phạm Anti-pattern nào (Phần 5)?                     │
│     [ ] Không  [ ] Có → ghi số # và sửa trước khi brief       │
└─────────────────────────────────────────────────────────────┘
```

---

## Phần 8 — Các Điểm Còn Mở

1. **Toàn bộ ma trận ★ của cả 7 hình mẫu SC là suy luận lần đầu** — khác CMA (nơi A4 đã có dữ liệu MQL/SQL thực chiến), SC hiện chưa có hình mẫu nào trong tài liệu này được vận hành thử. Cần pilot nhỏ (1 hình mẫu, ví dụ N2 — lõi khối lượng) trước khi mở rộng ngân sách. **⚠️ Điều kiện chặn pilot N2 (bổ sung v1.1):** cụm creative BOFU của N2 (#6 Proof Pack testimonial/case ROI) **không được chạy tới khi có ≥1 proof N2 thật** — trước đó chỉ dùng authority proof (100+ giờ nghiên cứu, GV CEO/CFO ACCA/CFA/CMA), tuyệt đối không bịa số.
2. **Xác nhận nguyên tắc "#12 nhẹ" của N1** bằng thử nghiệm thực tế trong 1 quý — đây là giả thuyết chưa có KPI đối chứng.
3. **Đồng bộ định kỳ với *Phân Tích Hình Mẫu Người Mua SC* và *Thang Cam Kết SC*** — cả ba tài liệu cần rà soát chéo khi một bên cập nhật. *(Đã đồng bộ 10/07/2026: bộ ba nâng lên archetype v3.1 · commitment-ladder v1.1 · offer-architecture v1.1 sau đợt rà chéo với tầng campaign MKT.)*
4. **Quiz N2 (`quiz_chan_doan_tai_chinh.html`)** cần audit lại tình trạng kỹ thuật (đã có bugfix trước đó) trước khi đưa vào làm offer #4 chính thức trên quy mô lớn.
5. **N4 và ICP2 Làn 2.4** là hai điểm có ít dữ liệu vận hành nhất trong toàn bộ hệ thống SC — cần thêm dữ liệu thực chiến trước khi đầu tư nội dung sâu.

---

*Tài liệu lưu hành nội bộ SAPP Academy · Phiên bản v1.1 · Phạm vi: SC Core duy nhất · Tổng hợp 09/07/2026, cập nhật 10/07/2026 · dùng chung vocabulary 12 loại offer với hệ thống CMA.*
*Đọc cùng: Phân Tích Hình Mẫu Người Mua SC v3.1 · Thang Cam Kết SC v1.1.*
> **Changelog v1.1 (10/07/2026):** (B#3) Thêm cảnh báo attribution 30 ngày đếm hụt N2 (§4.1). (C) Sắc hóa nguyên tắc N2: L1-L2 ≈ TOFU không thu lead (Phần 6, rule 10). (C) Thêm điều kiện chặn pilot N2 — cụm proof BOFU chờ proof thật (§8). Ma trận ★ và 7 thẻ hình mẫu giữ nguyên. Đồng bộ cùng `archetype v3.1` và `commitment-ladder v1.1`.
**Quy định bảo mật:** Tuyệt đối không chia sẻ tài liệu này ra ngoài hệ thống mạng nội bộ của công ty.
