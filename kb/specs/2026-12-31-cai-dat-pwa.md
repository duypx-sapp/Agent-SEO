---
description: "Spec: cài web lên màn hình chính iPhone/Android để điều khiển đội Agent"
---

# Spec: cài đặt trên điện thoại để điều khiển đội Agent

Intent: [kb/intent/2026-12-31-cai-dat-pwa.md](../intent/2026-12-31-cai-dat-pwa.md)

## Mục tiêu

- Người vận hành có app trên màn hình chính của iPhone và Android, mở toàn màn hình. → AC1
- Trong app đó đăng nhập, xem, duyệt, ra lệnh được; máy tính chạy worker thực hiện. → AC2, AC3, AC4

## Ràng buộc

- Không tốn thêm chi phí, không qua App Store hay Google Play.
- Cổng đăng nhập giữ nguyên: chỉ tài nguyên nhận diện app (mô tả app, biểu tượng) được mở cho người chưa đăng nhập.
- Không lưu trang hay dữ liệu dashboard trên điện thoại để dùng khi mất mạng.
- Giao diện trên máy tính không đổi.

## Tiêu chí chấp nhận

- Khi mở địa chỉ Vercel bằng Safari (iPhone) hoặc Chrome (Android) và thêm vào màn hình chính, thì app có tên "SEO OS", biểu tượng riêng và mở không có thanh địa chỉ. → AC1
- Khi người chưa đăng nhập hoặc trình duyệt tải thông tin cài đặt và biểu tượng, thì nhận được đúng nội dung, không bị chuyển sang trang đăng nhập. → AC1
- Khi đăng nhập Google trong app đã cài, thì quay lại đúng app với đúng quyền (Admin, Editor, Chỉ xem). → AC2
- Khi mở bất kỳ trang nào trong menu trên màn hình rộng 360px, thì trang không kéo ngang; bảng rộng cuộn ngang trong khung của nó. → AC3
- Khi ở app toàn màn hình trên iPhone có tai thỏ, thì thanh trên cùng và nút không bị thanh trạng thái hay thanh vuốt che. → AC3
- Khi ra lệnh hoặc duyệt từ điện thoại, thì việc đó vào cùng cơ sở dữ liệu mà worker trên máy tính đang đọc và được worker làm. → AC4
- Khi máy tính hoặc worker đang tắt, thì việc vẫn nằm chờ và màn hình Văn phòng ảo cho thấy chưa có ai nhận. → AC4

## Rủi ro cần test phủ

- Cổng đăng nhập chặn mô tả app hoặc biểu tượng nên điện thoại không cài được.
- Việc mở thêm đường dẫn công khai vô tình mở luôn trang hay API cần đăng nhập.
- Đăng nhập Google trên iPhone ở chế độ toàn màn hình không quay lại app.
- Chuỗi dài không ngắt được (URL, từ khoá) làm vỡ bề ngang trên màn hình nhỏ.
- Phiên đăng nhập hết hạn khi đang mở app.
- Thao tác từ điện thoại cần chạy trình duyệt ngay trên Vercel (nếu có) sẽ lỗi.

## Cần làm rõ

- Biểu tượng app: đề xuất dùng chữ "S" trắng nền đen đang làm icon tab, vì đã có sẵn; đổi sang logo SAPP sau chỉ là thay ảnh.
