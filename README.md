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

## Brand Knowledge theo khoá học
Tài liệu của SAPP nằm trong `knowledge/<khoá>/*.md` (acca, cfa, cgma, cma, ifrs, shortcourse; PDF/DOCX đã chuyển thành văn bản). Nạp vào MongoDB bằng `npm run knowledge` (hoặc nút "Nạp lại" ở trang Cài đặt; chạy lại an toàn, chỉ cập nhật file đổi). Agent nhận diện khoá học từ từ khoá ("học phí CFA" → bộ CFA) và chỉ lấy các loại tài liệu nó cần (Writer: tone, messaging, overview, outcomes…; SEO QA: tone, compliance…), giới hạn ~14.000 ký tự mỗi prompt. Từ khoá không nhắc khoá học nào thì chỉ dùng Brand Knowledge chung ở Cài đặt.

## Lưu ý quan trọng
- Tự động hoá giao diện claude.ai / Google / GSC **dễ gãy khi họ đổi UI** (selector tập trung ở `src/worker/drivers/claudeWeb.ts`, `serp.ts`, `gsc.ts`) và có thể vướng điều khoản dịch vụ hoặc captcha. Khi gặp đăng nhập/captcha, worker dừng và chờ bạn thao tác trên tab đang mở (tối đa 5 phút).
- Driver GSC là best-effort; nguồn chính cho Audit là **nhập CSV** ở trang Audit.
- Fact Check mở thật các URL nguồn để đối chiếu evidence; Writer bị khoá chỉ dùng claim `[C#]` trong knowledge package.

## Test
`npm test` — luật internal link, máy trạng thái pipeline/learning loop, parser CSV.
