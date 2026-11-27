import "./globals.css";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata = { title: "SEO Operating System", description: "Đội SEO AI nhiều Agent" };

const nav = [
  ["/", "Dashboard"],
  ["/audit", "Audit"],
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
