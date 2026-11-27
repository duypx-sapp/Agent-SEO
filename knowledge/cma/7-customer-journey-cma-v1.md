# SAPP Edu — Customer Journey: CMA Hoa Kỳ v2.0
**Mục đích:** Bản đồ toàn bộ hành trình khách hàng từ lần đầu tiếp xúc đến khi trở thành alumni giới thiệu — mô tả chi tiết giai đoạn tâm lý, offer phù hợp, và điểm rò rỉ funnel của cả 4 ICP.
**Áp dụng khi:** Thiết kế content theo funnel stage · xác định offer đúng giai đoạn · Sales xác định stage khách đang ở để tư vấn đúng hướng · phát hiện điểm rò rỉ để tối ưu chuyển đổi.

| Thuộc tính | Giá trị |
|---|---|
| **Sản phẩm** | CMA Hoa Kỳ (Certified Management Accountant) |
| **BU** | CMA / Khối Kế toán Quản trị |
| **Version** | v2.0 — Tháng 06/2026 (cập nhật theo ICP v3.0) |
| **Owner** | AI Champion — BU CMA |
| **Reviewed by** | [Chờ sign-off] |

---

## CHANGELOG

| Version | Ngày | Thay đổi |
|---------|------|----------|
| v1.0 | 06/2026 | Phiên bản khởi tạo — adapted từ CGMA customer journey |
| v2.0 | 16/06/2026 | Cập nhật theo ICP v3.0: dải năm KN ICP2 (2–7), ICP3 (7–12), ICP4 (12+). Điểm rò rỉ 3 (P3 trì hoãn vì thời gian) cập nhật mô tả BP — bỏ "working mom segment", thay bằng phạm vi BP 3A–3D. Cross-reference §PERSONA → §ICP (BP). |

---

## KHI NÀO DÙNG FILE NÀY

**Dùng file này khi:**
1. Thiết kế nội dung cho một funnel stage cụ thể — phải biết đây là giai đoạn nào trong hành trình.
2. Sales nhận được lead mới — xác định lead đang ở giai đoạn nào để chọn cách tiếp cận đúng.
3. Lập media plan hoặc phân bổ ngân sách campaign — tra Bảng Touchpoint § 8.
4. Phát hiện tại sao conversion rate thấp — tra Điểm Rò Rỉ § 9.
5. Xây dựng email nurture sequence — tra Journey Map chi tiết của từng ICP.

**KHÔNG dùng file này khi:**
- Cần chi tiết pain/friction của từng ICP → `icp-profile.md`
- Cần script xử lý objection cụ thể → `objection-library.md`
- Cần proof points để đưa vào content → `messaging-framework.md`

**Cross-reference bắt buộc:** `icp-profile.md` · `CMA_ICP_Matrix.md` · `product-pricing.md` · `objection-library.md`

---

## ĐỊNH NGHĨA THUẬT NGỮ NỘI BỘ

| Thuật ngữ | Định nghĩa |
|---|---|
| **Commitment Ladder** | Thang cam kết L1–L7 — khung điều phối offer trong hành trình. Nguyên tắc: không yêu cầu mức cam kết cao hơn mức tin tưởng hiện có. |
| **Trigger Window** | Cửa sổ cơ hội ngắn khi trigger mua hàng xuất hiện — ví dụ: lead vừa bị từ chối vòng tuyển Finance Manager. |
| **TOFU / MOFU / BOFU** | Top/Middle/Bottom of Funnel — tầng trên (awareness), giữa (consideration), dưới (decision) của funnel. |
| **Điểm rò rỉ** | Nơi ICP hay rớt khỏi funnel — fix một điểm rò rỉ thường hiệu quả hơn tăng budget TOFU. |
| **Offer code** | Mã định danh offer theo format P[ICP]-[STAGE]-[số] — ví dụ P2-UNA-01, P3-DEC-03. |
| **Trần nghề nghiệp** | Tình trạng bị kẹt ở vị trí kế toán kỹ thuật 3–5 năm không thăng tiến — pain cốt lõi nhất của P3. |

---

## MỤC LỤC

