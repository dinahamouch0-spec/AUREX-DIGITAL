import assert from "node:assert/strict";
import test from "node:test";
import { formatInquiry, parseInquiry, whatsappLink, type Field } from "../src/lib/inquiry.ts";

const good: Record<Field, string> = {
  name: "Test Person", business: "Example Ltd",
  type: "landing", budget: "250-500", details: "A page for a product launch in spring.",
};
const run = (over: Partial<Record<Field, unknown>> = {}) => {
  const d: Record<string, unknown> = { ...good, ...over };
  return parseInquiry((k) => d[k]);
};

test("accepts a complete inquiry, with or without a business", () => {
  assert.deepEqual(run().errors, {});
  assert.deepEqual(run({ business: "" }).errors, {});
});

test("reports every missing field", () => {
  const { errors } = parseInquiry(() => null);
  assert.deepEqual(Object.keys(errors).sort(), ["budget", "details", "name", "type"]);
});

test("rejects values outside the offered options", () => {
  assert.ok(run({ type: "admin" }).errors.type);
  assert.ok(run({ budget: "1e9" }).errors.budget);
});

test("enforces length limits", () => {
  assert.ok(run({ name: "x".repeat(81) }).errors.name);
  assert.ok(run({ details: "x".repeat(1501) }).errors.details);
});

test("strips control characters and ignores non-text values", () => {
  assert.equal(run({ name: "A\r\nBcc: x@y.z" }).values.name, "A Bcc: x@y.z");
  assert.equal(run({ details: "line one\r\nline two\u0000" }).values.details, "line one\nline two");
  assert.ok(run({ name: { evil: true } }).errors.name);
});

test("formats a readable brief", () => {
  const text = formatInquiry(run({ business: "" }).values);
  assert.match(text, /^Hello AUREX, I would like to start a project\.\n\nName: Test Person\nProject: Landing page\nBudget: \$250 to \$500\n\nA page/);
});

test("builds a WhatsApp link that survives special characters", () => {
  const v = run({ details: "Budget & scope? 100% #1\nSecond line" }).values;
  const url = new URL(whatsappLink("96100000000", v));
  assert.equal(url.origin + url.pathname, "https://wa.me/96100000000");
  assert.equal(url.searchParams.get("text"), formatInquiry(v));
});
