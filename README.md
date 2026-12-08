# SEO Operating System — đội SEO AI 8 Agent

Next.js (App Router) + MongoDB. Các Agent **tự mở tab Chrome** (Playwright) để làm việc: hỏi claude.ai, đọc Google SERP, đọc trang đối thủ, đọc Search Console, sửa/đăng bài WordPress.

Pipeline: Research → Competitor → Content Gap → Fact Check → Writer → SEO QA (có quyền reject, tối đa 3 vòng) → Publish → Measurement (7/30/90 ngày) → Learning Loop → Research.
Audit Agent chạy riêng hằng tuần: đề xuất internal link → bạn duyệt → chèn qua WordPress → nhật ký + Rollback.

## Cài đặt
1. Cài MongoDB Community và chạy `mongod` (mặc định `mongodb://localhost:27017`).
2. `npm install`
3. (nếu máy không có Google Chrome) `npx playwright install chromium`
4. Sửa `.env` (đã tạo từ `.env.example`): `WP_URL`, `GSC_PROPERTY`.
5. `npm run login` — đăng nhập claude.ai, Search Console, WordPress trong cửa sổ Chrome rồi đóng lại (profile lưu ở `.browser-profile`).
6. Hai terminal: `npm run dev` (giao diện, http://localhost:3000) và `npm run worker` (chạy Agent, điều khiển trình duyệt).
7. Vào **Cài đặt** điền Brand Knowledge / Tone / yêu cầu SEO, rồi nhập từ khoá ở Dashboard.

## Chạy bằng Claude in Chrome (không dùng Playwright)
Thay vì Playwright, các việc cần trình duyệt/AI (đọc SERP, đọc trang, Search Console, sửa/đăng WordPress, suy luận cho Agent) được giao cho **phiên Claude Code chạy với `claude --chrome`**, dùng chính Chrome và phiên đăng nhập của bạn. Worker Node vẫn giữ toàn bộ logic Agent (pipeline, QA reject, kiểm tra luật link...).

1. Cài extension **Claude in Chrome** (≥ 1.0.36), đăng nhập cùng tài khoản claude.ai với Claude Code (`/login`, gói Pro/Max/Team/Enterprise, không dùng API key). Không hỗ trợ WSL.
2. Terminal 1: `npm run dev` (giao diện). Terminal 2: `npm run worker:chrome` (worker, chế độ cầu nối).
3. Terminal 3, trong thư mục dự án: `claude --chrome`, rồi gõ `/seo-worker`. Giữ phiên này mở; nó nhận việc từ worker, làm bằng Chrome, trả kết quả. Lần đầu sẽ có hộp thoại xin quyền chạy `node scripts/bridge.mjs` và quyền theo từng site.
4. Nhập từ khoá ở Dashboard như bình thường. Màn hình **Văn phòng ảo** báo khi có việc chờ mà chưa có phiên Claude Code nhận.

Lưu ý: chạy từng việc một, cần Chrome đang mở; nên dùng một profile Chrome riêng chỉ đăng nhập Search Console và WordPress. Endpoint `/api/bridge/*` chỉ nhận từ localhost (hoặc đúng `BRIDGE_TOKEN`). Đăng bài/chèn link vẫn cần bạn duyệt ở dashboard trước. Đã kiểm tra vòng nhận/trả việc bằng giả lập; **chưa chạy thử với extension Chrome thật**.

## Danh mục blog, skill semantic và ảnh ChatGPT
- **Danh mục blog bắt buộc**: form nhập chủ đề phải chọn CMA / CFA / ACCA / IFRS / CGMA / Tài chính cho Lãnh đạo thì mới Research được (API từ chối nếu thiếu). Danh mục này được tick và đặt làm **danh mục chính** khi đăng WordPress (tên khớp "Bài viết CMA", ... trong `src/lib/categories.ts`). Đăng xong, phiên Chrome phải mở permalink kiểm tra không 404. Chủ đề cũ chưa có danh mục: chọn ở đầu trang chủ đề.
- **Skill `content-seo-semantic`**: Research tạo title + outline (Main/Supplementary), Writer viết theo Contextual Flow bám outline. Phương pháp rút gọn được nhúng sẵn trong prompt; ở chế độ Chrome, phiên Claude còn được yêu cầu nạp skill đầy đủ nếu có. Tắt bằng `SEO_SKILL=off`. Quy tắc `[C#]` (chỉ dùng dữ kiện đã kiểm chứng) luôn thắng skill, nên độ dài bài phụ thuộc lượng dữ kiện đã kiểm chứng.
- **Ảnh bằng ChatGPT** (chỉ chế độ `worker:chrome`): đặt `IMAGE_GEN=chatgpt` trong `.env` (xem `.env.example`: `CHATGPT_URL`, `IMAGE_DOWNLOAD_DIR`, `IMAGE_STYLE` (dự phòng), `IMAGE_REQUIRED`). Số ảnh bằng số dòng `[Ảnh: …]` trong bài (+1 ảnh đại diện); phong cách ảnh (màu, mood, đối tượng) được rút từ Knowledge của sản phẩm theo danh mục (bài CMA dùng knowledge CMA). Khi bấm đăng, worker tạo 1 ảnh đại diện + ảnh cho các dòng `[Ảnh: …]` trong bài qua ChatGPT (cần đăng nhập ChatGPT trong chính trình duyệt mà extension đang điều khiển), rồi phiên Chrome tải lên WordPress. Kiểm tra điều khoản của OpenAI về tự động hoá trước khi dùng thường xuyên.

## Làm giàu bài (Audit Post sau SEO QA) và nghiên cứu bằng MCP
Pipeline: Research → Competitor → Content Gap → Fact Check → Writer → **SEO QA (lượt 1)** → **Audit Post làm giàu** → **SEO QA (lượt 2)** → sẵn sàng đăng. Audit Post nhận bản nháp đã qua QA và: (1) lập **bản đồ intent** đầy đủ (vị trí công việc, lương, thăng tiến, độ khó/thời gian, so sánh với chứng chỉ khác, trường hợp chưa nên học…) rồi chấm độ phủ của bài; (2) nghiên cứu bằng chứng cho phần thiếu; (3) **kiểm chứng nguồn bằng code** (tải lại trang, đối chiếu trích dẫn nguyên văn/con số; không khớp thì loại); (4) viết lại bài đầy đủ hơn, bảng, FAQ, mỗi số liệu có link nguồn; (5) lấy URL internal link thật từ **sitemap** của website và áp luật cứng (không link trong heading/sapo, tối đa 6, không trùng, chỉ URL có trong sitemap; link ngoài chỉ tới nguồn đã nghiên cứu, luôn nofollow). Độ dài không có mức tối đa (2.200 từ chỉ là mức tối thiểu). Không làm giàu được (vd. chưa có Firecrawl/Exa) thì dùng nút "Bỏ qua làm giàu" ở trang chủ đề, hoặc `ENRICH=off`.

Nghiên cứu web (SERP, đọc trang, bằng chứng) do phiên `/seo-worker` thực hiện theo thứ tự `RESEARCH_ENGINES` (mặc định `firecrawl,exa,claude_web`): **Firecrawl (MCP)** trước; hết token/lỗi thì **Exa (MCP)**; không có MCP nào kết nối được thì mở **tab Claude trên Chrome**. Cần cấu hình MCP Firecrawl/Exa cho Claude Code của bạn (`claude mcp` hoặc plugin) và cho phép công cụ khi được hỏi.

## Audit Post Agent (Agent thứ 9)
Trang **Audit Post** (`/post-audit`) tăng trưởng từ bài đã đăng: lọc URL Top 4–15 có hiển thị cao từ dữ liệu GSC (dùng chung CSV với Audit Internal Link), phát hiện Keyword Cannibalization (cùng truy vấn ở ≥ 2 URL, đề xuất URL giữ lại), rồi với URL bạn chọn Agent đọc bài, SERP và 3 đối thủ đầu để viết báo cáo: Intent & Content Gap, E-E-A-T/AI Overview, Title mới (khi CTR thấp), nội dung cần bổ sung (viết sẵn HTML, thẻ `[CHÈN DỮ LIỆU THỰC TẾ: …]` cho chỗ cần số liệu nội bộ) và kế hoạch internal link (qua luật cứng của Audit Internal Link; duyệt ở trang Audit). Bạn sửa nội dung, điền số liệu thật, **duyệt** rồi bấm thực hiện: Agent chèn nội dung vào cuối phần heading đã chỉ định (+ SEO title ở chế độ Chrome) và ghi nhật ký để Rollback. Kế hoạch còn thẻ `[CHÈN DỮ LIỆU THỰC TẾ]` thì không duyệt được; số liệu không có trong nguồn đã đọc bị cảnh báo. Ngưỡng hiển thị: `POST_AUDIT_MIN_IMPRESSIONS` (mặc định 50).

## Đồng bộ Search Console và GA4 cho hai Agent Audit
Hai Agent Audit (Audit Internal Link, Audit Post) đọc dữ liệu từ bảng trang. Thay vì nhập CSV, bấm **Đồng bộ từ GSC + GA4 (qua Chrome)** ở trang `/audit` hoặc `/post-audit`: phiên `/seo-worker` mở Search Console và GA4 trong Chrome đã đăng nhập, đọc danh sách trang (tối đa 500), đọc truy vấn chi tiết cho các URL vị trí 4–20 có hiển thị cao (`GSC_SYNC_MAX_PAGES`, mặc định 20) và đọc GA4 "Trang và màn hình" lọc Organic Search, rồi ghép theo đường dẫn. Cần `GSC_PROPERTY` (dạng `sc-domain:tên-miền`; dán nguyên link báo cáo GSC cũng được) và `GA4_PROPERTY_ID`. GSC lỗi thì job lỗi; GA4 lỗi chỉ cảnh báo. Đây là đọc qua giao diện nên có thể gãy khi Google đổi UI; nhập CSV vẫn dùng được làm phương án dự phòng.

## Brain map sản phẩm
`knowledge/_brain/<sản phẩm>.json` là bản đồ tri thức có cấu trúc của từng sản phẩm (acca, cfa, cgma, cma, ifrs, shortcourse = Tài chính cho Lãnh đạo), dựng từ `knowledge/<sản phẩm>/*.md`: định danh, dữ kiện (học phí, thời lượng, thi, kết quả…), thực thể, intent người dùng, so sánh, định vị, giọng văn, tuân thủ (điều không được nói), nhận diện hình ảnh, khoảng trống Knowledge. **Mỗi dữ kiện kèm trích dẫn nguyên văn và `source`; `npm run brain -- verify all` tìm lại từng trích dẫn trong file nguồn** (không khớp là lỗi). Xem và duyệt ở trang **Brain map** (`/brain`). Lược đồ và luật dựng: `knowledge/_brain/SCHEMA.md`.

Agent không đọc cả brain map mà nhận "thẻ" gọn theo vai trò (`npm run brain -- card cma writer`): Research (intent, thực thể, thuộc tính), Competitor (so sánh, định vị), Fact Check (dữ kiện có nguồn), Writer/Audit Post (dữ kiện, giọng văn, tuân thủ, so sánh), SEO QA (tuân thủ, dữ kiện để đối chiếu), tạo ảnh (bảng màu, phong cách, điều cần tránh). Sản phẩm lấy từ **danh mục blog** của chủ đề. Khi cập nhật Knowledge: sửa file `.md`, chạy lại `npm run knowledge`, rồi dựng lại/kiểm brain map.

## Brand Knowledge theo khoá học
Tài liệu của SAPP nằm trong `knowledge/<khoá>/*.md` (acca, cfa, cgma, cma, ifrs, shortcourse; PDF/DOCX đã chuyển thành văn bản). Nạp vào MongoDB bằng `npm run knowledge` (hoặc nút "Nạp lại" ở trang Cài đặt; chạy lại an toàn, chỉ cập nhật file đổi). Agent nhận diện khoá học từ từ khoá ("học phí CFA" → bộ CFA) và chỉ lấy các loại tài liệu nó cần (Writer: tone, messaging, overview, outcomes…; SEO QA: tone, compliance…), giới hạn ~14.000 ký tự mỗi prompt. Từ khoá không nhắc khoá học nào thì chỉ dùng Brand Knowledge chung ở Cài đặt.

## Lưu ý quan trọng
- Tự động hoá giao diện claude.ai / Google / GSC **dễ gãy khi họ đổi UI** (selector tập trung ở `src/worker/drivers/claudeWeb.ts`, `serp.ts`, `gsc.ts`) và có thể vướng điều khoản dịch vụ hoặc captcha. Khi gặp đăng nhập/captcha, worker dừng và chờ bạn thao tác trên tab đang mở (tối đa 5 phút).
- Driver GSC là best-effort; nguồn chính cho Audit là **nhập CSV** ở trang Audit.
- Fact Check mở thật các URL nguồn để đối chiếu evidence; Writer bị khoá chỉ dùng claim `[C#]` trong knowledge package.

## Test
`npm test` — luật internal link, máy trạng thái pipeline/learning loop, parser CSV.
