import { bridgeCall, isBridge, ImageSchema } from "@/lib/bridge";
import { NeedsHuman } from "@/lib/errors";
import { Artifact } from "@/lib/models";
import { imageBrandContext } from "@/lib/knowledge";
import { categoryOf } from "@/lib/categories";
import { loadBrain } from "@/lib/brain";
import { z } from "zod";
import { askClaudeJson } from "./claudeWeb";
import { latestArtifact, saveArtifact, str, strs, type Ctx } from "../agents/common";

/**
 * Tạo ảnh cho bài bằng ChatGPT qua phiên Claude in Chrome (việc `image`), rồi đăng cùng bài.
 * Số ảnh = số dòng [Ảnh: …] thật trong bài (+1 ảnh đại diện). Phong cách ảnh rút từ Knowledge của sản phẩm theo danh mục
 * của chủ đề (CMA → knowledge/cma …); IMAGE_STYLE chỉ là phương án dự phòng khi sản phẩm chưa có knowledge.
 * Cấu hình .env: IMAGE_GEN=chatgpt, CHATGPT_URL, IMAGE_DOWNLOAD_DIR, IMAGE_STYLE (dự phòng), IMAGE_REQUIRED.
 */
export type GenImage = { idx: number; marker: string; role: "thumbnail" | "body"; alt: string; prompt: string; savedPath: string };

const PLACEHOLDER = /\[Ảnh:\s*([^\]]+)\]/gi;
const enabled = () => (process.env.IMAGE_GEN || "off").trim().toLowerCase() === "chatgpt";
const required = () => (process.env.IMAGE_REQUIRED || "true").trim().toLowerCase() !== "false";
const slug = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50) || "bai-viet";

export const placeholdersOf = (html: string): string[] => [...html.matchAll(PLACEHOLDER)].map((m) => m[1].trim());

const FALLBACK_STYLE = "phẳng, hiện đại, chuyên nghiệp, tông xanh dương, phù hợp chủ đề tài chính – kế toán";

type Style = { style: string; palette: string[]; avoid: string[]; source: "brain" | "knowledge" | "env" };

/** Mô tả ảnh có yêu cầu chữ (nhãn, tiêu đề, sơ đồ, checklist…) → ảnh được chèn chữ bình thường và phiên Chrome kiểm tra lại chữ sau khi tạo. */
export const wantsText = (desc: string) => /chữ|nhãn|tiêu đề|chú thích|caption|slogan|sơ đồ|biểu đồ|infographic|checklist|bảng|lộ trình|quy trình|so sánh|danh sách|timeline/i.test(desc);

function buildPrompt(keyword: string, desc: string, role: "thumbnail" | "body", st: Style) {
  const text = wantsText(desc);
  return (
    `Tạo MỘT ảnh minh hoạ cho bài blog tiếng Việt về "${keyword}" (đào tạo tài chính – kế toán). ` +
    `Nội dung ảnh: ${desc}. ${role === "thumbnail" ? "Tỉ lệ 3:2 (1200×800), dùng làm ảnh đại diện bài viết" : "Tỉ lệ ngang khoảng 1,9:1 (1200×628), ảnh trong bài"} (theo quy chuẩn hình ảnh website SAPP). ` +
    `Phong cách (theo nhận diện thương hiệu của sản phẩm): ${st.style}.` +
    (st.palette.length ? ` Bảng màu: ${st.palette.join(", ")}.` : "") +
    (st.avoid.length ? ` Tránh: ${st.avoid.join("; ")}.` : "") +
    " Giữ phong cách đồng nhất với các ảnh khác của cùng bài." +
    (text
      ? " Mô tả có yêu cầu chữ: CHÈN CHỮ TIẾNG VIỆT CÓ DẤU đúng như mô tả (nhãn, tiêu đề, số liệu…), đúng chính tả, chữ rõ nét dễ đọc, không thêm chữ thừa hay ký tự lạ. Không chèn logo hay watermark."
      : " Làm đúng theo mô tả; mô tả không nhắc tới chữ thì không thêm chữ. Không chèn logo hay watermark.") +
    " Không dùng hình người thật nổi tiếng."
  );
}

const StyleSchema = z.object({ style: str, palette: strs, avoid: strs });

