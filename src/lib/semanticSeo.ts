/**
 * Phương pháp skill `content-seo-semantic` (SAPP): Title → Outline (Main/Supplementary) → bài Contextual Flow.
 * Bản rút gọn này luôn được nhúng vào prompt của Research và Writer để chạy được cả khi phiên Claude Code
 * không nạp được skill. Ở chế độ Chrome, request `ask` còn kèm tên skill để phiên Claude nạp bản đầy đủ.
 * Quy tắc cứng của hệ thống (JSON, mã [C#], chỉ dùng Knowledge Package) luôn thắng skill.
 */
export const SEO_SKILL = "content-seo-semantic";

/** Tên skill gắn vào request; "off" để tắt (SEO_SKILL=off). */
export const skillName = (): string | undefined => {
  const v = (process.env.SEO_SKILL ?? SEO_SKILL).trim();
  return !v || v.toLowerCase() === "off" ? undefined : v;
};

export const SEMANTIC_RESEARCH = `
PHƯƠNG PHÁP SEO SEMANTIC (skill ${SEO_SKILL}, Bước 1–2) — áp dụng cho trường "semantic" trong JSON:
1) Title: công thức [Predicate] + [Search Intent] + [Entity] + [Đối tượng đọc] + 1 Relations Lexical (Antonym/Hyponym/Meronymy/Synonym). Đề xuất 2–3 title, chọn 1 khuyến nghị. Title phản ánh central intent, chứa entity trung tâm.
2) Intent: ý định chính + phụ 1/2/3; loại: Boolean / Definition / Grouping / Comparison / How-to — dựa trên SERP thật ở trên.
   BẢN ĐỒ INTENT ("intents"): liệt kê MỌI điều người đọc thật sự muốn biết, không chỉ câu hỏi trong keyword. Suy ra từ PAA, heading đối thủ và hành trình quyết định. Với từ khoá hướng nghiệp ("học X ra làm gì") thường gồm: các nhóm vị trí công việc; mức lương; cơ hội thăng tiến; học có khó không và mất bao lâu (Boolean/How-to); so sánh hướng nghề nghiệp với chứng chỉ khác và chứng chỉ hành nghề trong nước (Comparison); điều kiện và chi phí; những trường hợp CHƯA nên học; nhầm lẫn thường gặp. Outline phải có chỗ trả lời cho từng intent.
3) Outline: phân thuộc tính entity thành Root / Unique / Rare.
   - MAIN CONTENT: H2/H3 dạng CÂU HỎI trả lời trực tiếp central intent (dùng Root Attributes).
   - Contextual Border: điểm chuyển sang mở rộng ý phụ.
   - SUPPLEMENTARY CONTENT: DUY NHẤT 1 H2 + tối đa 4 H3 (dùng Unique + Rare Attributes).
   Mỗi heading ghi loại câu hỏi (Boolean/Definition/Grouping/Comparison/How-to).`;

export const SEMANTIC_WRITER = `
PHƯƠNG PHÁP CONTEXTUAL FLOW (skill ${SEO_SKILL}, Bước 3) — viết theo outline trong Research Brief (nếu có):
- Cấu trúc: Tiêu đề → Sapo → H2 → nội dung → dẫn chứng. Dùng ĐÚNG tên và thứ tự H2/H3 của outline, không thêm/bớt heading.
- Sapo: đoạn 1 trả lời trực tiếp ý định chính; các đoạn sau trình bày ý phụ; kết bằng câu chuyển tiếp vào thân bài.
- Mỗi H2: câu mở đầu ≤ 40 từ trả lời trực tiếp theo loại câu hỏi (Definition: "X là [nhóm] + đặc điểm"; Boolean: Có/Không + ≥3 lý do; Grouping: "Có [số] loại…"; Comparison: "X thắng ở…, Y tốt ở…"; How-to: phương pháp + số bước), rồi câu chuyển tiếp, rồi chi tiết.
- Móc xích: Sapo → câu trả lời H2 → H3 → câu chuyển tiếp; thuật ngữ nhất quán. Bảng phải có câu giới thiệu ngữ cảnh.
- Mỗi H2 có một chỗ đặt ảnh dạng [Ảnh: mô tả ngắn, cụ thể hình cần vẽ]; KHÔNG tự tạo ảnh.
- Giọng SAPP: chuyên nghiệp, đồng hành, không lên gân; thuật ngữ ACCA/CFA/CMA/CGMA giữ tiếng Anh. 1 soft CTA cuối bài (không hard-sell: cấm "Đăng ký ngay", "Đừng bỏ lỡ"). KHÔNG tự đặt link/anchor nào (không có danh sách URL thật; bước làm giàu sau QA sẽ thêm internal link từ sitemap của website).
- Độ dài: 2.200 từ chỉ là mức TỐI THIỂU mong muốn, không có mức tối đa — viết đủ để trả lời trọn vẹn mọi intent trong bản đồ intent. Nhưng KHÔNG độn chữ và KHÔNG bịa số liệu để đủ số từ (quy tắc [C#] vẫn là trên hết); phần cần số liệu mà chưa có thì viết định tính, bước làm giàu sau QA sẽ bổ sung dữ kiện có nguồn.`;
