import { z, type ZodType } from "zod";
import { connectDB } from "./db";
import { BridgeRequest, Heartbeat } from "./models";
import { NeedsHuman } from "./errors";
import { enginesFromEnv, type Engine } from "./enrich";

/**
 * Cầu nối worker ⇄ phiên Claude Code chạy với `claude --chrome`.
 * Worker (Node) giữ nguyên logic Agent; mỗi "việc tay chân" (đọc SERP, đọc trang, GSC, sửa WordPress, hỏi AI)
 * được ghi thành một BridgeRequest, phiên Claude Code nhận qua scripts/bridge.mjs, làm bằng Chrome thật rồi trả kết quả.
 */
export const isBridge = () => process.env.AGENT_MODE === "chrome";

export type Kind = "ask" | "serp" | "page" | "gsc" | "wp_edit" | "wp_rollback" | "wp_publish" | "wp_update_post" | "image" | "research" | "gsc_pages" | "ga4_pages";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const strs = z.array(z.string()).default([]);
const num = z.coerce.number().default(0);

// ───────── schema kết quả từ phiên Claude Code ─────────
export const SerpResultSchema = z.object({
  engine: z.string().optional(), // công cụ đã dùng: firecrawl | exa | claude_web | chrome
  keyword: z.string().default(""),
  organic: z.array(z.object({ position: num, title: z.string().default(""), url: z.string(), snippet: z.string().default("") })).default([]),
  paa: strs,
  related: strs,
  features: strs,
});

export const PageInfoSchema = z.object({
  engine: z.string().optional(),
  url: z.string().default(""),
  title: z.string().default(""),
  h1: z.string().default(""),
  headings: z.array(z.object({ level: num, text: z.string().default("") })).default([]),
  wordCount: num,
  paragraphs: strs,
  links: z.array(z.object({ href: z.string(), anchor: z.string().default("") })).default([]),
  schemaTypes: strs,
  modified: z.string().optional(),
  error: z.string().optional(),
});

export const GscSchema = z.object({
  rows: z.array(z.object({ q: z.string(), clicks: num, impressions: num, ctr: num, position: num })).default([]),
});

export const GscPagesSchema = z.object({
  rows: z.array(z.object({ url: z.string(), clicks: num, impressions: num, ctr: num, position: num })).default([]),
});

export const Ga4PagesSchema = z.object({
  organicApplied: z.boolean().default(false), // đã lọc đúng kênh Organic Search chưa
  rows: z.array(z.object({ path: z.string(), views: num, users: num, engagementSeconds: num, keyEvents: num })).default([]),
  note: z.string().optional(),
});

export const WpEditSchema = z.object({
  applied: strs,
  failed: z.array(z.object({ anchor: z.string(), reason: z.string().default("") })).default([]),
  beforeHtml: z.string().optional(),
});
export const WpRollbackSchema = z.object({ ok: z.boolean(), note: z.string().optional() });
export const WpPublishSchema = z.object({
  url: z.string().url(),
  categoryUsed: z.string().optional(), // danh mục đã tick và đặt làm chính
  urlOk: z.boolean().optional(), // mở permalink thấy bài (không 404)
  imagesUploaded: z.coerce.number().optional(),
  note: z.string().optional(),
});
export const WpUpdatePostSchema = z.object({
  applied: strs, // afterHeading đã chèn
  failed: z.array(z.object({ afterHeading: z.string(), reason: z.string().default("") })).default([]),
  titleApplied: z.boolean().optional(),
  beforeHtml: z.string().optional(),
  note: z.string().optional(),
});
export const ResearchSchema = z.object({
  engine: z.string().optional(),
  findings: z
    .array(
      z.object({
        need: z.string().default(""), // id/câu hỏi của nhu cầu thông tin mà dữ kiện này trả lời
        claim: z.string(), // dữ kiện, viết lại ngắn gọn
        value: z.string().default(""), // con số/mốc/quy định chính (nguyên văn như nguồn)
        sourceUrl: z.string(),
        sourceTitle: z.string().default(""),
        publisher: z.string().default(""),
        date: z.string().default(""),
        sourceType: z.string().default("unknown"), // primary (tổ chức/luật/nhà cung cấp gốc) | secondary (báo/blog) | unknown
        excerpt: z.string().default(""), // trích NGUYÊN VĂN câu/đoạn chứa dữ kiện (≤300 ký tự)
      })
    )
    .default([]),
  pagesRead: z.array(z.object({ url: z.string(), title: z.string().default(""), mode: z.string().default("") })).default([]),
  notes: z.string().default(""),
});
export const ImageSchema = z.object({
  savedPath: z.string().min(3), // đường dẫn tuyệt đối của file ảnh đã tải về máy
  fileName: z.string().default(""),
});

