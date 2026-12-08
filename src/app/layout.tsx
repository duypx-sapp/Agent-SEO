import "./globals.css";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata = {
  title: "SEO Operating System",
  description: "Đội SEO AI nhiều Agent",
  icons: { icon: "data:image/svg+xml,<svg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 32 32%27><rect width=%2732%27 height=%2732%27 rx=%278%27 fill=%27%236366f1%27/><text x=%2716%27 y=%2723%27 font-size=%2720%27 text-anchor=%27middle%27 fill=%27white%27>S</text></svg>" },
};

const nav = [
  ["/", "Dashboard"],
  ["/office", "Văn phòng ảo"],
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
      <body>
        <header className="border-b bg-white">
          <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
            <span className="font-bold text-indigo-700">SEO Operating System</span>
            <nav className="flex gap-4 text-sm">
              {nav.map(([h, l]) => (
                <Link key={h} href={h} className="text-slate-600 hover:text-indigo-700">{l}</Link>
              ))}
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl p-4">{children}</main>
      </body>
    </html>
  );
}
