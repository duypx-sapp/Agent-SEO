"use client";
import { signIn, signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";

export function GoogleSignInButton({ callbackUrl }: { callbackUrl?: string }) {
  return (
    <Button className="w-full" onClick={() => signIn("google", { redirectTo: callbackUrl && callbackUrl.startsWith("/") ? callbackUrl : "/" })}>
      Đăng nhập bằng Google
    </Button>
  );
}

export function SignOutButton({ variant = "outline", className }: { variant?: "outline" | "ghost"; className?: string }) {
  return (
    <Button variant={variant} size="sm" className={className} onClick={() => signOut({ redirectTo: "/login" })}>
      Đăng xuất
    </Button>
  );
}
