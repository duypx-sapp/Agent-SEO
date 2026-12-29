"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { STATUS_LABEL, type Role, type Status } from "@/lib/access";

export type UserRow = { id: string; email: string; name: string; role: Role; status: Status; lastLoginAt?: string | null; isAdmin: boolean };

export function UsersTable({ rows }: { rows: UserRow[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");

  async function change(id: string, patch: { role?: string; status?: string }) {
    setBusy(id);
    setErr("");
    const r = await fetch("/api/admin/users", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, ...patch }) });
    const j = await r.json().catch(() => ({}));
    setBusy(null);
    if (!r.ok) setErr(j.error || "Không thực hiện được");
    else router.refresh();
  }

  return (
    <div className="space-y-2">
      {err && <p className="text-sm text-destructive">{err}</p>}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Tài khoản</TableHead>
            <TableHead>Trạng thái</TableHead>
            <TableHead>Vai trò</TableHead>
            <TableHead>Đăng nhập gần nhất</TableHead>
            <TableHead className="text-right">Thao tác</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((u) => (
            <TableRow key={u.id}>
              <TableCell>
                <div className="font-medium">{u.name || u.email}</div>
                <div className="text-xs text-muted-foreground">{u.email}</div>
              </TableCell>
              <TableCell>
                <Badge variant={u.status === "active" ? "secondary" : u.status === "pending" ? "outline" : "destructive"}>{STATUS_LABEL[u.status]}</Badge>
              </TableCell>
              <TableCell>
                {u.isAdmin ? (
                  <Badge>Admin</Badge>
                ) : (
                  <select
                    className="h-8 rounded-md border bg-background px-2 text-sm"
                    value={u.role === "admin" ? "viewer" : u.role}
                    disabled={busy === u.id}
                    onChange={(e) => change(u.id, { role: e.target.value })}
                  >
                    <option value="viewer">Viewer (chỉ xem)</option>
                    <option value="editor">Editor</option>
                  </select>
                )}
              </TableCell>
              <TableCell className="text-sm text-muted-foreground">{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString("vi-VN") : "-"}</TableCell>
              <TableCell className="space-x-2 text-right">
                {!u.isAdmin && u.status !== "active" && (
                  <Button size="sm" disabled={busy === u.id} onClick={() => change(u.id, { status: "active" })}>Duyệt</Button>
                )}
                {!u.isAdmin && u.status !== "blocked" && (
                  <Button size="sm" variant="outline" disabled={busy === u.id} onClick={() => change(u.id, { status: "blocked" })}>
                    {u.status === "pending" ? "Từ chối" : "Khoá"}
                  </Button>
                )}
              </TableCell>
            </TableRow>
          ))}
          {rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className="text-center text-sm text-muted-foreground">Chưa có tài khoản nào</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
