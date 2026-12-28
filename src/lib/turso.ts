// Lớp tương thích Mongoose trên Turso (libSQL/SQLite).
//
// Mục tiêu: giữ nguyên cách gọi `Job.find({...}).sort().limit().lean()`, `doc.save()`, `updateMany`, `aggregate`…
// ở toàn bộ code, chỉ đổi nơi lưu. Mỗi collection = một bảng `c_<Tên>(id, data JSON, createdAt, updatedAt)`.
// Schema Mongoose vẫn dùng (không kết nối) để: sinh _id, đặt giá trị mặc định, ép kiểu Date/ObjectId khi đọc.
// Bộ lọc/aggregate được đánh giá bằng JS trên tập đã thu hẹp bởi SQL (json_extract) cho các trường đơn giản.
import mongoose, { type Schema } from "mongoose";
import type { Client, InStatement, Transaction } from "@libsql/client";

type Obj = Record<string, any>;

/* ───────────── kết nối ───────────── */

const g = globalThis as unknown as { _turso?: Promise<Client>; _tursoTables?: Map<string, Promise<void>> };
const tables = (g._tursoTables ??= new Map());
let writeChain: Promise<void> = Promise.resolve();

export const tursoEnabled = () => !!process.env.TURSO_DATABASE_URL;

export function tursoClient(): Promise<Client> {
  if (!g._turso) {
    g._turso = (async () => {
      const url = process.env.TURSO_DATABASE_URL!;
      // file:/:memory: (test, dev cục bộ) cần bản native; libsql:// dùng bản web (HTTP, không phụ thuộc native)
      const local = url.startsWith("file:") || url.startsWith(":memory:");
      const mod = local ? await import("@libsql/client") : await import("@libsql/client/web");
      const c = mod.createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN || undefined });
      await c.execute("select 1");
      return c;
    })().catch((e) => { g._turso = undefined; throw e; });
  }
  return g._turso;
}

const tbl = (name: string) => "c_" + name.replace(/[^A-Za-z0-9_]/g, "_");
const q = (id: string) => `"${id}"`;

function ensureTable(T: Collection): Promise<void> {
  let p = tables.get(T.name);
  if (!p) {
    p = (async () => {
      const c = await tursoClient();
      const stmts: InStatement[] = [`CREATE TABLE IF NOT EXISTS ${q(T.table)} (id TEXT PRIMARY KEY, data TEXT NOT NULL, createdAt TEXT, updatedAt TEXT)`];
      T.schema.eachPath((path, type: any) => {
        if (path.includes(".") || path === "_id") return;
        if (type.options?.index || type.options?.unique) stmts.push(`CREATE ${type.options.unique ? "UNIQUE " : ""}INDEX IF NOT EXISTS ${q(`${T.table}_${path}`)} ON ${q(T.table)} (json_extract(data, '$.${path}'))`);
      });
      await c.batch(stmts, "write");
    })().catch((e) => { tables.delete(T.name); throw e; });
    tables.set(T.name, p);
  }
  return p;
}

/** Tạo toàn bộ bảng + kiểm tra kết nối (gọi từ connectDB). */
export async function initTurso() {
  await tursoClient();
  const byName = new Map(tablesRegistry.map((t) => [t.name, t])); // hot reload có thể đăng ký trùng
  await Promise.all([...byName.values()].map(ensureTable));
}

/* ───────────── giá trị / so khớp (tập con của toán tử Mongo) ───────────── */

const isOid = (v: any) => v && typeof v === "object" && (v._bsontype === "ObjectId" || v._bsontype === "ObjectID");
/** Chuẩn hoá để so sánh: ObjectId → hex, Date → ISO. */
function norm(v: any): any {
  if (isOid(v)) return v.toHexString();
  if (v instanceof Date) return v.toISOString();
  return v;
}
const jsonable = (v: any) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const nullish = (v: any) => v === undefined || v === null;
const same = (a: any, b: any) => {
  a = norm(a); b = norm(b);
  if (nullish(a) || nullish(b)) return nullish(a) && nullish(b);
  if (typeof a === "object" || typeof b === "object") return JSON.stringify(a) === JSON.stringify(b);
  return a === b;
};

