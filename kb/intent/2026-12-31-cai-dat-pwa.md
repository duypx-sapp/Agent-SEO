---
description: "Cài SEO Operating System lên iPhone và Android làm app điều khiển (PWA); PC luôn bật chạy worker"
type: story
spec: kb/specs/2026-12-31-cai-dat-pwa.md
---

# Cài đặt trên điện thoại để điều khiển đội Agent

*Ghi lại bằng lời người đặt — 2026-12-31.*

Type: story

**Là** người vận hành đội SEO, **tôi muốn** cài app lên iPhone và Android, **để** xem và điều khiển công việc của các Agent khi không ngồi ở máy tính.

**Bối cảnh.** Hiện chỉ dùng được bằng trình duyệt như một trang web. Điện thoại chỉ cần điều khiển; một máy tính luôn bật vẫn làm phần việc của Agent. Web chạy trên địa chỉ Vercel.

**Tiêu chí chấp nhận (AC)**
1. Khi mở địa chỉ Vercel trên iPhone hoặc Android và chọn thêm vào màn hình chính, thì có biểu tượng app riêng và mở ra toàn màn hình.
2. Khi đăng nhập trong app đã cài, thì vào được bằng tài khoản Google như trên máy tính, với đúng quyền của mình.
3. Khi mở các trang xem, duyệt và theo dõi trên màn hình điện thoại, thì đọc và bấm được, không phải phóng to hay kéo ngang cả trang.
4. Khi bấm duyệt hoặc ra lệnh từ điện thoại, thì máy tính đang chạy worker làm việc đó.

**Không làm**
- Không đưa lên App Store hay Google Play.
- Không chạy Agent trên điện thoại.
- Không dùng được khi mất mạng, không có thông báo đẩy.

**Estimation.** 1 PR, trong ngày.

**Lời người hỏi → AC**

| Lời người hỏi | AC |
|---|---|
| "đóng gói lại thành app cài đặt trên ios và androi" | AC1, AC2 |
| "bản mobile app chỉ là phiên bản điều khiển thôi" | AC3 |
| "vẫn cần 1 máy pc luôn bật làm server chạy worker" | AC4 |
| "chạy trên địa chỉ của vercel" | AC1 |