// ───────── công cụ nghiên cứu (MCP trước, Chrome sau) ─────────
const ENGINE_TEXT: Record<Engine, string> = {
  firecrawl: "Firecrawl (MCP firecrawl hoặc skill/CLI firecrawl: tìm bằng firecrawl_search, đọc trang bằng firecrawl_scrape lấy markdown)",
  exa: "Exa (MCP exa: tìm web và lấy nội dung trang)",
  claude_web: "Tab Claude trên Chrome: mở https://claude.ai/new, gửi MỘT prompt nghiên cứu (nêu rõ cần tìm web, trả danh sách nguồn kèm trích dẫn nguyên văn và ngày), chờ Claude trả lời xong rồi đọc; chỉ dùng nội dung Claude trả về, không bịa thêm",
  chrome: "Chrome duyệt trực tiếp (Google và mở từng trang)",
};

/** Câu hướng dẫn thứ tự công cụ: ưu tiên MCP; hết token/credit thì chuyển công cụ kế; không có MCP thì tab Claude trên Chrome. */
export function engineGuide(engines: Engine[] = enginesFromEnv()): string {
  return (
    `CÔNG CỤ NGHIÊN CỨU — dùng đúng thứ tự, chuyển sang công cụ kế tiếp khi công cụ trước không có trong phiên này, chưa kết nối, hết token/credit/quota/rate limit hoặc báo lỗi xác thực: ` +
    engines.map((e, i) => `(${i + 1}) ${ENGINE_TEXT[e]}`).join("; ") +
    `. Ghi tên công cụ đã thực sự dùng vào trường "engine". Không công cụ nào dùng được → fail kèm lý do, đừng bịa dữ liệu.`
  );
}

