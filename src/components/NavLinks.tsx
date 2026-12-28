"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function NavLinks({ items, mobile }: { items: [string, string][]; mobile?: boolean }) {
  const path = usePathname();
  return (
    <nav className={cn("text-sm", mobile ? "flex items-center gap-4 overflow-x-auto whitespace-nowrap" : "flex flex-1 flex-col gap-1 overflow-y-auto p-2")}>
      {items.map(([href, label], i) => {
        const active = href === "/" ? path === "/" : path === href || path.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "transition-colors",
              mobile ? "hover:text-foreground/80" : "flex items-center gap-2 rounded-md px-3 py-2 hover:bg-accent hover:text-accent-foreground",
              active ? (mobile ? "font-medium text-foreground" : "bg-accent font-medium text-accent-foreground") : "text-foreground/70"
            )}
          >
            {!mobile && <span className="w-4 text-right text-xs tabular-nums text-muted-foreground">{i + 1}</span>}
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