function resolve(cur: any, parts: string[]): any[] {
  if (!parts.length) return [cur];
  if (cur == null) return [undefined];
  const [p, ...rest] = parts;
  if (Array.isArray(cur)) return /^\d+$/.test(p) ? resolve(cur[+p], rest) : cur.flatMap((x) => resolve(x, parts));
  if (typeof cur === "object") return resolve(cur[p], rest);
  return [undefined];
}
const candidates = (doc: Obj, path: string) => resolve(doc, path.split(".")).flatMap((v) => (Array.isArray(v) ? [v, ...v] : [v]));
const getPath = (doc: Obj, path: string) => resolve(doc, path.split("."))[0];

function cmp(a: any, b: any): number {
  a = norm(a); b = norm(b);
  if (nullish(a) || nullish(b)) return nullish(a) ? (nullish(b) ? 0 : -1) : 1;
  return a < b ? -1 : a > b ? 1 : 0;
}
const comparable = (a: any, b: any) => !nullish(a) && !nullish(b) && typeof norm(a) === typeof norm(b);

function matchCond(c: any[], cond: any): boolean {
  const isOps = cond && typeof cond === "object" && !Array.isArray(cond) && !isOid(cond) && !(cond instanceof Date) && Object.keys(cond).some((k) => k.startsWith("$"));
  if (!isOps) return c.some((x) => same(x, cond));
  return Object.entries(cond).every(([op, v]: [string, any]) => {
    switch (op) {
      case "$eq": return c.some((x) => same(x, v));
      case "$ne": return !c.some((x) => same(x, v));
      case "$in": return (v as any[]).some((y) => c.some((x) => same(x, y)));
      case "$nin": return !(v as any[]).some((y) => c.some((x) => same(x, y)));
      case "$exists": return c.some((x) => x !== undefined) === !!v;
      case "$lt": return c.some((x) => comparable(x, v) && cmp(x, v) < 0);
      case "$lte": return c.some((x) => comparable(x, v) && cmp(x, v) <= 0);
      case "$gt": return c.some((x) => comparable(x, v) && cmp(x, v) > 0);
      case "$gte": return c.some((x) => comparable(x, v) && cmp(x, v) >= 0);
      default: throw new Error(`Turso: toán tử ${op} chưa được hỗ trợ`);
    }
  });
}

export function matches(doc: Obj, filter: Obj = {}): boolean {
  return Object.entries(filter).every(([k, v]) => {
    if (k === "$and") return (v as Obj[]).every((f) => matches(doc, f));
    if (k === "$or") return (v as Obj[]).some((f) => matches(doc, f));
    if (k.startsWith("$")) throw new Error(`Turso: toán tử ${k} chưa được hỗ trợ`);
    return matchCond(candidates(doc, k), v);
  });
}

/* ───────────── sắp xếp / chọn trường / cập nhật ───────────── */

function sortSpec(s: any): [string, 1 | -1][] {
  if (!s) return [];
  if (typeof s === "string") return s.split(/\s+/).filter(Boolean).map((x) => (x.startsWith("-") ? [x.slice(1), -1] : [x.replace(/^\+/, ""), 1]) as [string, 1 | -1]);
  return Object.entries(s).map(([k, v]) => [k, (Number(v) < 0 || v === "desc" || v === "descending" ? -1 : 1) as 1 | -1]);
}
function sortDocs(docs: Obj[], spec: [string, 1 | -1][]) {
  if (!spec.length) return docs;
  return docs.map((d, i) => ({ d, i })).sort((a, b) => {
    for (const [k, dir] of spec) { const r = cmp(getPath(a.d, k), getPath(b.d, k)); if (r) return r * dir; }
    return a.i - b.i;
  }).map((x) => x.d);
}
function project(doc: Obj, sel: any): Obj {
  const fields = typeof sel === "string" ? Object.fromEntries(sel.split(/\s+/).filter(Boolean).map((f) => (f.startsWith("-") ? [f.slice(1), 0] : [f, 1]))) : sel;
  const keys = Object.keys(fields || {});
  if (!keys.length) return doc;
  if (keys.some((k) => fields[k] && k !== "_id")) {
    const out: Obj = fields._id === 0 ? {} : { _id: doc._id };
    for (const k of keys) if (fields[k] && k in doc) out[k] = doc[k];
    return out;
  }
  const out = { ...doc };
  for (const k of keys) if (!fields[k]) delete out[k];
  return out;
}

