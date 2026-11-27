# SAPP Edu — Visual Identity: Chương trình CFA v1.0

**Mục đích:** Bộ nhận diện hình ảnh \& design token — font, màu, typography, component, spacing — để mọi ấn phẩm/visual nhất quán.
**Áp dụng khi:** Thiết kế slide/poster/social/web · build landing page · review design có đúng brand không.

|Thuộc tính|Giá trị|
|-|-|
|**Sản phẩm**|Chương trình CFA (Level 1 / 2 / 3)|
|**BU**|SCFA / Khối Tài chính – Đầu tư|
|**Version**|v1.0 — Cập nhật 06/2026 (theo SAPP\_CFA\_Design\_System\_v1.0)|
|**Owner**|SCFA / Design|
|**Phân loại**|Guardrail — đọc trong MỌI task có yếu tố hình ảnh|

\---

## 1\. ⚠️ 7 NGUYÊN TẮC BẤT BIẾN (không được phá vỡ)

1. **BEBAS là font chính áp dung cho mọi title, SVN-Gilroy là font áp dung cho subtitle** cho mọi role (Display + Body + Stat). Không Roboto/Inter trong text hiển thị. **JetBrains Mono** chỉ cho code/token.
2. **Headers LUÔN UPPERCASE** (H1→H6, section title, card heading, badge, overline, button label). Body \& description: sentence case.
3. **Green #009C67 (Deep Cyan-Green) là main color** — CTA secondary, active state, progress, icon action, badge primary. Không lẫn amber/blue cho UI element chính.
4. **Primary button = gradient** (135°, #FEE9A1 → #D4A659 → #9B5E1A). Không bao giờ solid amber cho CTA chính.
5. Hệ màu dùng đúng vai trò (xem §3). 6. Spacing theo scale (§5). 7. Tuân thủ token CSS chính thức (§6).
*(Chi tiết đầy đủ trong file Design System gốc.)*

## 2\. TYPOGRAPHY

* **Font:** `--font-display / --font-body / --font-stat` = **SVN-Gilroy** (fallback Inter); `--font-mono` = JetBrains Mono.
* **Headers UPPERCASE**; body sentence case.

## 3\. HỆ MÀU (Color Tokens)

**Brand Green (main):**

|Token|Hex||Token|Hex|
|-|-|-|-|-|
|green-50|#E0F5ED||green-500|**#009C67**|
|green-100|#A3E3CC||green-600|#007A50|
|green-200|#5DCAA5||green-700|#005538 · green-900 #003322|

**Interstellar Blue (dark/trust):** blue-50 #E8EDF7 · blue-500 #3A5FAD · blue-600 #1A3280 · blue-700 #0D2060 · **blue-900 #05174D** (nền dark chủ đạo).

**Amber Accent (premium):** amber-50 #FFFBEB · amber-200 #FEE9A1 (Naples Yellow) · amber-400 #F5C842 · amber-600 #D4A659 (Tawny Earth) · amber-900 #9B5E1A (Deep Amber) · amber-950 #2E1800 (text).

**Neutrals:** n-50 #F5F6F8 → n-900 #0A0B0E. **Surfaces:** bg-page #EEF5F2 · bg-card #FFFFFF · bg-muted #E4F0EC.

**Semantic:** success #009C67 (bg #E0F5ED) · warning #D4A659 (bg #FEF3C7) · danger #DC2626 (bg #FEF2F2) · info #3A5FAD (bg #EFF6FF).

## 4\. BUTTONS \& COMPONENTS

* **Primary:** gradient `--btn-grad` (#FEE9A1→#D4A659→#9B5E1A); hover `--btn-grad-hover` (#F5C842→#C08030→#7A4210).
* **Secondary:** green-500 → hover green-600. **Outline/Ghost:** hover bg green-50.
* Components chuẩn: Badges \& Tags, Form Fields, **Programme Card (3 variants)**, Progress/Checkbox/Radio/Switch.

## 5\. SPACING · RADIUS · SHADOW

* **Spacing:** 4 / 8 / 12 / 16 / 48 / 64 / 96 px (`--space-1…24`).
* **Radius:** xs 2 · sm 4 · md 6 · lg 12 · full 9999 px.
* **Shadow:** 5 cấp `--shadow-1…5` (đổ bóng tông navy). **Focus ring:** `--ring-focus` green; **Glow:** green/amber.

## 6\. ICONOGRAPHY

* Bộ **Tabler Icons** (ti-\*). Màu icon: **green-500 (action) · blue-900 (knowledge) · amber-600 (achievement)**. Stroke 1.5px, min 20px.
* Icon tiêu biểu: bulb, certificate, chart-line, rocket, school, target, trophy, users.

## 7\. LOGO DON'Ts \& Brand Words

* Tránh các lỗi logo (xem mục "Logo Don'ts" file gốc): không bóp méo, đổi màu, đặt trên nền tương phản kém.
* Brand vocabulary \& giọng điệu → `MSG\_03\_tone-and-voice.md`.

## 8\. Nguồn \& liên kết

* Nguồn: `SAPP\_CFA\_Design\_System\_v1.0` (HTML). Màu tone content \& CTA wording → `MSG\_03`.
* Khi build slide/poster/landing: tuân thủ §1 (7 nguyên tắc) là bắt buộc.

\---

*File: `BRD\_01\_visual-identity.md` | Version: v1.0 — Cập nhật 06/2026 | BU: SCFA*