// ───────── hướng dẫn cho phiên Claude Code ─────────
export function describeRequest(kind: Kind, p: any): { instruction: string; resultShape: string } {
  switch (kind) {
    case "ask":
      return {
        instruction:
          "Đọc file prompt (FILE_PROMPT) và thực hiện ĐÚNG yêu cầu trong đó. Bạn là bộ não của Agent: tự suy luận. Khi prompt yêu cầu tìm/mở nguồn trên web thì làm theo mục CÔNG CỤ NGHIÊN CỨU sau (không tự duyệt Google bằng Chrome nếu có công cụ ưu tiên): " + engineGuide() + " " +
          (p.skill
            ? `Việc này dùng phương pháp của skill \`${p.skill}\`: nếu bạn có skill đó (công cụ Skill) hãy nạp và áp dụng; nếu không có, dùng phần PHƯƠNG PHÁP đã nhúng trong prompt. Quy tắc cứng của prompt (định dạng JSON, mã [C#], chỉ dùng Knowledge Package) luôn thắng skill. `
            : "") +
          "Không bịa URL, số liệu, trích dẫn; nếu không xác minh được thì để trống/ghi rõ không chắc. Kết quả là MỘT đối tượng JSON hợp lệ đúng cấu trúc prompt mô tả.",
        resultShape: "JSON theo đúng cấu trúc ở cuối prompt",
      };
    case "serp":
      return {
        instruction:
          `Tìm web (tiếng Việt, thị trường Việt Nam) cụm: "${p.keyword}". Lấy 10 kết quả tự nhiên đầu tiên (bỏ quảng cáo): vị trí theo thứ tự kết quả, title, URL, mô tả. ` +
          "Câu \"Mọi người cũng hỏi\", \"Tìm kiếm liên quan\" và tính năng SERP (Featured Snippet, People Also Ask, AI Overview, Video…) CHỈ ghi khi công cụ trả về hoặc đọc được trên trang Google; công cụ không có thì để mảng rỗng, KHÔNG bịa. " +
          engineGuide() + " Riêng Chrome duyệt Google: gặp captcha/đăng nhập thì báo người dùng xử lý rồi tiếp tục.",
        resultShape: '{"engine":"firecrawl","keyword":"","organic":[{"position":1,"title":"","url":"","snippet":""}],"paa":[],"related":[],"features":[]}',
      };
    case "page":
      return {
        instruction:
          `Đọc trang ${p.url} (ưu tiên công cụ đọc trang trả markdown) và trích cấu trúc phần nội dung chính (bỏ menu/footer): title, h1, các H2/H3 theo thứ tự, ước lượng số từ, các loại schema (JSON-LD @type), ngày cập nhật nếu có, các link trong thân bài (href + anchor). ` +
          (p.light
            ? "Chế độ nhẹ: để paragraphs là mảng rỗng (không cần chép đoạn văn)."
            : "paragraphs = văn bản NGUYÊN VĂN từng đoạn trong thân bài theo thứ tự, bỏ đoạn dưới 30 ký tự (đoạn đầu tiên phải là đoạn mở đầu). Không tóm tắt, không sửa chữ.") +
          " Nếu trang lỗi/không vào được: trả {\"error\":\"lý do\"} (các trường khác để trống). " + engineGuide(),
        resultShape: '{"engine":"firecrawl","url":"","title":"","h1":"","headings":[{"level":2,"text":""}],"wordCount":0,"paragraphs":[],"links":[{"href":"","anchor":""}],"schemaTypes":[],"modified":""}',
      };
    case "gsc":
      return {
        instruction:
          `ĐỌC SEARCH CONSOLE (chỉ đọc). Mở link báo cáo đã lọc theo một trang: ${p.url || `property ${p.property || "đã chọn"}, lọc Trang chứa ${p.pageUrl}, ${p.months} tháng`}. ` +
          "Bảng mặc định đang ở tab CỤM TỪ TÌM KIẾM (truy vấn). Đặt 'Số hàng mỗi trang' lên mức lớn nhất (500) hoặc lật trang, đọc tối đa " + (p.limit || 100) + " dòng đầu (đã sắp theo lượt nhấp). " +
          "Số kiểu Việt Nam: dấu . là phân cách nghìn, dấu , là thập phân (\"3,9\" = 3.9; \"35,2%\" → ctr 0.352). CTR là số thập phân (2% → 0.02). Không có dữ liệu thì rows rỗng. Chưa đăng nhập hoặc không thấy property → báo người dùng (fail --human).",
        resultShape: '{"rows":[{"q":"","clicks":0,"impressions":0,"ctr":0.0,"position":0.0}]}',
      };
    case "gsc_pages":
      return {
        instruction:
          `ĐỌC DANH SÁCH TRANG TỪ SEARCH CONSOLE (chỉ đọc). Mở link: ${p.url}. Link đã ở tab TRANG (breakdown=page) của báo cáo Hiệu suất ${p.months} tháng; link có thể đã lọc theo đường dẫn của một chuyên mục (tham số page): GIỮ NGUYÊN bộ lọc, chỉ đọc đúng những dòng bảng hiển thị. ` +
          `Đặt 'Số hàng mỗi trang' = 500 (hoặc lật trang) và đọc tối đa ${p.limit || 500} trang, theo thứ tự bảng. Mỗi dòng: url đầy đủ, clicks, impressions, ctr, position. ` +
          "Số kiểu Việt Nam: dấu . là phân cách nghìn, dấu , là thập phân (\"7,1%\" → ctr 0.071; vị trí \"18,3\" → 18.3). Không bịa dòng; không có dữ liệu thì rows rỗng. Chưa đăng nhập → fail --human.",
        resultShape: '{"rows":[{"url":"https://…","clicks":0,"impressions":0,"ctr":0.0,"position":0.0}]}',
      };
    case "ga4_pages":
      return {
        instruction:
          `ĐỌC BÁO CÁO "TRANG VÀ MÀN HÌNH" TỪ GA4 (chỉ đọc). Mở link: ${p.url} (property ${p.propertyId}). ` +
          (p.organicOnly
            ? 'LỌC lượng truy cập tự nhiên: bấm "Thêm bộ lọc" → chiều "Nhóm kênh mặc định của phiên" (Session default channel group) = "Organic Search", áp dụng. Lọc được thì organicApplied=true; không lọc được thì vẫn đọc dữ liệu tất cả kênh, organicApplied=false và ghi lý do vào note. '
            : "Không cần lọc kênh (organicApplied=false). ") +
          `Đặt số hàng mỗi trang lớn nhất (500) hoặc lật trang, đọc tối đa ${p.limit || 300} dòng đầu. Cột: Đường dẫn trang (path), Số lượt xem (views), Số người dùng đang hoạt động (users), Thời gian tương tác trung bình trên mỗi người dùng (đổi ra GIÂY: "2 phút 28 giây" = 148), Sự kiện quan trọng (keyEvents). ` +
          "Số kiểu Việt Nam: dấu . là phân cách nghìn, dấu , là thập phân. Không bịa dòng. Chưa đăng nhập hoặc không thấy property → fail --human.",
        resultShape: '{"organicApplied":true,"rows":[{"path":"/bai-viet-acca/thi-acca/","views":0,"users":0,"engagementSeconds":0,"keyEvents":0}],"note":""}',
      };
    case "wp_edit":
      return {
        instruction:
          `SỬA WORDPRESS (đã được người dùng phê duyệt). Mở ${p.pageUrl} bằng tài khoản đã đăng nhập → Edit. Với MỖI link trong payload: tìm đúng cụm anchor NGUYÊN VĂN trong thân bài ` +
          "(không phải tiêu đề, không phải đoạn mở đầu, không nằm sẵn trong một link), bôi chọn đúng cụm đó và chèn liên kết tới href (Ctrl+K, Enter). KHÔNG sửa bất kỳ chữ nào khác. " +
          "Không tìm thấy hoặc đã nằm trong link → bỏ qua và ghi vào failed. Cuối cùng bấm Update/Cập nhật MỘT lần. " +
          "Trước khi sửa, nếu thân bài ngắn (<15.000 ký tự), mở Code editor (Ctrl+Shift+Alt+M), đọc toàn bộ markup trả vào beforeHtml để có thể khôi phục; bài dài thì bỏ qua (WordPress đã có Revisions).",
        resultShape: '{"applied":["anchor đã chèn"],"failed":[{"anchor":"","reason":""}],"beforeHtml":"(tuỳ chọn)"}',
      };
    case "wp_rollback":
      return {
        instruction:
          `KHÔI PHỤC WORDPRESS (người dùng bấm Rollback). Trang: ${p.pageUrl}. ` +
          (p.beforeHtml
            ? "Mở Code editor (Ctrl+Shift+Alt+M), thay toàn bộ nội dung bằng beforeHtml trong file request rồi Update."
            : `Không có beforeHtml: vào Revisions (Document settings → Revisions), chọn bản liền TRƯỚC lần sửa chèn link lúc ${p.editedAt}, bấm khôi phục (Restore). `) +
          "Chỉ làm đúng việc này.",
        resultShape: '{"ok":true,"note":"đã khôi phục bằng cách nào"}',
      };
    case "wp_publish": {
      const imgs = Array.isArray(p.images) ? p.images : [];
      return {
        instruction:
          "ĐĂNG BÀI WORDPRESS (người dùng đã bấm đăng). Posts → Add New: nhập title, chuyển sang Code editor, dán NGUYÊN VĂN html trong file request (không chỉnh sửa), đặt meta description nếu site có plugin SEO (Yoast/Rank Math). " +
          `DANH MỤC (bắt buộc, trước khi Publish): trong khung Categories → tab "Tất cả danh mục" chỉ tick đúng danh mục "${p.category?.wpName ?? "(thiếu — dừng và fail)"}"; không tick danh mục nào khác. ` +
          "Nếu có plugin SEO (Yoast: mục \"Danh mục chính\"/\"Make primary\"; Rank Math tương tự) hãy đặt chính danh mục đó làm danh mục CHÍNH. Permalink của site chứa danh mục, thiếu danh mục thì URL bị lỗi. " +
          (imgs.length
            ? `ẢNH: file request liệt kê ${imgs.length} ảnh (savedPath, alt, role, marker). Tải từng ảnh lên Media Library (Add Media/Upload files), điền Alt text; ảnh role "thumbnail" đặt làm Ảnh đại diện (Featured image); ảnh role "body" chèn vào đúng chỗ dòng marker (ví dụ [[ANH:1]]) rồi xoá dòng marker. Không tải được ảnh nào (ví dụ không điều khiển được hộp chọn file) thì vẫn đăng bài, xoá các marker còn lại, ghi rõ trong note và đặt imagesUploaded đúng số ảnh đã chèn. `
            : "Không có ảnh: xoá mọi marker [[ANH:n]] còn sót nếu có. ") +
          "Bấm Publish và xác nhận. Lấy permalink bài vừa đăng rồi MỞ permalink đó ở tab mới: phải thấy bài (không 404). Trả urlOk=true/false theo kết quả mở thật, categoryUsed = tên danh mục chính đã đặt. " +
          "Nếu không đăng được: fail kèm lý do, KHÔNG đăng nháp thay thế khi chưa hỏi. Tuyệt đối không đăng lần thứ hai nếu bài đã lên.",
        resultShape: '{"url":"https://…","categoryUsed":"Bài viết CMA","urlOk":true,"imagesUploaded":0,"note":""}',
      };
    }
    case "wp_update_post":
      return {
        instruction:
          `CẬP NHẬT BÀI ĐÃ ĐĂNG (Audit Post — người dùng đã duyệt kế hoạch). Mở ${p.pageUrl} bằng tài khoản đã đăng nhập → Edit. ` +
          "Trước khi sửa: nếu thân bài ngắn (<15.000 ký tự) mở Code editor (Ctrl+Shift+Alt+M) đọc toàn bộ markup trả vào beforeHtml (bài dài thì bỏ qua, WordPress có Revisions). " +
          "Với MỖI mục trong insertions (trong file request): tìm heading có chữ đúng với afterHeading; chèn html NGUYÊN VĂN vào CUỐI phần của heading đó, tức ngay TRƯỚC heading kế tiếp cùng cấp hoặc cao cấp hơn (heading cuối thì chèn cuối bài). " +
          "Trong block editor hãy dán vào một khối Custom HTML hoặc đúng vị trí trong Code editor. KHÔNG sửa, xoá hay sắp xếp lại bất kỳ chữ nào khác của bài; KHÔNG chèn link nào ngoài nội dung được cho. " +
          (p.title
            ? `TIÊU ĐỀ: đặt SEO title (meta title) của bài thành đúng "${p.title}" bằng plugin SEO (Yoast: ô SEO title; Rank Math: Title). Không đổi tiêu đề H1/slug/permalink. Site không có plugin SEO thì bỏ qua và ghi vào note, titleApplied=false. `
            : "Không đổi title. ") +
          "Không tìm thấy heading → bỏ qua mục đó, ghi vào failed. Cuối cùng bấm Update/Cập nhật MỘT lần, rồi mở lại permalink kiểm tra bài hiển thị bình thường (không 404). Nếu html còn chứa [CHÈN DỮ LIỆU THỰC TẾ — DỪNG và fail, đừng đăng.",
        resultShape: '{"applied":["afterHeading đã chèn"],"failed":[{"afterHeading":"","reason":""}],"titleApplied":true,"beforeHtml":"(tuỳ chọn)","note":""}',
      };
    case "research": {
      const needs: any[] = Array.isArray(p.needs) ? p.needs : [];
      return {
        instruction:
          `NGHIÊN CỨU BẰNG CHỨNG cho bài về "${p.keyword}". Trong file request có danh sách needs (id + câu hỏi cần dữ kiện + loại). Với MỖI need: tìm 1–3 nguồn đáng tin (ưu tiên nguồn gốc: tổ chức cấp chứng chỉ, cơ quan/văn bản pháp luật, khảo sát của nhà cung cấp; rồi mới tới báo/blog), MỞ và ĐỌC nội dung trang (đừng chỉ dựa vào đoạn trích của kết quả tìm kiếm), rồi ghi dữ kiện. ` +
          "Quy tắc: (1) value và excerpt phải NGUYÊN VĂN như trong trang (excerpt ≤ 300 ký tự, là câu/đoạn chứa dữ kiện); KHÔNG làm tròn, đổi đơn vị hay suy diễn con số; (2) ghi ngày của nguồn (năm hoặc YYYY-MM-DD) và loại nguồn primary/secondary; (3) hai nguồn mâu thuẫn thì ghi cả hai; (4) dữ kiện về Việt Nam ưu tiên nguồn Việt Nam, số liệu lương/chi phí phải kèm năm và quy mô mẫu nếu có; (5) không tìm được dữ kiện đáng tin cho một need thì bỏ qua need đó (đừng bịa, đừng lấy nguồn yếu thay thế mà không nói). " +
          "Liệt kê mọi trang đã đọc ở pagesRead (mode = đọc toàn văn | chỉ đọc đoạn trích). " + engineGuide() + ` Số lượng need: ${needs.length}.`,
        resultShape: '{"engine":"firecrawl","findings":[{"need":"id","claim":"","value":"","sourceUrl":"https://…","sourceTitle":"","publisher":"","date":"","sourceType":"primary|secondary","excerpt":"nguyên văn"}],"pagesRead":[{"url":"","title":"","mode":"đọc toàn văn"}],"notes":""}',
      };
    }
    case "image":
      return {
        instruction:
          `TẠO ẢNH BẰNG CHATGPT. Mở ${p.chatgptUrl || "https://chatgpt.com/"} trong Chrome (tài khoản đã đăng nhập; chưa đăng nhập thì báo người dùng đăng nhập). Bắt đầu cuộc trò chuyện MỚI, gửi đúng prompt tạo ảnh trong file request (trường prompt), chờ ảnh tạo xong, rồi tải ảnh về máy. ` +
          `Sau đó dùng Bash để tìm file ảnh mới nhất trong thư mục tải về (${p.downloadDir || "thư mục Downloads"}), đổi tên thành "${p.fileName}" và trả savedPath là đường dẫn TUYỆT ĐỐI của file đó. ` +
          (p.hasText ? "Ảnh này có nhãn chữ: SAU KHI tạo xong, đọc kỹ chữ trong ảnh. Sai dấu/chính tả tiếng Việt, chữ thừa hoặc ký tự lạ thì yêu cầu ChatGPT sửa hoặc tạo lại (tối đa 2 lần) và chỉ tải bản đọc đúng. Sau 2 lần vẫn sai thì fail kèm mô tả lỗi chữ, không tải ảnh sai. " : "") +
          "Chỉ tạo đúng một ảnh theo prompt; không đổi cài đặt tài khoản, không bấm nâng cấp/mua gói. Bị chặn (đăng nhập, hết lượt, từ chối nội dung) thì fail kèm lý do; cần đăng nhập thì fail --human.",
        resultShape: '{"savedPath":"C:\Users\…\Downloads\ten-file.png","fileName":"ten-file.png"}',
      };
  }
}

