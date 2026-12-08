# Brain map — cách dựng một sản phẩm

Brain map là bản đồ tri thức có cấu trúc của MỘT sản phẩm, dựng từ các file `knowledge/<thư mục>/*.md`. Agent SEO (Research, Competitor, Content Gap, Fact Check, Writer, SEO QA, Audit Post, tạo ảnh) đọc "thẻ" gọn rút từ file này thay vì đọc cắt ngắn từng tài liệu.

Mỗi sản phẩm có 2 file trong `knowledge/_brain/`:
- `<product>.json` — dữ liệu cho máy (lược đồ ở `src/lib/brain.ts`, `BrainSchema`).
- `<product>.md` — bản tóm tắt cho người đọc (tối đa ~1,5 trang): sản phẩm là gì, đối tượng, 10 dữ kiện quan trọng nhất, định vị, điều không được nói, khoảng trống.

## Luật bất biến
1. **Không bịa.** Mọi `fact`, `comparison`, `proofPoint`, `compliance.rules` phải có `quote` chép **nguyên văn** từ file nguồn (một đoạn liền, 12 ký tự trở lên) và `source` là đường dẫn tương đối trong `knowledge/` (ví dụ `cma/1-product-overview-cma-v2.md`). Máy sẽ tìm lại `quote` trong file; không khớp là lỗi.
2. `quote` chép từ phần chữ thường của file (bỏ qua ký hiệu markdown `** | #` không cần thiết là được, máy tự bỏ), không dịch, không rút gọn giữa chừng, không ghép hai đoạn.
3. Số liệu (học phí, thời lượng, tỷ lệ, mốc ngày, quy định) chỉ đưa vào `facts` khi có trong tài liệu. Tài liệu mâu thuẫn nhau hoặc dấu hiệu cũ → đặt `status: "needs_confirm"` và ghi vào `gaps`.
4. Thứ không có trong tài liệu thì để trống và ghi vào `gaps` ("Chưa có: …"). Đừng suy diễn từ kiến thức bên ngoài.
5. Viết tiếng Việt; thuật ngữ ACCA/CFA/CMA/CGMA/IFRS giữ nguyên tiếng Anh.

## Các trường (xem kiểu chính xác trong `src/lib/brain.ts`)
- `product`, `label`, `version` (ngày/phiên bản tài liệu nếu có), `builtFrom` (mọi file đã đọc, đường dẫn tương đối).
- `identity`: `oneLiner`, `whatItIs`, `awardingBody`, `audience[]`, `notFor[]` (ai không nên học, nếu tài liệu nói).
- `facts[]`: `{id:"F1", topic: pricing|duration|exam|requirements|outcomes|curriculum|faculty|policy|positioning|other, statement, quote, source, status}`. Mục tiêu 20–40 fact, ưu tiên thứ người đọc blog cần: học phí, thời lượng, cấu trúc/điều kiện thi, kết quả đầu ra, lộ trình, vị trí công việc, giảng viên, chính sách.
- `entities[]`: tên, loại, định nghĩa ngắn (tổ chức cấp, phần thi, thuật ngữ, vị trí nghề…).
- `attributes`: phân loại thuộc tính theo Semantic SEO: `root` (ai cũng biết, nền tảng), `unique` (khác biệt của SAPP/sản phẩm), `rare` (ngách, chuyên sâu).
- `audience[]`: chân dung → `pains`, `goals`, `objections`.
- `intents[]`: các câu hỏi/ý định người dùng tìm kiếm mà sản phẩm này trả lời được: `{intent, type: Boolean|Definition|Grouping|Comparison|How-to, funnel: TOFU|MOFU|BOFU, answerWith:[id fact hoặc file nguồn], notes}`. Mục tiêu 15–30, phải gồm: là gì, học gì, học phí, thời gian/độ khó, lương/việc làm/thăng tiến (nếu tài liệu có), so sánh với sản phẩm khác, ai chưa nên học, điều kiện, lộ trình.
- `comparisons[]`: so sánh với sản phẩm/chứng chỉ khác mà tài liệu có: `{vs, axes:[{axis, thisProduct, other}], stance, quote, source}`.
- `messaging`: `positioning`, `tagline`, `pillars[{name,summary}]`, `proofPoints[{point, quote, source}]`.
- `voice`: `do[]`, `dont[]`, `notes` (từ tài liệu tone & voice).
- `compliance`: `mustSay[]`, `mustNotSay[]` (điều cấm/hạn chế, ví dụ cam kết kết quả), `disclaimers[]`, `rules[{rule, quote, source}]`.
- `visual`: `palette[{name,hex,role}]`, `style`, `imagery[]`, `avoid[]`, `typography`, `source` — CHỈ từ tài liệu nhận diện/design system/moodboard; không có thì để trống và ghi `gaps`.
- `related[]`: `{product, relation}` với sản phẩm khác của SAPP (vd lộ trình tiếp theo, hay bị so sánh) — chỉ khi tài liệu nhắc.
- `docIndex[]`: mỗi file nguồn: `{file, docType, covers[], useFor[]}` (useFor là danh sách Agent nên đọc: research, competitor, content_gap, fact_check, writer, seo_qa, image).
- `gaps[]`: những gì Knowledge chưa có hoặc mâu thuẫn, để người bổ sung.

## Kiểm tra
```
npx tsx scripts/brain.ts verify <product>
```
phải in `✔` và mọi trích dẫn khớp trước khi báo xong. Cảnh báo (cảnh báo: …) nên xử lý nếu có thể.
