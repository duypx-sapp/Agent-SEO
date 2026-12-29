import test from "node:test";
import assert from "node:assert/strict";
import { isPrimarySource, isStale } from "./factFlag";

const Y = 2026;

test("nguồn thứ cấp quá 2 năm vẫn bị coi là cũ (quy tắc cũ không bị nới cho blog/tin tức)", () => {
  assert.equal(isStale({ source: "https://blog.example.com/ifrs-4", date: "2021-05-01" }, Y), true);
  assert.equal(isStale({ source: "https://blog.example.com/ifrs-4", date: "2024" }, Y), true); // đúng 2 năm: cũ
  assert.equal(isStale({ source: "https://blog.example.com/ifrs-4", date: "2025-03-10" }, Y), false); // 1 năm: còn mới
});

test("nguồn gốc của chuẩn mực (ifrs.org, IAS Plus trang standards) ngày cũ không bị coi là cũ", () => {
  assert.equal(isStale({ source: "https://www.ifrs.org/issued-standards/list-of-standards/ifrs-4-insurance-contracts/", date: "2004-03-31" }, Y), false);
  assert.equal(isStale({ source: "https://www.iasplus.com/en/standards/ifrs/ifrs4", date: "2005" }, Y), false);
});

test("văn bản của cơ quan nhà nước (*.gov.vn) ngày ban hành cũ không bị coi là cũ", () => {
  assert.equal(isStale({ source: "https://vbpl.mof.gov.vn/van-ban/qd-100-2005", date: "2005-12-28" }, Y), false);
  assert.equal(isStale({ source: "https://mof.gov.vn/vas19", date: "2005" }, Y), false);
});

test("tin tức của IAS Plus (ngoài /standards/) vẫn là nguồn thứ cấp nên vẫn có thể cũ", () => {
  assert.equal(isStale({ source: "https://www.iasplus.com/en/news/2019/ifrs-4-note", date: "2019" }, Y), true);
});

test("tên miền giả mạo hoặc na ná không được nhận là nguồn gốc", () => {
  for (const u of ["https://ifrs.org.evil.com/x", "https://notifrs.org/x", "https://evil.com/gov.vn", "https://gov.vn.evil.com/x", "https://fakegov.vn/x"])
    assert.equal(isPrimarySource(u), false, u);
  assert.equal(isStale({ source: "https://ifrs.org.evil.com/x", date: "2004" }, Y), true);
});

test("nguồn không phải URL hợp lệ hoặc không có năm thì không kết luận là nguồn gốc/cũ sai", () => {
  assert.equal(isPrimarySource("không-phải-url"), false);
  assert.equal(isStale({ source: "https://blog.example.com/x", date: "" }, Y), false);
  assert.equal(isStale({ source: "https://blog.example.com/x", date: "không rõ" }, Y), false);
});
