import { importKnowledge } from "./knowledge";

const s = await importKnowledge();
console.log(`Knowledge: +${s.added} mới, ${s.updated} cập nhật, ${s.unchanged} không đổi, ${s.removed} xoá`);
process.exit(0);
