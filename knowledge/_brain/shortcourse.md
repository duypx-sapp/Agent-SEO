# Brain map: Tài chính cho Lãnh đạo (shortcourse)

Dựng từ 18 file trong `knowledge/tài chính cho lãnh đạo/` và `_shared/quy-chuan-hinh-anh.md`. Mọi fact có trích dẫn nguyên văn, kiểm bằng `npx tsx scripts/brain.ts verify shortcourse`.

## Sản phẩm là gì
Chuỗi chuyên đề tài chính thực chiến của SAPP, mỗi chuyên đề 1 ngày thứ Bảy (6 tiếng, 9h00-12h00 và 13h30-16h30), hybrid hoặc 100% online, tại Hà Nội và TP.HCM. Dành cho chủ doanh nghiệp, lãnh đạo và quản lý không xuất thân kế toán: đọc được con số, biết tiền đang ở đâu, ra quyết định bằng số. Giảng viên là CEO/CFO đang điều hành (không có tên trong tài liệu). Chỉ cấp chứng nhận hoàn thành, không phải chứng chỉ quốc tế.

## Đối tượng
- ICP 1 (khoảng 55%): chủ DN nhỏ và vừa, founder phi tài chính.
- ICP 2 (khoảng 30%): kế toán trưởng, trưởng phòng TC-KT muốn lên tầng quản trị.
- ICP 3 (khoảng 15%): quản lý cấp trung (kinh doanh, marketing, vận hành, nhân sự).
- Không phù hợp: kế toán viên học nghiệp vụ, người thi chứng chỉ quốc tế, sinh viên mới ra trường, hộ kinh doanh/DN dưới 20 người, CEO đang scale cần peer network (CEO VVIP).
- Archetype v3.1 chia ICP 1 theo ngưỡng N0-N4 (N2 "Người Mù Số" là lõi; N1 chỉ bán 1 chuyên đề SC7). Đây là khung nội bộ, không đưa ra blog.

## 8 chuyên đề (entities, từ input SEO)
SC1 Báo cáo tài chính · SC2 Chi phí · SC3 Dữ liệu và công nghệ · SC4 Ngân sách · SC7 Vốn lưu động · SC8 Thuế và tuân thủ · SC9 Tái cấu trúc vốn · SC6 Gia sản (tặng kèm gói 7 chuyên đề, không bán độc lập). Mỗi chuyên đề có 12-15 từ khoá/ngôn ngữ tìm kiếm của người học, đã chuyển thành intent.

## 10 dữ kiện quan trọng nhất
1. 7 chuyên đề độc lập, học theo vấn đề đang gặp (F2).
2. 1 ngày 6 tiếng, 100% thứ Bảy (F3, F4).
3. Hybrid hoặc online; Hà Nội, TP.HCM (F5, F6).
4. Giải Một Bài Toán: 1 chuyên đề, 4.500.000 đ (gốc 5.500.000), hợp đồng 1 tháng (F10).
5. Kiểm Soát Tài Chính Cốt Lõi: 3 chuyên đề, 13.200.000 đ, 12 tháng (F11).
6. Vận Hành & Tăng Trưởng Vững: 5 chuyên đề, 16.100.000 đ, 18 tháng, bảo lưu 1 (F12).
7. Làm Chủ Tài Chính Toàn Diện: 7 chuyên đề, 20.200.000 đ (gốc 38.500.000), 24 tháng, bảo lưu 3, tặng SC6 và Bộ Công cụ (F13).
8. Ưu đãi nhóm 2 người +3%, học viên cũ +3%, doanh nghiệp từ 3 người giá riêng (F15).
9. Tài liệu 100+ giờ nghiên cứu, tham chiếu ACCA/CMA/CFA, cập nhật 3 tháng/lần (F27).
10. Lịch công bố trước 6-12 tháng, mỗi chuyên đề 1 lần/khu vực/năm (F8).

## Định vị
Khác khoá tài chính thông thường (thiết kế cho kế toán): đây là cho người ra quyết định kinh doanh. So với MBA: ngắn, rẻ, áp dụng ngay; so với thuê CFO: tự chủ; so với CMA/CFA/ACCA: không thi chứng chỉ. Tagline chính thức: "Nâng tầm Quản trị Tài chính: Từ Phân tích Chuyên sâu đến Hành động Chiến lược Đột phá". Hook TOFU điển hình: "Doanh số tốt mà tiền vẫn hết?"

## Tone và hình ảnh
Ngang hàng, thực chiến, không hype, không tấn công đối thủ. Hình ảnh (moodboard carousel): navy tối, accent amber #F8CA38, chữ trên amber là #3D2A04, SVN-Bebas Neue + SVN-Gilroy; tránh ảnh người cười camera và hình tiền mặt.

## Điều không được nói
Số liệu học viên/testimonial chưa verify, tên giảng viên tự điền, mã nội bộ A/B/C/D và 3A/5A, N0-N4, urgency giả, bán SC6 như chuyên đề riêng, cam kết kết quả chắc chắn.

## Khoảng trống và mâu thuẫn lớn (xem `gaps` trong JSON)
- Tên sản phẩm và tên chuyên đề không thống nhất giữa file 01/13, input SEO và moodboard (moodboard có 7 chuyên đề tên khác hẳn).
- Lịch khai giảng 2026 đã cũ; chưa có lịch 2027. Chính sách học thử mâu thuẫn (7 ngày vs 4 video).
- Không có tên giảng viên, proof/testimonial thật, chính sách hoàn phí, sĩ số, disclaimer pháp lý.
- Knowledge chỉ có từ khoá, chưa có định nghĩa cho ROE, ROA, DuPont, CVP, WACC, BSC, RACI.
- File 02 (ICP) là bản cũ hơn archetype v3.1; hai file commitment-ladder gần như trùng nhau.
