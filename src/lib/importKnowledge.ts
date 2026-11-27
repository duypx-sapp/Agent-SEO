import { importKnowledge } from "./knowledge";

importKnowledge()
  .then((s) => {
    console.log(`Knowledge: +${s.added} mới, ${s.updated} cập nhật, ${s.unchanged} không đổi, ${s.removed} xoá`);
    process.exit(0);
  })
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