/** Phong cách ảnh của cả bài: rút từ Knowledge của sản phẩm tương ứng danh mục (1 lần/chủ đề, lưu lại để các ảnh đồng nhất). */
async function resolveStyle(ctx: Ctx, log: (m: string) => void): Promise<Style> {
  const { topic } = ctx;
  const cat = categoryOf(topic.category);
  const cached = (await latestArtifact(topic._id, "image_style"))?.payload;
  if (cached && cached.category === topic.category && cached.style) return cached as Style;
  // 1) Brain map có nhận diện hình ảnh (design system/moodboard) → dùng trực tiếp, không cần AI suy diễn
  const v = cat ? loadBrain(cat.product)?.visual : null;
  if (v && (v.palette.length || v.style)) {
    log(`Phong cách ảnh từ brain map ${cat!.label} (nhận diện thương hiệu)`);
    const st: Style = {
      style: [v.style, v.imagery.length ? `Hình ảnh: ${v.imagery.join("; ")}` : ""].filter(Boolean).join(". "),
      palette: v.palette.map((p) => `${p.name} ${p.hex}${p.role ? ` (${p.role})` : ""}`.trim()),
      avoid: v.avoid,
      source: "brain",
    };
    await saveArtifact(ctx, "publish", "image_style", { ...st, category: topic.category });
    return st;
  }
  // 2) Chưa có nhận diện trong brain map → rút từ tài liệu Knowledge của sản phẩm (tone, ICP…)
  const knowledge = cat ? await imageBrandContext(cat.product) : "";
  let st: Style;
  if (!knowledge) {
    log(`Chưa có Knowledge cho ${cat?.label ?? "danh mục này"} — dùng IMAGE_STYLE dự phòng`);
    st = { style: process.env.IMAGE_STYLE?.trim() || FALLBACK_STYLE, palette: [], avoid: [], source: "env" };
  } else {
    log(`Rút phong cách ảnh từ Knowledge ${cat!.label}`);
    const r = await askClaudeJson(
      `Bạn là Art Director của SAPP. Từ TÀI LIỆU NỘI BỘ của sản phẩm ${cat!.label} bên dưới, rút ra PHONG CÁCH HÌNH ẢNH cho ảnh minh hoạ bài blog (ảnh tạo bằng AI, không chứa chữ).
Cần: bảng màu (mã hex nếu tài liệu có), tâm trạng/cảm xúc, kiểu hình (minh hoạ phẳng/ảnh chụp/3D…), bố cục, đối tượng xuất hiện trong ảnh (theo ICP), và điều cần tránh (theo nguyên tắc/tuân thủ thương hiệu).
Chỉ dựa vào tài liệu; phần tài liệu không nói về hình ảnh thì suy từ tone và đối tượng, KHÔNG bịa mã màu hay quy tắc không có trong tài liệu. Bỏ qua quy tắc về font/chữ (ảnh không chứa chữ).
TÀI LIỆU:
${knowledge}
JSON: {"style":"2–4 câu tiếng Việt, dùng trực tiếp trong prompt tạo ảnh","palette":["#hex hoặc tên màu"],"avoid":["…"]}`,
      StyleSchema,
      log
    );
    st = { ...r, source: "knowledge" };
  }
  await saveArtifact(ctx, "publish", "image_style", { ...st, category: topic.category });
  return st;
}

export async function generateImages(ctx: Ctx, draft: { title: string; html: string }, log: (m: string) => void): Promise<GenImage[]> {
  if (!enabled()) return [];
  if (!isBridge()) {
    log("⚠ IMAGE_GEN=chatgpt chỉ chạy ở chế độ Chrome (npm run worker:chrome) — bỏ qua tạo ảnh");
    return [];
  }
  const { topic } = ctx;
  const st = await resolveStyle(ctx, log);
  const wanted: { idx: number; role: "thumbnail" | "body"; desc: string }[] = [
    { idx: -1, role: "thumbnail", desc: `ảnh đại diện cho bài "${draft.title}"` },
    ...placeholdersOf(draft.html).map((desc, idx) => ({ idx, role: "body" as const, desc })),
  ];
  const cached: any[] = (await latestArtifact(topic._id, "images"))?.payload?.items ?? [];
  const out: GenImage[] = [];
  for (const w of wanted) {
    const prompt = buildPrompt(topic.keyword, w.desc, w.role, st);
    const hit = cached.find((c) => c.prompt === prompt && c.role === w.role);
    if (hit) { out.push(hit); log(`Dùng lại ảnh đã tạo: ${hit.savedPath}`); continue; }
    const fileName = `${slug(topic.keyword)}-${w.role === "thumbnail" ? "thumbnail" : `anh-${w.idx + 1}`}-${String(topic._id).slice(-4)}.png`;
    log(`Tạo ảnh bằng ChatGPT (${w.role === "thumbnail" ? "ảnh đại diện" : `ảnh ${w.idx + 1}`}): ${w.desc.slice(0, 80)}`);
    try {
      const r = await bridgeCall(
        "image",
        { prompt, role: w.role, alt: w.desc, fileName, hasText: wantsText(w.desc), chatgptUrl: process.env.CHATGPT_URL || "https://chatgpt.com/", downloadDir: process.env.IMAGE_DOWNLOAD_DIR || "" },
        ImageSchema,
        log
      );
      out.push({ idx: w.idx, marker: w.idx >= 0 ? `[[ANH:${w.idx + 1}]]` : "", role: w.role, alt: w.desc, prompt, savedPath: r.savedPath });
      // lưu dần để đăng lại không phải tạo lại các ảnh đã xong
      await Artifact.deleteMany({ topicId: topic._id, type: "images" });
      await saveArtifact(ctx, "publish", "images", { items: out });
    } catch (e: any) {
      if (required() || e instanceof NeedsHuman) throw e;
      log(`⚠ Bỏ qua ảnh (IMAGE_REQUIRED=false): ${e.message}`);
    }
  }
  return out;
}

/** Thay mỗi [Ảnh: …] bằng marker [[ANH:n]] nếu ảnh đó đã tạo, ngược lại gỡ bỏ. */
export function applyImages(html: string, images: GenImage[]): string {
  let i = 0;
  const body = new Map(images.filter((g) => g.idx >= 0).map((g) => [g.idx, g.marker]));
  return html.replace(PLACEHOLDER, () => body.get(i++) ?? "").replace(/<p>\s*<\/p>/g, "");
}
