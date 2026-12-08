import type { AgentName } from "./pipeline";

export type AgentMeta = {
  key: AgentName;
  name: string; // tên nhân vật
  role: string;
  room: "research" | "content" | "growth" | "audit";
  x: number; // tâm bàn trong viewBox 1000x680
  y: number;
  skin: string;
  hair: string;
  shirt: string;
  link: string;
};

export const AGENT_META: AgentMeta[] = [
  { key: "research", name: "Lan", role: "Research", room: "research", x: 110, y: 200, skin: "#f1c9a5", hair: "#2b2118", shirt: "#6366f1", link: "/" },
  { key: "competitor", name: "Văn Học", role: "Competitor", room: "research", x: 320, y: 200, skin: "#e0b08a", hair: "#1a1a1a", shirt: "#0ea5e9", link: "/" },
  { key: "content_gap", name: "Mai", role: "Content Gap", room: "research", x: 530, y: 200, skin: "#f5d3b3", hair: "#5b3a1e", shirt: "#14b8a6", link: "/" },
  { key: "fact_check", name: "Thảo Kim", role: "Fact Check", room: "content", x: 110, y: 510, skin: "#d9a67e", hair: "#222", shirt: "#f59e0b", link: "/" },
  { key: "writer", name: "Tình Ngáo", role: "Writer", room: "content", x: 320, y: 510, skin: "#f1c9a5", hair: "#7c2d12", shirt: "#ec4899", link: "/" },
  { key: "seo_qa", name: "Khoa Trố", role: "SEO QA", room: "content", x: 530, y: 510, skin: "#e8bb94", hair: "#111", shirt: "#ef4444", link: "/" },
  { key: "audit", name: "Dũng", role: "Audit Internal Link", room: "audit", x: 110, y: 800, skin: "#e0b08a", hair: "#3b2a1a", shirt: "#8b5cf6", link: "/audit" },
  { key: "post_audit", name: "Hạnh", role: "Audit Post", room: "audit", x: 320, y: 800, skin: "#f1c9a5", hair: "#1f2937", shirt: "#f97316", link: "/post-audit" },
  { key: "measurement", name: "Vy", role: "Measurement", room: "growth", x: 820, y: 450, skin: "#f5d3b3", hair: "#111", shirt: "#10b981", link: "/measurement" },
];