1. [Buyer Journey Map tổng thể](#1-buyer-journey-map-tổng-thể)
2. [Framework 5 giai đoạn tâm lý](#2-framework-5-giai-đoạn-tâm-lý)
3. [Bảng phân kỳ tâm lý 4 ICP × 5 giai đoạn](#3-bảng-phân-kỳ-tâm-lý-4-icp--5-giai-đoạn)
4. [Commitment Ladder — Thang cam kết L1–L7](#4-commitment-ladder--thang-cam-kết)
5. [Journey Map chi tiết — P1: Career Launcher (Minh / Giang)](#5-journey-map-chi-tiết--p1)
6. [Journey Map chi tiết — P2: Career Pivotter (Sương / Nhật Minh)](#6-journey-map-chi-tiết--p2)
7. [Journey Map chi tiết — P3: Ceiling Breaker (Chị Vân / Anh Minh)](#7-journey-map-chi-tiết--p3)
8. [Journey Map chi tiết — P4: Authority Builder (Anh Mạnh / Chị Trần Len)](#8-journey-map-chi-tiết--p4)
9. [Bảng Touchpoint × Giai đoạn × Kênh](#9-bảng-touchpoint--giai-đoạn--kênh)
10. [Điểm rò rỉ — Nơi khách hàng hay rớt khỏi funnel](#10-điểm-rò-rỉ)

---

## 1. Buyer Journey Map tổng thể

> Tầng nhìn cao nhất — 4 phase theo mô hình Inbound. Mỗi phase tương ứng với trạng thái tâm lý tổng thể và nhiệm vụ chính của Marketing & Sales.

| Phase | Inbound Stage | Trạng thái khách hàng | Marketing phải làm | Sales phải làm |
|-------|--------------|----------------------|--------------------|----------------|
| **ATTRACT** | Awareness | Chưa biết CMA. Hoặc biết nhưng chưa hình dung được CMA liên quan đến lộ trình của mình. | Facebook Ads (job title / năm KN targeting), LinkedIn organic & paid, YouTube/TikTok career content, bài chia sẻ trong group nghề nghiệp | Không có vai trò ở giai đoạn này. Không cold call khi chưa có signal. |
| **CONVERT** | Consideration | Biết CMA, đang tìm hiểu. So sánh CMA vs CFA vs ACCA vs MBA. Đang trong chế độ thu thập thông tin. | Landing page, Form capture, Career Assessment Tool, Webinar, Brochure — tất cả được tối ưu theo ICP và barrier cụ thể (tiếng Anh, thời gian, học phí) | Nurture warm lead từ form/webinar. Giải quyết barrier tiếng Anh ngay lần đầu — không để barrier này làm chậm hành trình. |
| **CLOSE** | Decision | Đang cân nhắc nghiêm túc. Đã chọn CMA về nhận thức nhưng chưa hành động vì tiền, thời gian, sợ thi rớt, hoặc chờ công ty đồng ý tài trợ. | HubSpot Meetings booking flow, alumni testimonial, urgency có căn cứ (cohort deadline), payment plan rõ ràng | 1:1 Advisory Session, confirm điều kiện đầu vào IMA, trình bày payment plan / corporate sponsorship, xử lý objection cuối. |
| **DELIGHT** | Advocacy | Đã enrolled và đang học hoặc đã hoàn thành. Tiềm năng trở thành nguồn referral — kênh hiệu quả nhất với P3 và P4. | Alumni program, testimonial request, speaking opportunity, referral incentive rõ ràng | Chăm sóc học viên đang học. Kết nối alumni với prospect cùng profile khi cần. |

---

## 2. Framework 5 giai đoạn tâm lý

> Đây là trục dọc của toàn bộ hành trình — mỗi ICP đi qua 5 giai đoạn này theo tốc độ và trải nghiệm tâm lý khác nhau. Không dùng offer sai giai đoạn.

**Giai đoạn 1 — Unaware**
ICP chưa nhận thức được vấn đề hoặc gap của bản thân. Không tìm kiếm giải pháp, chưa có nhu cầu rõ ràng. Giai đoạn này kết thúc khi ICP gặp một trigger (sự kiện kích hoạt) hoặc tiếp xúc với nội dung đủ sức "đặt tên" cho điều họ đang mơ hồ cảm nhận.

**Giai đoạn 2 — Problem Aware**
ICP đã nhận ra mình có gap hoặc vấn đề (trần nghề nghiệp, thiếu credential, muốn chuyển ngạch), nhưng chưa xác định được giải pháp phù hợp. Đây là giai đoạn ICP đang thu thập thông tin và tìm kiếm framework để định nghĩa chính xác gap của mình.

**Giai đoạn 3 — Solution Aware**
ICP đã hiểu rõ gap và đang chủ động tìm kiếm giải pháp. Họ biết có nhiều lựa chọn (CMA, ACCA, CFA, Master in Finance, MBA) và đang trong quá trình so sánh, đánh giá. Đây là giai đoạn cạnh tranh cao nhất — nếu CMA không xuất hiện đúng lúc với đúng argument, ICP sẽ chọn lựa chọn quen thuộc hơn.

**Giai đoạn 4 — Program Aware**
ICP đã biết đến CMA và đang cân nhắc nghiêm túc. Câu hỏi chuyển từ "giải pháp nào?" sang "CMA tại SAPP có thực sự phù hợp với mình không?" Giai đoạn này đòi hỏi offer giải quyết các friction cụ thể: tiếng Anh (P1/P2/P3), thời gian (P3), mục tiêu thi vs. học kiến thức (P4), điều kiện đầu vào IMA.

**Giai đoạn 5 — Decision**
ICP đã chọn CMA tại SAPP về mặt nhận thức nhưng chưa hành động. Rào cản còn lại: tài chính (P1/P2), timing (P3/P4), hoặc chờ công ty đồng ý tài trợ (P3/P4). Mục tiêu của offer ở giai đoạn này là tạo urgency có căn cứ và giảm thiểu rủi ro cảm nhận để ICP chuyển từ "sẽ làm" sang "làm ngay."

---

## 3. Bảng phân kỳ tâm lý 4 ICP × 5 giai đoạn

> Bảng quan trọng nhất trong file này. Luôn kiểm tra bảng này trước khi viết bất kỳ asset nào.

| Giai đoạn | P1 — Career Launcher | P2 — Career Pivotter | P3 — Ceiling Breaker | P4 — Authority Builder |
|-----------|---------------------|---------------------|---------------------|----------------------|
| **Unaware** | *"Sinh viên thì học xong đã, cần gì chứng chỉ bây giờ?"* | *"Mình đang làm kế toán, công việc ổn, cần gì thêm?"* | *"Mình làm KTT 8 năm, lên cao hơn chỉ là chuyện thời gian."* | *"Mình đã đủ kinh nghiệm, cần gì chứng chỉ thêm?"* |
| **Problem Aware** | *"Bạn bè mình nhiều đứa học chứng chỉ, mình có nên học không?"* | *"Mình làm 3 năm rồi mà lộ trình mờ quá, mắc kẹt ở đây."* | *"Mình bị bỏ qua vòng tuyển Finance Manager — họ chọn người có CMA."* | *"Mình thiếu credential quốc tế khi làm việc với investor nước ngoài."* |
| **Solution Aware** | *"CMA nghe hay nhưng học phí cao, tiếng Anh tôi yếu quá."* | *"CMA, ACCA, CFA — cái nào phù hợp nhất với mình để vào FP&A?"* | *"Cần cái gì chứng minh năng lực quản trị, không phải học lại từ đầu."* | *"CMA, ACCA hay MBA ngắn hạn? Cái nào tốt nhất cho CFO như mình?"* |
| **Program Aware** | *"SAPP có ổn không? Thi có đậu không với tiếng Anh của mình?"* | *"Tiếng Anh tôi yếu, học có kịp không? SAPP có hỗ trợ gì không?"* | *"SAPP có hiểu người bận như mình không? Học linh hoạt thế nào?"* | *"CMA có được quốc tế nhận không? Tôi muốn thi thật hay chỉ học kiến thức?"* |
| **Decision** | *"Bố mẹ đồng ý chưa? Có trả góp sinh viên không?"* | *"Thi rớt thì sao? Lịch học thế nào khi đi làm full-time?"* | *"Công ty có trả học phí không? Làm sao xin được? Lịch thế nào?"* | *"Đăng ký cho team hay cho cá nhân? Khi nào khai giảng cohort tới?"* |

**Hàm ý vận hành theo từng giai đoạn:**

| Giai đoạn | Hàm ý chung cho content |
|-----------|------------------------|
| **Unaware** | Không dùng pain-led nặng. Dùng career insight ("FP&A là vai trò lương cao nhất khối finance nội bộ") hoặc market data để "đặt tên" cơ hội — không gây áp lực khi chưa có trust. |
| **Problem Aware** | Cụ thể hóa gap theo ICP. Không giải thích lý thuyết — cho ICP framework để tự nhìn vào và nhận ra "đây là gap của mình." Với P2: "3 dấu hiệu bạn đang chạm trần kế toán." |
| **Solution Aware** | Định vị CMA là category riêng — không so sánh trực tiếp "CMA tốt hơn ACCA." Argument phải đủ mạnh: CMA = kế toán quản trị nội bộ, ACCA = kiểm toán và báo cáo ra ngoài. |
| **Program Aware** | Xử lý barrier cụ thể theo ICP. Đây là giai đoạn quan trọng nhất — không có offer đúng ở đây = ICP thoát ra và không quay lại. Barrier #1 cho mọi ICP: tiếng Anh. |
| **Decision** | Urgency phải có căn cứ thực tế (cohort deadline, số slot). Không tạo urgency giả — phá positioning chuyên nghiệp. Payment plan và bảo hành là đòn bẩy chính. |

---

## 4. Commitment Ladder — Thang cam kết

> Nguyên tắc cứng: không yêu cầu mức cam kết cao hơn mức tin tưởng hiện có. Không nhảy cóc từ L1 lên L5.

| Bậc | Tên cam kết | Ví dụ hành động | Yêu cầu từ ICP |
|-----|------------|----------------|----------------|
| **L1** | Download content | Nhận ebook, brochure, career guide, research report | Email address |
| **L2** | Form / Quiz ngắn | Điền Career Assessment, eligibility check form, quiz "CMA có phù hợp với bạn không?" | 3–5 phút + thông tin cơ bản |
| **L3** | Tham gia webinar / Event | Đăng ký và attend webinar "Lộ trình FP&A", "CMA là gì", career talk | 60–90 phút thời gian |
| **L4** | Workshop / Buổi học thử | Demo LMS, học thử 1 bài giảng mẫu trên platform | 30–60 phút trải nghiệm |
| **L5** | Advisory 1:1 | Đặt lịch tư vấn 1:1 với advisor | 30–45 phút + sẵn sàng chia sẻ profile nghề nghiệp |
| **L6** | Học thử module | Truy cập 48h vào 1 module thực sự của chương trình | Thời gian + quyết tâm thử nghiệm |
| **L7** | Đăng ký chính thức | Submit form + ký hợp đồng + payment | Cam kết tài chính đầy đủ |

**Nguyên tắc cứng:** Vi phạm Commitment Ladder với P3 và P4 (executive) tạo ấn tượng "đây là tổ chức push sales aggressively" — ngược với positioning IMA Gold Partner chuyên nghiệp.

**Tốc độ di chuyển trên thang — khác nhau theo ICP:**

| ICP | Tốc độ | Ghi chú cho Sales |
|-----|--------|-------------------|
| **P1** | Chậm | Cần xin phép gia đình. Không rush. L1 → L3 (webinar) → L2 (eligibility check) → L5 (advisory) theo trình tự. |
| **P2** | Trung bình | Core ICP — cần đi đủ từng bậc. Không skip L2 (assessment) vì đây là bước "đặt tên gap" quan trọng nhất với P2. |
| **P3** | Trung bình-nhanh | Điểm vào thường là L3 (webinar). Khi trigger mạnh (vừa bị từ chối Finance Manager), P3 có thể di chuyển nhanh hơn bình thường. |
| **P4** | Nhanh | Điểm vào thường là L3 (event) hoặc referral trực tiếp vào L5. Khi đã qualify mục tiêu, P4 quyết định trong 1–2 tuần. |

---

## 5. Journey Map chi tiết — P1: Career Launcher (Minh / Giang)

> Chân dung đầy đủ và pain points: `icp-profile.md` §ICP 1 (BP 1A–1C).

### 5.1 Trigger Windows — P1

| Trigger | Cửa sổ cơ hội | Tín hiệu nhận biết | Hành động Sales |
|---------|--------------|-------------------|-----------------| 
| **Vào internship tại Big4 / FDI** | 1–2 tuần sau khi nhận offer | Chia sẻ trên LinkedIn hoặc group | Cơ hội tốt nhất — P1 đang muốn nổi bật trước đồng nghiệp. Act trong 3 ngày. |
| **Thấy bạn cùng lớp bắt đầu học CMA** | 1 tuần sau khi biết | Đặt câu hỏi trong group hoặc message | FOMO trigger — kết nối ngay với content "sớm học sớm có lợi thế." |
| **Đọc JD tuyển dụng có ghi "CMA là lợi thế"** | 1–2 tuần sau khi đọc | Hỏi về CMA, tìm kiếm trên Google | Intent signal rõ nhất — P1 đã biết mình cần gì. |
| **Cuối năm 3 / đầu năm 4 — chuẩn bị tốt nghiệp** | 3–6 tháng trước tốt nghiệp | Hỏi về timeline học và thi | Timing tự nhiên nhất — P1 đang lên kế hoạch cho sau tốt nghiệp. |
| **Có CFA Level 1 — nhận ra cần thêm corporate finance** | 1–2 tuần sau khi nhận ra | Hỏi về sự khác biệt CMA vs CFA | P1 chất lượng cao — đã đầu tư, đang mở rộng. |

### 5.2 Hành trình 5 giai đoạn — P1

**Giai đoạn 1 — Unaware** *(kết thúc khi gặp trigger)*
P1 đang tập trung vào học đại học, chưa nghĩ đến chứng chỉ quốc tế. Nội dung phù hợp: không nói về chứng chỉ — nói về career path ("Big4 và FDI tìm gì ở sinh viên kế toán?").

**Giai đoạn 2 — Problem Aware** *(1–3 tuần)*
P1 nhận ra bạn bè đang học chứng chỉ và mình đang bị bỏ lại phía sau. Reframe: không phải P1 chưa chuẩn — P1 đang có cơ hội đầu tư sớm hơn hầu hết bạn cùng lứa.

**Giai đoạn 3 — Solution Aware** *(2–4 tuần)*
P1 đang đánh giá CMA, CFA, ACCA. Nếu không có content positioning rõ ràng, P1 sẽ chọn ACCA vì quen thuộc hơn (nhiều người nói đến hơn).

**Giai đoạn 4 — Program Aware** *(2–4 tuần)*
P1 đã biết CMA nhưng lo tiếng Anh và học phí. Cần giải quyết cả hai barrier này cùng lúc — không giải quyết được tiếng Anh, P1 trì hoãn vô hạn định.

**Giai đoạn 5 — Decision** *(2–4 tuần)*
Rào cản cuối: cần gia đình đồng ý và payment plan rõ ràng. Cung cấp script để P1 thuyết phục bố mẹ và tính toán cụ thể trả góp.

### 5.3 Offer đề xuất theo giai đoạn — P1

| Giai đoạn | Offer code | Tên offer | Level |
|-----------|-----------|-----------|-------|
| Unaware | P1-UNA-01 | "Big4 và FDI tìm gì ở sinh viên kế toán?" — Career Guide | L1 — Download PDF |
| Unaware | P1-UNA-02 | Quiz: "Chứng chỉ nào phù hợp với lộ trình của bạn?" | L2 — Quiz 3 phút |
| Problem Aware | P1-PA-01 | CMA vs CFA vs ACCA — Phân tích không thiên vị | L1 — Download PDF |
| Problem Aware | P1-PA-02 | Infographic: Lộ trình nghề nghiệp Finance từ 0–10 năm | L1 — Infographic |
| Solution Aware | P1-SA-01 | Webinar: "CMA là gì và tại sao sinh viên nên học sớm" | L3 — Webinar |
| Solution Aware | P1-SA-02 | Case study: Fresher có CMA vào Big4/FDI như thế nào | L1 — Content |
| Program Aware | P1-PGA-01 | Eligibility Check — Phiên bản sinh viên | L2 — Form 3 phút |
| Program Aware | P1-PGA-02 | "Tiếng Anh chuyên ngành tôi yếu — có học được CMA không?" — FAQ | L1 — PDF/email |
| Decision | P1-DEC-01 | 1:1 Advisory — Tư vấn lộ trình và điều kiện IMA | L5 — Advisory |
| Decision | P1-DEC-02 | Payment Plan Calculator sinh viên | L2 — Tool |
| Decision | P1-DEC-03 | Script thuyết phục gia đình đầu tư vào CMA | L1 — Template |
| Decision | P1-DEC-04 | Đăng ký CMA Full 2 Parts — Gói sinh viên ARCP | L7 → Enroll |

---

## 6. Journey Map chi tiết — P2: Career Pivotter (Sương / Nhật Minh)

> Chân dung đầy đủ và pain points: `icp-profile.md` §ICP 2 (BP 2A–2D).

### 6.1 Trigger Windows — P2

| Trigger | Cửa sổ cơ hội | Tín hiệu nhận biết | Hành động |
|---------|--------------|-------------------|-----------| 
| **Bị từ chối vòng ứng tuyển FP&A / Finance Manager** | 1–2 tuần sau khi nhận kết quả | Đề cập trong conversation, tìm kiếm credential | Trigger mạnh nhất — pain còn "nóng". Act trong 48h với framing cụ thể. |
| **Thấy đồng nghiệp nhảy lên FP&A nhờ CMA** | Vài ngày sau khi biết | Hỏi về CMA, đặt câu hỏi trong advisory | FOMO + pain — nurture aggressively nhưng không rush. |
| **Nhận feedback "cần thêm tư duy phân tích / quản trị"** | 1–4 tuần sau khi nhận feedback | Đề cập trong advisory, đặt câu hỏi về gap | Giai đoạn Problem Aware rõ nhất — cung cấp ngay assessment tool. |
| **Đọc JD FDI/MNC có ghi "CMA preferred"** | 1–2 tuần sau khi đọc | Tìm kiếm về CMA trên Google/Facebook | Intent signal — P2 đã nhận ra mình cần gì. |

*Lưu ý: P2 cần xử lý barrier tiếng Anh ngay từ lần đầu tiếp xúc. Nếu không giải quyết tiếng Anh ở lần tư vấn đầu tiên, P2 sẽ trì hoãn vô hạn định dù đã biết mình cần CMA.*

### 6.2 Hành trình 5 giai đoạn — P2

**Giai đoạn 1 — Unaware** *(kết thúc khi gặp trigger)*
P2 chưa thấy trần nghề nghiệp rõ ràng. Content tốt nhất: đặt tên cho vai trò FP&A như đích đến hấp dẫn, không nói về CMA. "Finance Business Partner kiếm bao nhiêu hơn kế toán kỹ thuật?"

**Giai đoạn 2 — Problem Aware** *(2–4 tuần — giai đoạn P2 ở lâu nhất)*
P2 nhận ra mình đang chạm trần nhưng chưa rõ cần làm gì. Offer cần cụ thể hóa gap: "3 dấu hiệu bạn đang chạm trần kế toán kỹ thuật." Career assessment tool là offer hiệu quả nhất.

**Giai đoạn 3 — Solution Aware** *(2–4 tuần)*
P2 đang so sánh CMA, ACCA, CFA, Master in Finance. Nếu không có nội dung positioning rõ ràng "CMA = quản trị nội bộ, ACCA = báo cáo ra ngoài," P2 sẽ chọn ACCA (quen thuộc hơn) hoặc trì hoãn.

**Giai đoạn 4 — Program Aware** *(2–4 tuần)*
Objection chính: "Tiếng Anh tôi yếu — có học được không?" Phải xử lý thật cụ thể và đưa ra bằng chứng (tài liệu tiếng Việt, video giảng viên Việt, tỷ lệ đỗ của SAPP) trước khi move sang Decision.

**Giai đoạn 5 — Decision** *(2–3 tuần)*
Hai rào cản song song: tài chính (payment plan) và sợ thi rớt (bảo hành). Cần xử lý cả hai: payment plan 0% + bảo hành học lại miễn phí nếu đủ điều kiện.

### 6.3 Offer đề xuất theo giai đoạn — P2

| Giai đoạn | Offer code | Tên offer | Level |
|-----------|-----------|-----------|-------|
| Unaware | P2-UNA-01 | "FP&A Analyst là gì? Lộ trình từ kế toán lên FP&A" | L1 — PDF/Infographic |
| Unaware | P2-UNA-02 | "Finance Business Partner kiếm bao nhiêu hơn kế toán?" | L1 — Data content |
| Unaware | P2-UNA-03 | Quiz: "Vai trò nào phù hợp với bạn trong 3 năm tới?" | L2 — Quiz |
| Problem Aware | P2-PA-01 | Career Assessment: "Bạn đang ở đâu trong hành trình tài chính?" | L2 — Tool 5 phút |
| Problem Aware | P2-PA-02 | "3 dấu hiệu bạn đang chạm trần kế toán kỹ thuật" | L1 — PDF |
| Problem Aware | P2-PA-03 | Email Series 5 ngày: "Từ kế toán lên FP&A — Lộ trình thực tế" | L2 — Email series |
| Solution Aware | P2-SA-01 | Webinar: "CMA là gì và tại sao FP&A cần CMA?" | L3 — Webinar |
| Solution Aware | P2-SA-02 | CMA vs CFA vs ACCA — Phân tích cho người muốn vào corporate finance | L1 — PDF |
| Program Aware | P2-PGA-01 | "Tiếng Anh tôi yếu — CMA có phù hợp không?" — FAQ thực tế | L1 — PDF/email |
| Program Aware | P2-PGA-02 | Eligibility Check — Đủ điều kiện IMA chưa? | L2 — Form 3 phút |
| Program Aware | P2-PGA-03 | Demo LMS — Xem thử nền tảng học CMA tại SAPP | L4 — Demo |
| Decision | P2-DEC-01 | 1:1 Advisory — Tư vấn lộ trình cá nhân hóa | L5 — Advisory |
| Decision | P2-DEC-02 | Payment Plan 0% — Chia nhỏ đầu tư | L1 — Thông tin |
| Decision | P2-DEC-03 | Chính sách bảo hành — Học lại miễn phí nếu thi rớt | L1 — Thông tin |
| Decision | P2-DEC-04 | Đăng ký CMA Full 2 Parts — Recorded Online | L7 → Enroll |

---

## 7. Journey Map chi tiết — P3: Ceiling Breaker (Chị Vân / Anh Minh)

> Chân dung đầy đủ và pain points: `icp-profile.md` §ICP 3 (BP 3A–3D).

### 7.1 Trigger Windows — P3

| Trigger | Cửa sổ cơ hội | Tín hiệu nhận biết | Hành động |
|---------|--------------|-------------------|-----------| 
| **Bị bỏ qua khi tuyển Finance Manager / Controller** | 1–2 tuần sau khi biết kết quả | Đề cập trong conversation, hỏi về gap | Trigger mạnh nhất — framing: "CMA là thứ còn thiếu trong hồ sơ của anh/chị." Act trong 48h. |
| **JD thăng tiến nội bộ ghi "CMA preferred"** | 1–2 tuần sau khi thấy JD | Hỏi về CMA, tìm kiếm thông tin | Intent signal — P3 đã có lý do cụ thể. Cung cấp thông tin và không push. |
| **Đồng nghiệp cùng cấp nhảy việc lên Finance Manager MNC** | Vài ngày sau khi biết | Đề cập hoặc thay đổi thái độ | FOMO + pain — nurture nhưng nhấn barrier thời gian là giải quyết được. |
| **Công ty tuyển Finance Manager mới — P3 muốn giữ vị trí** | 2–4 tuần trong quá trình tuyển | Tự đề cập áp lực, tìm cách nâng cấp CV | Cửa sổ hẹp — P3 đang có urgency tự thân. |

*Lưu ý: P3 thường đến từ Facebook Ads hoặc webinar — nhưng rào cản thời gian luôn xuất hiện đầu tiên. Phải giải quyết "Recorded Online học lúc nào cũng được" TRƯỚC khi nói đến bất kỳ nội dung nào khác.*

### 7.2 Hành trình 5 giai đoạn — P3

**Giai đoạn 1 — Unaware** *(kết thúc khi gặp trigger)*
P3 đang làm tốt ở vai trò hiện tại. Chưa thấy trần rõ ràng. Nội dung phù hợp: không nói về gap — nói về thị trường ("MNC đang tìm gì ở Finance Manager 2026?").

**Giai đoạn 2 — Problem Aware** *(2–4 tuần)*
P3 nhận ra mình cần thêm credential nhưng không chắc cần loại nào. Offer cần reframe: "Không phải anh/chị chưa đủ năng lực — thị trường chưa có cách nhìn thấy năng lực đó."

**Giai đoạn 3 — Solution Aware** *(2–4 tuần)*
P3 đang đánh giá CMA, ACCA, Master in Finance ngắn hạn. Argument must-win: "CMA = 6–9 tháng, không học lại từ đầu, được Fortune 500 công nhận." MBA / Master = dài hơn, đắt hơn, không focus vào corporate finance nội bộ.

**Giai đoạn 4 — Program Aware** *(1–3 tuần)*
Objection chính: "Tôi bận lắm" và "Tiếng Anh tôi mai một rồi." Giải quyết barrier thời gian TRƯỚC bằng demo Recorded Online — không giải thích nội dung CMA khi P3 còn đang lo về thời gian.

**Giai đoạn 5 — Decision** *(1–3 tuần)*
Hai yếu tố quan trọng nhất: (1) Corporate Sponsorship — cung cấp template xin công ty tài trợ; (2) Payment plan rõ ràng nếu tự chi. Khi cả hai resolved, P3 chốt nhanh.

### 7.3 Offer đề xuất theo giai đoạn — P3

| Giai đoạn | Offer code | Tên offer | Level |
|-----------|-----------|-----------|-------|
| Unaware | P3-UNA-01 | "Finance Manager MNC 2026 tìm gì ở ứng viên?" | L1 — Market insight PDF |
| Unaware | P3-UNA-02 | LinkedIn organic: "Tại sao KTT giỏi vẫn bị bỏ qua?" | Organic content |
| Problem Aware | P3-PA-01 | Career Gap Assessment: "Hồ sơ Finance Manager của bạn đang thiếu gì?" | L2 — Tool 5 phút |
| Problem Aware | P3-PA-02 | "3 lý do KTT bị loại khỏi vòng tuyển Finance Manager MNC" | L1 — PDF |
| Solution Aware | P3-SA-01 | Webinar: "Con đường từ KTT lên Finance Manager tại tập đoàn FDI" | L3 — Webinar |
| Solution Aware | P3-SA-02 | CMA vs Master in Finance vs ACCA — So sánh cho KTT muốn lên CFO | L1 — PDF |
| Program Aware | P3-PGA-01 | Demo Recorded Online LMS — "Học lúc nào cũng được, kể cả 11 giờ đêm" | L4 — Demo |
| Program Aware | P3-PGA-02 | Eligibility Check | L2 — Form 3 phút |
| Program Aware | P3-PGA-03 | ROI Calculator: Tính payback period CMA theo lộ trình của bạn | L2 — Tool |
| Decision | P3-DEC-01 | 1:1 Advisory — Tư vấn lộ trình và corporate sponsorship | L5 — Advisory |
| Decision | P3-DEC-02 | Template xin công ty tài trợ học phí CMA | L1 — Template |
| Decision | P3-DEC-03 | Payment Plan 0% + Bảo hành chất lượng | L1 — Thông tin |
| Decision | P3-DEC-04 | Đăng ký CMA Full 2 Parts — Recorded Online | L7 → Enroll |

---

## 8. Journey Map chi tiết — P4: Authority Builder (Anh Mạnh / Chị Trần Len)

> Chân dung đầy đủ và pain points: `icp-profile.md` §ICP 4 (BP 4A–4D).

### 8.1 Trigger Windows — P4

| Trigger | Cửa sổ cơ hội | Tín hiệu nhận biết | Hành động |
|---------|--------------|-------------------|-----------| 
| **Thấy peer CFO announce CMA trên LinkedIn** | 1 tuần sau khi thấy | Click vào post, comment, search CMA | FOMO + professional credibility. Kênh tốt nhất: LinkedIn organic. |
| **Gọi vốn quốc tế / M&A / chuẩn bị niêm yết** | 4–8 tuần trước khi process bắt đầu | Đề cập trong conversation, cần credential | Trigger mạnh nhất. Cửa sổ hẹp — act fast qua referral hoặc LinkedIn personal outreach. |
| **Đang tuyển Finance Manager mới** | 4–6 tuần trong quá trình tuyển | Hỏi về tiêu chí đánh giá CFO candidate | P4 cần hiểu framework — CMA là đáp án. Framing: "Dùng CMA để tuyển đúng người." |
| **Muốn cử team finance đi học** | Tùy — thường đầu năm tài chính | Đề cập muốn nâng cấp team | P4 học trước để đánh giá chất lượng — hoặc mua luôn cho nhóm. |

*Lưu ý: P4 thường không tự tìm thấy CMA qua cold Facebook. Kênh tốt nhất: LinkedIn + referral từ đồng nghiệp. Khi P4 đã đến, quyết định nhanh — không kéo dài tư vấn.*

### 8.2 Hành trình 5 giai đoạn — P4

**Giai đoạn 1 — Unaware** *(kết thúc khi gặp trigger)*
P4 không tìm kiếm giải pháp chủ động. Nội dung phải đến với P4 qua đúng kênh. Headline không được nói về "học thêm" — nói về "chuẩn hóa danh hiệu."

**Giai đoạn 2 — Problem Aware** *(1–2 tuần)*
P4 nhận ra mình thiếu credential quốc tế chính thức. Reframe khéo: không phải P4 yếu — P4 đang có cơ hội "đóng dấu" năng lực theo chuẩn quốc tế mà thị trường nhận ra.

**Giai đoạn 3 — Solution Aware** *(1–2 tuần — hiếm khi P4 tự đến đây qua cold marketing)*
Thường cần referral hoặc thấy peer CFO announce CMA. Argument: "CMA không dạy lại từ đầu — CMA chuẩn hóa những gì anh đã biết và thêm framework mới nhất."

**Giai đoạn 4 — Program Aware** *(1 tuần — P4 quyết định nhanh khi đã Program Aware)*
**Qualify mục tiêu ngay**: thi Full CMA hay chỉ học kiến thức? Đây là phân kỳ quan trọng nhất — không qualify được câu này, tư vấn sẽ đi sai hướng. Sau khi qualify, resolve tiếng Anh barrier và schedule advisory.

**Giai đoạn 5 — Decision** *(1–2 tuần)*
P4 quyết định nhanh khi mục tiêu rõ và tiếng Anh barrier được xử lý. Đề xuất corporate sponsorship nếu phù hợp (P4 thường có thể để công ty chi trả).

### 8.3 Offer đề xuất theo giai đoạn — P4

| Giai đoạn | Offer code | Tên offer | Level |
|-----------|-----------|-----------|-------|
| Unaware | P4-UNA-01 | LinkedIn organic: "CFO 2026 cần gì để làm việc hiệu quả với investor quốc tế?" | Organic content |
| Unaware | P4-UNA-02 | The Finance Leader Brief — Xu hướng quản trị tài chính 2026 | L1 — Business brief |
| Problem Aware | P4-PA-01 | "CFO Credential Checklist — Bạn đã có gì?" | L2 — Quiz 3 phút |
| Problem Aware | P4-PA-02 | "Tại sao CFO Việt Nam đang học CMA năm 2026?" | L1 — Market insight |
| Solution Aware | P4-SA-01 | Executive Roundtable / Panel Discussion cho CFO/Finance Director | L3 — Event |
| Solution Aware | P4-SA-02 | CMA vs MBA ngắn hạn vs ACCA — Phân tích cho lãnh đạo tài chính cấp cao | L1 — PDF |
| Program Aware | P4-PGA-01 | Eligibility Check — Phiên bản CFO/Director | L2 — Form 3 phút |
| Program Aware | P4-PGA-02 | FAQ: "Tôi muốn thi bằng hay chỉ học kiến thức — Khác nhau thế nào?" | L1 — PDF/email |
| Decision | P4-DEC-01 | 1:1 Executive Advisory Session — Cá nhân hóa lộ trình và qualify mục tiêu | L5 — Advisory |
| Decision | P4-DEC-02 | Corporate Group Package — Đăng ký cho cả team | L1 → L7 |
| Decision | P4-DEC-03 | Đăng ký CMA Full 2 Parts — Blended/Hybrid hoặc Recorded Online | L7 → Enroll |

---

## 9. Bảng Touchpoint × Giai đoạn × Kênh

> Bản đồ phân bổ kênh — dùng khi lập media plan hoặc phân bổ ngân sách.

| Giai đoạn | P1 — Career Launcher | P2 — Career Pivotter | P3 — Ceiling Breaker | P4 — Authority Builder |
|-----------|---------------------|---------------------|---------------------|----------------------|
| **ATTRACT / Unaware** | Facebook Ads (SV 20–24 tuổi, NEU/UEH/FTU) + Group sinh viên nghề nghiệp + YouTube career content | Facebook Ads (KT tổng hợp, FA 24–30 tuổi) + LinkedIn organic + Group nghề nghiệp | Facebook Ads (KTT, FP&A Senior 30–40 tuổi) + LinkedIn organic + Webinar invite | LinkedIn organic (executive frame) + Referral từ P3 alumni + Executive event invite |
| **CONVERT / Problem–Solution Aware** | Facebook retargeting + Email nurture + Webinar "CMA cho sinh viên" | Facebook retargeting VV50%+ pool + Email nurture series + Webinar "FP&A lộ trình" + Quiz assessment | LinkedIn retargeting + Email nurture + Webinar "Con đường lên Finance Manager" invite | LinkedIn personal outreach từ advisor + Email theo referral + Roundtable invite |
| **CLOSE / Program Aware–Decision** | HubSpot Meetings booking flow + Email cá nhân hóa + Payment Plan calculator + Script gia đình | HubSpot Meetings booking flow + Email cá nhân hóa + Demo LMS + Bảo hành info | HubSpot Meetings booking flow + Demo Recorded Online + Corporate Sponsorship template | Direct advisory outreach từ Sales + Corporate Group Package + Qualify thi vs học |
| **DELIGHT / Post-enrollment** | Alumni community + Testimonial request (fresher story) + Referral incentive | Alumni community + LinkedIn feature + Testimonial cho P2 prospect | Alumni network kết nối với P3 prospect + Referral incentive rõ ràng | Alumni network + Testimonial cho P4/P3 prospect + B2B corporate referral |

**Budget logic:**

| ICP | Phân bổ budget | Lý do |
|-----|---------------|-------|
| P2 — Career Pivotter | ~40% | Core ICP ổn định nhất. Facebook là kênh hiệu quả nhất. Pool size lớn nhất. ~40% chốt trong 2 tháng. |
| P3 — Ceiling Breaker | ~35% | Fit sản phẩm cao nhất. 1 người P3 có close value tốt. Budget cân bằng giữa Facebook và LinkedIn. |
| P4 — Authority Builder | ~15% | Pool nhỏ, không nhạy giá. Kênh tốt nhất là Referral và LinkedIn — không phải Facebook cold. |
| P1 — Career Launcher | ~10% | Pool rộng nhưng close rate thấp hơn. Cần messaging riêng về học phí sinh viên và điều kiện KN. |

---

## 10. Điểm rò rỉ — Nơi khách hàng hay rớt khỏi funnel

> 5 điểm nguy hiểm nhất theo thứ tự tác động. Fix một điểm rò rỉ thường hiệu quả hơn tăng budget TOFU.

### Điểm rò rỉ 1 — Stage 3–4: Barrier tiếng Anh không được xử lý đủ sớm (P1, P2, P3)

**Mô tả:** P1, P2, P3 thường mention tiếng Anh như barrier trong lần đầu tiếp xúc — nhưng nếu advisor không giải quyết cụ thể ngay, lead sẽ "suy nghĩ thêm" và không quay lại. Đây là điểm rò rỉ lớn nhất của CMA so với CGMA (audience CMA ít sử dụng tiếng Anh chuyên ngành hơn hàng ngày).

**Lý do rớt:** Chưa có offer đủ cụ thể và đủ thuyết phục để giải quyết "tiếng Anh barrier" ngay lần đầu. Lead không thấy đây là barrier có thể giải quyết được.

**Cách khắc phục:** P2-PGA-01 và P3-PGA-01 (FAQ tiếng Anh) phải được gửi ngay khi lead đề cập tiếng Anh — không đợi đến advisory. Framing: "Hơn 70% học viên SAPP đến với CMA khi tiếng Anh chuyên ngành chưa tự tin — đây là cách chương trình hỗ trợ." Kèm bằng chứng cụ thể: 1.000+ trang tiếng Việt, video giảng viên Việt, bảo hành.

---

### Điểm rò rỉ 2 — Stage 3: P2 chọn ACCA vì quen thuộc hơn

**Mô tả:** P2 ở Solution Aware, đang so sánh CMA với ACCA. ACCA được nhắc đến nhiều hơn trong cộng đồng kế toán Việt Nam — nếu không có nội dung positioning rõ ràng, P2 chọn ACCA vì "an toàn hơn."

**Lý do rớt:** Thiếu content định vị CMA là category riêng (quản trị nội bộ / FP&A) vs ACCA (kiểm toán / báo cáo ra ngoài). P2 không thấy sự khác biệt có ý nghĩa.

**Cách khắc phục:** P2-SA-02 (CMA vs ACCA) phải xuất hiện tại Stage 3, không phải Stage 4. Trigger email sau khi P2 attend webinar: "Bạn có thể đang so sánh CMA và ACCA — đây là cách phân tích đúng." Webinar phải có 1 section riêng về "CMA dành cho người muốn vào FP&A / quản trị nội bộ, ACCA dành cho người muốn vào kiểm toán và báo cáo tài chính."

---

### Điểm rò rỉ 3 — Stage 4 → 5: P3 trì hoãn vì rào cản thời gian chưa được giải quyết

**Mô tả:** P3 đã biết CMA, đã thấy giá trị, nhưng "quá bận" — trì hoãn vô hạn định. Đây là rào cản đặc thù xuyên suốt toàn ICP 3: từ KTT SME (BP 3A/3B) đến FP&A Senior và Finance Manager (BP 3C/3D) — tất cả đều bận nhất trong 4 ICP.

**Lý do rớt:** Demo Recorded Online LMS chưa được đưa ra đủ sớm. P3 nghe "học linh hoạt" nhưng chưa thật sự thấy, chưa tin.

**Cách khắc phục:** P3-PGA-01 (Demo Recorded Online) phải là offer ĐẦU TIÊN sau khi P3 đề cập rào cản thời gian — trước cả eligibility check. Framing: "Trước khi nói về nội dung, để em show anh/chị cách học hoạt động — học lúc 11 giờ đêm sau khi con ngủ cũng được." Live demo tốt hơn mô tả bằng lời.

---

### Điểm rò rỉ 4 — Stage 5: P4 không được qualify mục tiêu đúng cách

**Mô tả:** P4 đến advisory với câu hỏi "tôi muốn thi bằng hay chỉ học kiến thức?" — nếu advisor không qualify ngay mà bắt đầu giới thiệu chương trình, P4 cảm thấy không được lắng nghe và mất tin tưởng.

**Lý do rớt:** Tư vấn bắt đầu bằng pitch product thay vì qualify mục tiêu. P4 (CFO/Director) không muốn nghe pitch — muốn được tư vấn như peer.

**Cách khắc phục:** Câu đầu tiên của advisory session với P4 phải là: "Anh/chị đang hướng đến thi Full CMA để có designation, hay chủ yếu muốn cập nhật framework và kiến thức?" — Đây là phân kỳ quan trọng nhất. Hai hướng đi này có lộ trình học và timeline khác nhau hoàn toàn. Không kéo dài tư vấn khi P4 đã rõ mục tiêu.

---

### Điểm rò rỉ 5 — Stage 5: Timing delay của tất cả ICP — cohort deadline không được communicate đủ sớm

**Mô tả:** Tất cả 4 ICP đều có xu hướng "để sau," "suy nghĩ thêm," "đợi review cuối năm." Không có urgency có căn cứ = lead nguội dần sau 2–3 tuần không có touchpoint mới.

**Lý do rớt:** Cohort deadline chỉ được communicate tại Stage 5, thay vì được nhắc từ Stage 4. Urgency chung chung không có tác dụng với người bận.

**Cách khắc phục:** Cohort deadline phải được communicate từ Stage 4 (Program Aware), không chờ đến Stage 5. Email reminder phải có lý do cụ thể: "Cohort X khai giảng ngày [date] — còn [N] slot. Cohort sau dự kiến [timeframe] nữa." Không dùng urgency giả ("ưu đãi chỉ còn 24 giờ") — phá positioning chuyên nghiệp. Urgency thật từ số slot giới hạn và ngày khai giảng cố định là đủ.

---

## Ghi chú vận hành

| Mục | Nội dung |
|-----|---------|
| **Thời gian thực tế toàn hành trình** | P1 ~4–8 tuần, P2 ~6–10 tuần (~40% chốt trong 2 tháng), P3 ~4–8 tuần, P4 ~2–4 tuần (khi trigger đúng). Cần cập nhật data thực sau Cohort 1. |
| **Barrier tiếng Anh** | Đặc thù CMA — khác CGMA. Cần offer riêng và quy trình xử lý ngay từ lần đầu tiếp xúc cho P1/P2/P3. |
| **P4 qualify trước** | Bắt buộc qualify "thi Full CMA vs học kiến thức" trong lần đầu advisory. Hai segment này có conversion rate và lộ trình hoàn toàn khác nhau. |
| **Alumni testimonial** | Tất cả offer có testimonial (P1-DEC-04, P2-DEC-04, P3-DEC-04, P4-DEC-03) phụ thuộc vào alumni Cohort 1. Không thể activate trước khi có alumni thực. Cần plan quy trình thu thập testimonial ngay từ tuần đầu Cohort 1. |
| **Corporate Sponsorship** | P3 và P4 có tỷ lệ cao được công ty tài trợ học phí — cần có material chuẩn (template xin công ty, ROI deck) sẵn sàng trước mỗi mùa tuyển sinh. |

---

## Action Items

| # | Đầu việc | Owner | Deadline |
|---|----------|-------|---------|
| 1 | Tạo offer P2-PGA-01 và P3-PGA-01 (FAQ tiếng Anh) — đây là offer khẩn cấp nhất | AI Champion + Content | Trước cohort tiếp theo |
| 2 | Build Demo Recorded Online LMS walkthrough — video 3–5 phút cho P3 | AI Champion + Tech | Trước cohort tiếp theo |
| 3 | Tạo template Corporate Sponsorship và ROI deck cho P3/P4 tự present với HR | AI Champion + Sales | Trước cohort tiếp theo |
| 4 | Cập nhật thời gian thực tế từng giai đoạn từ CRM data Cohort 1 | AI Champion + Sales Ops | Sau Cohort 1 |
| 5 | Thu thập testimonial theo từng ICP (P1, P2, P3, P4) sau Cohort 1 | AI Champion + Marketing | Sau Cohort 1 |
| 6 | Xây Alumni Referral Program có cấu trúc — quy trình kết nối P3/P4 prospect với alumni | BU CMA Lead | Jun–Jul 2026 |

---

*File: `customer-journey.md` (KB-05) | Version: v2.0 — Tháng 06/2026 (cập nhật theo ICP v3.0) | BU: CMA Hoa Kỳ*
*Tổng hợp từ: CMA_ICP_Matrix.md (log tư vấn T4–T5/2026) + icp-profile.md + product-pricing.md + product-overview.md.*
*AI Champion review và cập nhật sau mỗi cohort: thời gian thực tế từng giai đoạn, tỷ lệ chuyển đổi tại từng điểm rò rỉ, và offer nào có conversion cao nhất theo CRM data.*