function setPath(o: Obj, path: string, val: any) {
  const parts = path.split(".");
  let cur = o;
  for (let i = 0; i < parts.length - 1; i++) {
    const p = parts[i];
    if (cur[p] == null || typeof cur[p] !== "object") cur[p] = /^\d+$/.test(parts[i + 1]) ? [] : {};
    cur = cur[p];
  }
  cur[parts[parts.length - 1]] = val;
}
function unsetPath(o: Obj, path: string) {
  const parts = path.split(".");
  let cur = o;
  for (let i = 0; i < parts.length - 1; i++) { cur = cur?.[parts[i]]; if (cur == null) return; }
  delete cur[parts[parts.length - 1]];
}

/** Áp toán tử cập nhật lên bản JSON thô của bản ghi. */
function applyUpdate(raw: Obj, update: Obj, isInsert: boolean) {
  const hasOps = Object.keys(update).some((k) => k.startsWith("$"));
  const ops: Obj = hasOps ? update : { $set: update };
  for (const [op, body] of Object.entries<any>(ops)) {
    switch (op) {
      case "$set": for (const [k, v] of Object.entries(body)) setPath(raw, k, jsonable(v)); break;
      case "$setOnInsert": if (isInsert) for (const [k, v] of Object.entries(body)) setPath(raw, k, jsonable(v)); break;
      case "$unset": for (const k of Object.keys(body)) unsetPath(raw, k); break;
      case "$inc": for (const [k, v] of Object.entries<any>(body)) setPath(raw, k, (Number(getPath(raw, k)) || 0) + Number(v)); break;
      case "$push":
        for (const [k, v] of Object.entries<any>(body)) {
          const arr = Array.isArray(getPath(raw, k)) ? getPath(raw, k) : [];
          const items = v && typeof v === "object" && Array.isArray(v.$each) ? v.$each : [v];
          setPath(raw, k, [...arr, ...items.map(jsonable)]);
        }
        break;
      default: throw new Error(`Turso: toán tử cập nhật ${op} chưa được hỗ trợ`);
    }
  }
}

/* ───────────── aggregate (tập con) ───────────── */

function ev(e: any, doc: Obj): any {
  if (typeof e === "string") return e.startsWith("$") ? getPath(doc, e.slice(1)) : e;
  if (Array.isArray(e)) return e.map((x) => ev(x, doc));
  if (e && typeof e === "object" && !(e instanceof Date) && !isOid(e)) {
    const keys = Object.keys(e);
    if (keys.length === 1 && keys[0].startsWith("$")) {
      const op = keys[0], a = e[op];
      const args = () => (Array.isArray(a) ? a : [a]).map((x: any) => ev(x, doc));
      switch (op) {
        case "$sum": { const v = ev(a, doc); return typeof v === "number" ? v : 0; }
        case "$cond": { const [c, t, f] = Array.isArray(a) ? a : [a.if, a.then, a.else]; return ev(c, doc) ? ev(t, doc) : ev(f, doc); }
        case "$gte": { const [x, y] = args(); return comparable(x, y) && cmp(x, y) >= 0; }
        case "$gt": { const [x, y] = args(); return comparable(x, y) && cmp(x, y) > 0; }
        case "$lte": { const [x, y] = args(); return comparable(x, y) && cmp(x, y) <= 0; }
        case "$lt": { const [x, y] = args(); return comparable(x, y) && cmp(x, y) < 0; }
        case "$eq": { const [x, y] = args(); return same(x, y); }
        case "$ne": { const [x, y] = args(); return !same(x, y); }
        case "$subtract": { const [x, y] = args(); return nullish(x) || nullish(y) ? null : +new Date(x) - +new Date(y); }
        case "$strLenCP": { const v = args()[0]; return typeof v === "string" ? [...v].length : null; }
        case "$ifNull": { const [x, y] = args(); return nullish(x) ? y : x; }
        default: throw new Error(`Turso: biểu thức ${op} chưa được hỗ trợ`);
      }
    }
    return Object.fromEntries(Object.entries(e).map(([k, v]) => [k, ev(v, doc)]));
  }
  return e;
}