// ───────── bảo vệ endpoint cầu nối ─────────
export function authorize(req: Request): boolean {
  const token = process.env.BRIDGE_TOKEN;
  if (token) return req.headers.get("x-bridge-token") === token;
  const host = new URL(req.url).hostname;
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]";
}

export async function touchExecutor() {
  await Heartbeat.updateOne({ key: "executor" }, { key: "executor", at: new Date() }, { upsert: true });
}

export async function executorOnline(): Promise<boolean> {
  const h: any = await Heartbeat.findOne({ key: "executor" }).lean();
  return !!h && Date.now() - new Date(h.at).getTime() < 90_000;
}

/** Gọi phiên Claude Code làm một việc và chờ kết quả đúng schema (thử lại 1 lần nếu sai). */
export async function bridgeCall<T>(
  kind: Kind,
  payload: Record<string, unknown>,
  schema: ZodType<T, any, any>,
  log: (m: string) => void,
  timeoutMs = 25 * 60_000,
  maxAttempts = 2 // việc ghi ra ngoài (đăng bài) truyền 1 để không đăng trùng khi kết quả sai cấu trúc
): Promise<T> {
  await connectDB();
  let lastErr = "";
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const doc: any = await BridgeRequest.create({ kind, payload, previousError: lastErr || undefined });
    log(`⇢ Gửi phiên Claude Code (Chrome): ${kind}${attempt ? " (thử lại)" : ""}`);
    const started = Date.now();
    let warned = false;
    for (;;) {
      const cur: any = await BridgeRequest.findById(doc._id).lean();
      if (cur.status === "done") {
        const r = schema.safeParse(cur.result);
        if (r.success) return r.data;
        lastErr = r.error.issues.slice(0, 3).map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
        log(`⚠ Kết quả ${kind} chưa đúng cấu trúc: ${lastErr}`);
        break;
      }
      if (cur.status === "failed") {
        if (cur.human) throw new NeedsHuman(cur.error || "Cần người xử lý");
        throw new Error(`${kind}: ${cur.error || "phiên Claude Code báo lỗi"}`);
      }
      if (!warned && cur.status === "pending" && Date.now() - started > 60_000 && !(await executorOnline())) {
        warned = true;
        log("⏸ Chưa có phiên Claude Code nhận việc. Mở terminal: claude --chrome, rồi chạy /seo-worker");
      }
      if (Date.now() - started > timeoutMs) {
        await BridgeRequest.updateOne({ _id: doc._id, status: { $in: ["pending", "claimed"] } }, { status: "failed", error: "timeout" });
        throw new Error(`${kind}: quá thời gian chờ phiên Claude Code`);
      }
      await sleep(1500);
    }
  }
  throw new Error(`${kind}: kết quả không đúng cấu trúc sau ${maxAttempts} lần (${lastErr})`);
}

/** Worker khởi động lại: huỷ các yêu cầu còn treo của lần chạy trước. */
export async function cancelStaleRequests() {
  await connectDB();
  await BridgeRequest.updateMany({ status: { $in: ["pending", "claimed"] } }, { status: "failed", error: "worker khởi động lại" });
}
