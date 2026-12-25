// Node tests for logic.js — run with: node --test logic.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const L = require("./logic.js");

test("slugify turns labels into machine names", () => {
  assert.equal(L.slugify("Full Name"), "full_name");
  assert.equal(L.slugify("  Email (work)! "), "email_work");
  assert.equal(L.slugify("!!!"), "field");
});

test("uniqueName avoids collisions", () => {
  assert.equal(L.uniqueName("Email", ["email"]), "email_2");
  assert.equal(L.uniqueName("Email", ["email", "email_2"]), "email_3");
  assert.equal(L.uniqueName("Phone", ["email"]), "phone");
});

test("validateFieldDef rejects blank label and unknown type", () => {
  assert.equal(L.validateFieldDef({ label: "  ", type: "text" }).ok, false);
  assert.equal(L.validateFieldDef({ label: "X", type: "file" }).ok, false);
});

test("select fields need at least 2 unique options", () => {
  assert.equal(L.validateFieldDef({ label: "City", type: "select", options: "Lahore" }).ok, false);
  const ok = L.validateFieldDef({ label: "City", type: "select", options: "Lahore\nKarachi\nLahore" });
  assert.equal(ok.ok, true);
  assert.deepEqual(ok.field.options, ["Lahore", "Karachi"]);
});

test("addField appends with a unique name and enforces the cap", () => {
  let r = L.addField([], { label: "Email", type: "email", required: true });
  assert.equal(r.ok, true);
  r = L.addField(r.fields, { label: "Email", type: "email" });
  assert.equal(r.field.name, "email_2");
  const full = Array.from({ length: L.MAX_FIELDS }, (_, i) => ({ name: "f" + i, label: "F" + i, type: "text", required: false, options: [] }));
  assert.equal(L.addField(full, { label: "One more", type: "text" }).ok, false);
});

test("moveField reorders and ignores out-of-range moves", () => {
  const fields = [{ name: "a" }, { name: "b" }, { name: "c" }];
  assert.deepEqual(L.moveField(fields, 0, 1).map(f => f.name), ["b", "a", "c"]);
  assert.deepEqual(L.moveField(fields, 0, -1).map(f => f.name), ["a", "b", "c"]);
  assert.deepEqual(L.moveField(fields, 2, 1).map(f => f.name), ["a", "b", "c"]);
});

test("duplicateField copies with a new unique name", () => {
  const fields = [{ name: "email", label: "Email", type: "email", required: true, placeholder: "", options: [] }];
  const r = L.duplicateField(fields, 0);
  assert.equal(r.ok, true);
  assert.equal(r.fields.length, 2);
  assert.equal(r.fields[1].label, "Email (copy)");
  assert.notEqual(r.fields[1].name, "email");
});

test("validateSubmission enforces required, email, number, date and select rules", () => {
  const fields = [
    { name: "full_name", label: "Full Name", type: "text", required: true, options: [] },
    { name: "email", label: "Email", type: "email", required: true, options: [] },
    { name: "age", label: "Age", type: "number", required: false, options: [] },
    { name: "city", label: "City", type: "select", required: true, options: ["Lahore", "Karachi"] },
    { name: "agree", label: "Agree", type: "checkbox", required: true, options: [] },
  ];
  const bad = L.validateSubmission(fields, { full_name: " ", email: "not-an-email", age: "abc", city: "Multan", agree: false });
  assert.equal(bad.ok, false);
  assert.deepEqual(Object.keys(bad.errors).sort(), ["age", "agree", "city", "email", "full_name"]);

  const good = L.validateSubmission(fields, { full_name: " Sohaib ", email: "a@b.com", age: "21", city: "Lahore", agree: true });
  assert.equal(good.ok, true);
  assert.equal(good.values.full_name, "Sohaib");
  assert.equal(good.values.age, 21);
});

test("toSchema exports a clean JSON schema", () => {
  const schema = L.toSchema("  Signup ", [
    { name: "email", label: "Email", type: "email", required: true, placeholder: "you@mail.com", options: [] },
    { name: "city", label: "City", type: "select", required: false, placeholder: "", options: ["Lahore"] },
  ]);
  assert.equal(schema.title, "Signup");
  assert.deepEqual(schema.fields[0], { name: "email", label: "Email", type: "email", required: true, placeholder: "you@mail.com" });
  assert.deepEqual(schema.fields[1].options, ["Lahore"]);
});

test("sanitizeFields drops junk and keeps valid stored names", () => {
  const out = L.sanitizeFields([
    { name: "email", label: "Email", type: "email", required: true },
    { label: "", type: "text" },
    "garbage",
    { name: "email", label: "Backup Email", type: "email" },
    null,
  ]);
  assert.equal(out.length, 2);
  assert.equal(out[0].name, "email");
  assert.notEqual(out[1].name, "email");
  assert.deepEqual(L.sanitizeFields("nope"), []);
});