function runPipeline(docs: Obj[], pipeline: Obj[]): Obj[] {
  let cur = docs;
  for (const stage of pipeline) {
    const [op] = Object.keys(stage);
    const body = stage[op];
    switch (op) {
      case "$match": cur = cur.filter((d) => matches(d, body)); break;
      case "$sort": cur = sortDocs(cur, sortSpec(body)); break;
      case "$limit": cur = cur.slice(0, body); break;
      case "$skip": cur = cur.slice(body); break;
      case "$project":
        cur = cur.map((d) => {
          const out: Obj = { _id: d._id };
          for (const [k, v] of Object.entries<any>(body)) {
            if (k === "_id") { if (v === 0) delete out._id; continue; }
            if (v === 1 || v === true) { if (k in d) out[k] = d[k]; } else if (v !== 0) out[k] = ev(v, d);
          }
          return out;
        });
        break;
      case "$group": {
        const groups = new Map<string, { _id: any; docs: Obj[] }>();
        for (const d of cur) {
          const id = ev(body._id, d);
          const key = JSON.stringify(norm(id) ?? null);
          (groups.get(key) ?? groups.set(key, { _id: id, docs: [] }).get(key)!).docs.push(d);
        }
        cur = [...groups.values()].map(({ _id, docs: ds }) => {
          const out: Obj = { _id };
          for (const [k, acc] of Object.entries<any>(body)) {
            if (k === "_id") continue;
            const [aop] = Object.keys(acc);
            const vals = ds.map((d) => ev(acc[aop], d));
            const nums = vals.filter((v) => typeof v === "number" && !Number.isNaN(v));
            const r =
              aop === "$sum" ? nums.reduce((s, v) => s + v, 0) :
              aop === "$avg" ? (nums.length ? nums.reduce((s, v) => s + v, 0) / nums.length : null) :
              aop === "$first" ? vals[0] :
              aop === "$last" ? vals[vals.length - 1] :
              aop === "$push" ? vals :
              aop === "$max" ? vals.filter((v) => !nullish(v)).reduce((m, v) => (m === undefined || cmp(v, m) > 0 ? v : m), undefined) :
              aop === "$min" ? vals.filter((v) => !nullish(v)).reduce((m, v) => (m === undefined || cmp(v, m) < 0 ? v : m), undefined) :
              (() => { throw new Error(`Turso: bộ tích luỹ ${aop} chưa được hỗ trợ`); })();
            if (r !== undefined) out[k] = r;
          }
          return out;
        });
        break;
      }
      default: throw new Error(`Turso: giai đoạn aggregate ${op} chưa được hỗ trợ`);
    }
  }
  return cur;
}

/* ───────────── Collection (giống Model của Mongoose) ───────────── */

type Collection = Obj & { name: string; table: string; schema: Schema };
const ID_RE = /^[a-f0-9]{24}$/i;

/** Điều kiện SQL thu hẹp tập ứng viên; bộ lọc đầy đủ vẫn được JS kiểm lại nên chỉ cần "không loại nhầm". */
function pushdown(T: Collection, filter: Obj): { where: string; args: any[] } {
  const where: string[] = [];
  const args: any[] = [];
  const scalar = (v: any) => { v = norm(v); return typeof v === "string" || typeof v === "number" ? v : typeof v === "boolean" ? (v ? 1 : 0) : undefined; };
  for (const [k, cond] of Object.entries(filter)) {
    if (k.startsWith("$") || k.includes(".")) continue;
    const inst = k === "_id" ? "ObjectID" : (T.schema.path(k) as any)?.instance;
    if (!inst || inst === "Array" || inst === "Mixed" || inst === "Date") continue; // Date lưu ISO: để JS so
    const col = k === "_id" ? "id" : `json_extract(data, '$.${k}')`;
    const isOps = cond && typeof cond === "object" && !isOid(cond) && !(cond instanceof Date) && Object.keys(cond).some((x) => x.startsWith("$"));
    if (!isOps) {
      const s = scalar(cond);
      if (s !== undefined) { where.push(`${col} = ?`); args.push(s); }
    } else if (Object.keys(cond).length === 1 && Array.isArray(cond.$in)) {
      const vals = cond.$in.map(scalar);
      if (vals.every((x: any) => x !== undefined)) {
        if (!vals.length) where.push("0");
        else { where.push(`${col} IN (${vals.map(() => "?").join(",")})`); args.push(...vals); }
      }
    }
  }
  return { where: where.length ? " WHERE " + where.join(" AND ") : "", args };
}

