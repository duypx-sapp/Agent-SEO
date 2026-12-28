import { ChatPanel } from "@/components/ChatPanel";

export const dynamic = "force-dynamic";

export default function ChatPage() {
  return (
    <div className="space-y-3">
      <div>
        <h1 className="text-xl font-semibold">Chat giao việc</h1>
        <p className="text-sm text-muted-foreground">
          Gõ việc bạn muốn làm; Agent điều phối tự chọn Agent phù hợp, chạy lần lượt rồi báo kết quả. Chỉ ĐỀ XUẤT: việc ghi lên website bạn vẫn duyệt ở /audit, /post-audit.
        </p>
      </div>
      <ChatPanel />
    </div>
  );
}
