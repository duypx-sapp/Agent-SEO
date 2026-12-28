import "./globals.css";
import { NavLinks } from "@/components/NavLinks";
import type { ReactNode } from "react";

export const metadata = {
  title: "SEO Operating System",
  description: "Đội SEO AI nhiều Agent",
  icons: { icon: "data:image/svg+xml,<svg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 32 32%27><rect width=%2732%27 height=%2732%27 rx=%278%27 fill=%27%2318181b%27/><text x=%2716%27 y=%2723%27 font-size=%2720%27 text-anchor=%27middle%27 fill=%27white%27>S</text></svg>" },
};

const nav = [
  ["/agents", "Dashboard"],
  ["/office", "Văn phòng ảo"],
  ["/chat", "Chat giao việc"],
  ["/", "Pipeline"],
  ["/audit", "Audit Internal Link"],
  ["/post-audit", "Audit Post"],
  ["/brain", "Brain map"],
  ["/measurement", "Measurement"],
  ["/learning", "Learning Loop"],
  ["/settings", "Cài đặt"],
];

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body className="min-h-screen bg-background font-sans">
        <div className="flex min-h-screen">
          <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col border-r bg-muted/30 md:flex">
            <div className="flex h-14 items-center border-b px-4 font-semibold tracking-tight">SEO Operating System</div>
            <NavLinks items={nav as [string, string][]} />
          </aside>
          <div className="min-w-0 flex-1">
            <div className="sticky top-0 z-40 flex h-12 items-center border-b bg-background/95 px-4 backdrop-blur md:hidden">
              <NavLinks items={nav as [string, string][]} mobile />
            </div>
            <main className="mx-auto max-w-6xl p-4 md:py-6">{children}</main>
          </div>
        </div>
      </body>
    </html>
  );
}