type Exec = { execute(s: InStatement): Promise<{ rows: any[]; rowsAffected: number }> };

export function tursoModel(name: string, schema: Schema): any {
  if (mongoose.models[name] && process.env.NODE_ENV !== "production") mongoose.deleteModel(name);
  const M: any = mongoose.models[name] || mongoose.model(name, schema);
  const stamps = !!schema.options.timestamps;
  const T: Collection = { name, table: tbl(name), schema } as any;

  const toPlain = (raw: Obj) => M.hydrate(raw).toObject({ minimize: false, versionKey: false, virtuals: false, flattenMaps: true });
  const toDoc = (raw: Obj) => patch(M.hydrate(raw));
  /** Bản ghi khớp: đối chiếu bằng bản đã ép kiểu (Date/ObjectId) để so sánh đúng như Mongoose. */
  const find = async (ex: Exec, filter: Obj) => {
    const { where, args } = pushdown(T, filter);
    const r = await ex.execute({ sql: `SELECT data FROM ${q(T.table)}${where}`, args });
    return r.rows.map((x: any) => JSON.parse(String(x.data)) as Obj).filter((raw) => matches(raw, filter));
  };
  // Ghi tuần tự trong tiến trình (một hàng đợi) + thử lại khi SQLite báo bận do tiến trình khác (Next.js API ↔ worker).
  const write = <R>(fn: (tx: Transaction) => Promise<R>): Promise<R> => {
    const run = async (): Promise<R> => {
      await ensureTable(T);
      for (let attempt = 0; ; attempt++) {
        let tx: Transaction | undefined;
        try {
          tx = await (await tursoClient()).transaction("write");
          const r = await fn(tx);
          await tx.commit();
          return r;
        } catch (e: any) {
          await tx?.rollback().catch(() => {});
          if (attempt < 6 && /SQLITE_BUSY|database is locked|SQLITE_LOCKED/i.test(String(e?.message ?? e))) { await new Promise((r) => setTimeout(r, 40 * 2 ** attempt)); continue; }
          throw e;
        } finally {
          tx?.close();
        }
      }
    };
    const next = writeChain.then(run, run);
    writeChain = next.then(() => undefined, () => undefined);
    return next;
  };
  const put = (ex: Exec, raw: Obj, replace: boolean) =>
    ex.execute({
      sql: replace ? `UPDATE ${q(T.table)} SET data = ?, updatedAt = ? WHERE id = ?` : `INSERT INTO ${q(T.table)} (id, data, createdAt, updatedAt) VALUES (?, ?, ?, ?)`,
      args: replace ? [JSON.stringify(raw), raw.updatedAt ?? null, raw._id] : [raw._id, JSON.stringify(raw), raw.createdAt ?? null, raw.updatedAt ?? null],
    });
  const stamp = (raw: Obj, isNew: boolean) => {
    if (!stamps) return;
    const now = new Date().toISOString();
    raw.updatedAt = now;
    if (isNew && !raw.createdAt) raw.createdAt = now;
  };
  const newRaw = (data: Obj = {}) => {
    const raw = jsonable(new M(data).toObject({ minimize: false, versionKey: false }));
    return raw as Obj;
  };

  /** save() cho tài liệu đọc ra: chỉ ghi các trường gốc đã sửa (tránh đè thay đổi đồng thời của tiến trình khác). */
  function patch(doc: any) {
    doc.save = async function save() {
      const d = this;
      if (d.isNew) {
        const raw = jsonable(d.toObject({ minimize: false, versionKey: false }));
        stamp(raw, true);
        await write((tx) => put(tx, raw, false));
        d.isNew = false;
        d.$__reset();
        return d;
      }
      const roots = [...new Set<string>(d.modifiedPaths().map((p: string) => p.split(".")[0]))];
      if (!roots.length) return d;
      const mine = jsonable(d.toObject({ minimize: false, versionKey: false }));
      await write(async (tx) => {
        const r = await tx.execute({ sql: `SELECT data FROM ${q(T.table)} WHERE id = ?`, args: [String(d._id)] });
        if (!r.rows.length) throw new Error(`${name}: bản ghi ${d._id} không còn tồn tại`);
        const raw = JSON.parse(String(r.rows[0].data));
        for (const k of roots) raw[k] = mine[k];
        stamp(raw, false);
        await put(tx, raw, true);
      });
      d.$__reset();
      return d;
    };
    return doc;
  }

  class Query {
    private _sort: [string, 1 | -1][] = [];
    private _limit = 0;
    private _skip = 0;
    private _select: any = null;
    private _lean = false;
    constructor(private one: boolean, private filter: Obj) {}
    sort(s: any) { this._sort = sortSpec(s); return this; }
    limit(n: number) { this._limit = n; return this; }
    skip(n: number) { this._skip = n; return this; }
    select(s: any) { this._select = s; return this; }
    lean() { this._lean = true; return this; }
    exec() { return this.run(); }
    then(res: any, rej: any) { return this.run().then(res, rej); }
    catch(rej: any) { return this.run().catch(rej); }
    private async run(): Promise<any> {
      await ensureTable(T);
      const ex = (await tursoClient()) as unknown as Exec;
      let raws = await find(ex, this.filter);
      // ép kiểu trước khi sắp xếp để Date/ObjectId so sánh đúng
      let items = raws.map((raw) => ({ raw, plain: (this._sort.length || this._lean ? toPlain(raw) : null) as Obj }));
      if (this._sort.length) {
        const order = sortDocs(items.map((x) => x.plain), this._sort);
        const pos = new Map(order.map((p, i) => [p, i]));
        items.sort((a, b) => pos.get(a.plain)! - pos.get(b.plain)!);
      }
      if (this._skip) items = items.slice(this._skip);
      if (this.one) items = items.slice(0, 1);
      else if (this._limit) items = items.slice(0, this._limit);
      const out = items.map((x) => (this._lean ? (this._select ? project(x.plain, this._select) : x.plain) : toDoc(x.raw)));
      return this.one ? out[0] ?? null : out;
    }
  }

  const idFilter = (id: any) => ({ _id: id });
  const Model: any = {
    modelName: name,
    schema,
    find: (filter: Obj = {}) => new Query(false, filter),
    findOne: (filter: Obj = {}) => new Query(true, filter),
    findById: (id: any) => (id == null || !ID_RE.test(String(id)) ? new Query(true, { _id: "__none__" }) : new Query(true, idFilter(String(id)))),
    async countDocuments(filter: Obj = {}) {
      await ensureTable(T);
      return (await find((await tursoClient()) as unknown as Exec, filter)).length;
    },
    async exists(filter: Obj = {}) {
      const d = await Model.findOne(filter).lean();
      return d ? { _id: d._id } : null;
    },
    async create(data: any) {
      const list = Array.isArray(data) ? data : [data];
      const docs = await Model.insertMany(list);
      return Array.isArray(data) ? docs : docs[0];
    },
    async insertMany(list: Obj[]) {
      await ensureTable(T);
      const raws = list.map((d) => { const raw = newRaw(d); stamp(raw, true); return raw; });
      if (raws.length) await (await tursoClient()).batch(raws.map((raw) => ({ sql: `INSERT INTO ${q(T.table)} (id, data, createdAt, updatedAt) VALUES (?, ?, ?, ?)`, args: [raw._id, JSON.stringify(raw), raw.createdAt ?? null, raw.updatedAt ?? null] })), "write");
      return raws.map(toDoc);
    },
    async updateOne(filter: Obj, update: Obj, opts: Obj = {}) { return updateMatching(filter, update, opts, 1); },
    async updateMany(filter: Obj, update: Obj, opts: Obj = {}) { return updateMatching(filter, update, opts, Infinity); },
    async findOneAndUpdate(filter: Obj, update: Obj, opts: Obj = {}) {
      const r = await updateMatching(filter, update, opts, 1, opts.sort);
      const target = opts.new ? r.after[0] : r.before[0];
      if (!target) return null;
      return opts.lean ? toPlain(target) : toDoc(target);
    },
    async findByIdAndUpdate(id: any, update: Obj, opts: Obj = {}) { return Model.findOneAndUpdate({ _id: String(id) }, update, opts); },
    async deleteOne(filter: Obj = {}) { return del(filter, 1); },
    async deleteMany(filter: Obj = {}) { return del(filter, Infinity); },
    async aggregate(pipeline: Obj[]) {
      await ensureTable(T);
      const ex = (await tursoClient()) as unknown as Exec;
      const first = pipeline[0]?.$match;
      const raws = await find(ex, first ?? {});
      return runPipeline(raws.map(toPlain), pipeline);
    },
    hydrate: (raw: Obj) => toDoc(raw),
  };

  async function updateMatching(filter: Obj, update: Obj, opts: Obj, max: number, sort?: any) {
    applyUpdate({}, update, false); // kiểm tra toán tử ngay cả khi không có bản ghi nào khớp
    return write(async (tx) => {
      let raws = await find(tx, filter);
      if (sort) {
        const items = raws.map((raw) => ({ raw, plain: toPlain(raw) }));
        const order = sortDocs(items.map((x) => x.plain), sortSpec(sort));
        const pos = new Map(order.map((p, i) => [p, i]));
        items.sort((a, b) => pos.get(a.plain)! - pos.get(b.plain)!);
        raws = items.map((x) => x.raw);
      }
      raws = raws.slice(0, max);
      const before: Obj[] = [], after: Obj[] = [];
      if (!raws.length && opts.upsert) {
        const seed: Obj = {};
        for (const [k, v] of Object.entries<any>(filter)) {
          if (k.startsWith("$")) continue;
          const isOps = v && typeof v === "object" && !isOid(v) && !(v instanceof Date) && Object.keys(v).some((x) => x.startsWith("$"));
          if (!isOps) setPath(seed, k, jsonable(v));
          else if (v.$eq !== undefined) setPath(seed, k, jsonable(v.$eq));
        }
        const raw = newRaw(seed);
        applyUpdate(raw, update, true);
        stamp(raw, true);
        await put(tx, raw, false);
        after.push(raw);
        return { matchedCount: 0, modifiedCount: 0, upsertedCount: 1, acknowledged: true, before, after };
      }
      for (const raw of raws) {
        const prev = JSON.parse(JSON.stringify(raw));
        applyUpdate(raw, update, false);
        stamp(raw, false);
        await put(tx, raw, true);
        before.push(prev);
        after.push(raw);
      }
      return { matchedCount: raws.length, modifiedCount: raws.length, upsertedCount: 0, acknowledged: true, before, after };
    });
  }

  async function del(filter: Obj, max: number) {
    return write(async (tx) => {
      const raws = (await find(tx, filter)).slice(0, max);
      for (const raw of raws) await tx.execute({ sql: `DELETE FROM ${q(T.table)} WHERE id = ?`, args: [raw._id] });
      return { deletedCount: raws.length, acknowledged: true };
    });
  }

  // Cho phép `new Job({...})` như Mongoose (ít dùng): trả tài liệu mới chưa lưu, có save() ghi vào Turso.
  const Ctor: any = function (data: Obj = {}) { return patch(new M(data)); };
  Object.assign(Ctor, Model);
  Object.defineProperty(Ctor, "name", { value: name });
  tablesRegistry.push(T);
  return Ctor;
}

/** Danh sách mọi bảng đã khai báo (để connectDB tạo trước). */
export const tablesRegistry: Collection[] = ((g as any)._tursoRegistry ??= []);
