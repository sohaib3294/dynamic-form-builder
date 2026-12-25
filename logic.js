// Pure logic for Dynamic Form Builder — no DOM, so it can be unit-tested in Node.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.FormLogic = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var FIELD_TYPES = ["text", "email", "number", "textarea", "select", "checkbox", "date"];
  var MAX_FIELDS = 30;
  var MAX_LABEL = 80;

  function slugify(label) {
    var s = String(label || "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
    return s || "field";
  }

  // Make sure every field has a unique machine name (full_name, full_name_2, ...)
  function uniqueName(label, existingNames) {
    var base = slugify(label);
    var taken = {};
    (existingNames || []).forEach(function (n) { taken[n] = true; });
    if (!taken[base]) return base;
    var i = 2;
    while (taken[base + "_" + i]) i++;
    return base + "_" + i;
  }

  function parseOptions(text) {
    if (Array.isArray(text)) {
      return text.map(function (o) { return String(o).trim(); }).filter(Boolean);
    }
    return String(text || "")
      .split(/[\n,]/)
      .map(function (o) { return o.trim(); })
      .filter(Boolean)
      .filter(function (o, idx, arr) { return arr.indexOf(o) === idx; });
  }

  // Validate one field definition coming from the builder UI.
  function validateFieldDef(def, existingNames) {
    def = def || {};
    var label = String(def.label || "").trim().replace(/\s+/g, " ");
    if (!label) return { ok: false, error: "Field label is required." };
    if (label.length > MAX_LABEL) return { ok: false, error: "Label must be " + MAX_LABEL + " characters or less." };
    var type = String(def.type || "text");
    if (FIELD_TYPES.indexOf(type) === -1) return { ok: false, error: "Unknown field type: " + type };
    var options = type === "select" ? parseOptions(def.options) : [];
    if (type === "select" && options.length < 2) {
      return { ok: false, error: "A dropdown needs at least 2 options (one per line)." };
    }
    return {
      ok: true,
      field: {
        name: uniqueName(label, existingNames),
        label: label,
        type: type,
        placeholder: type === "checkbox" || type === "date" || type === "select" ? "" : String(def.placeholder || "").trim().slice(0, 80),
        required: Boolean(def.required),
        options: options,
      },
    };
  }

  function addField(fields, def) {
    fields = Array.isArray(fields) ? fields : [];
    if (fields.length >= MAX_FIELDS) return { ok: false, error: "Maximum " + MAX_FIELDS + " fields allowed." };
    var res = validateFieldDef(def, fields.map(function (f) { return f.name; }));
    if (!res.ok) return res;
    return { ok: true, fields: fields.concat([res.field]), field: res.field };
  }

  function moveField(fields, index, direction) {
    var list = (fields || []).slice();
    var target = index + direction;
    if (index < 0 || index >= list.length || target < 0 || target >= list.length) return list;
    var tmp = list[index];
    list[index] = list[target];
    list[target] = tmp;
    return list;
  }

  function duplicateField(fields, index) {
    var list = (fields || []).slice();
    if (index < 0 || index >= list.length || list.length >= MAX_FIELDS) return { ok: false, error: "Cannot duplicate this field.", fields: list };
    var src = list[index];
    var copy = JSON.parse(JSON.stringify(src));
    copy.label = src.label + " (copy)";
    copy.name = uniqueName(copy.label, list.map(function (f) { return f.name; }));
    list.splice(index + 1, 0, copy);
    return { ok: true, fields: list };
  }

  // Validate a filled-in preview submission against the field definitions.
  // Returns { ok, errors: {name: message}, values: cleaned values }
  function validateSubmission(fields, values) {
    values = values || {};
    var errors = {};
    var cleaned = {};
    (fields || []).forEach(function (f) {
      var raw = values[f.name];
      if (f.type === "checkbox") {
        cleaned[f.name] = Boolean(raw);
        if (f.required && !cleaned[f.name]) errors[f.name] = f.label + " must be checked.";
        return;
      }
      var v = raw === undefined || raw === null ? "" : String(raw).trim();
      cleaned[f.name] = v;
      if (!v) {
        if (f.required) errors[f.name] = f.label + " is required.";
        return;
      }
      if (f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) {
        errors[f.name] = f.label + " must be a valid email address.";
      } else if (f.type === "number" && !isFinite(Number(v))) {
        errors[f.name] = f.label + " must be a number.";
      } else if (f.type === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(v)) {
        errors[f.name] = f.label + " must be a valid date.";
      } else if (f.type === "select" && f.options.indexOf(v) === -1) {
        errors[f.name] = f.label + " must be one of the available options.";
      }
      if (f.type === "number" && v && isFinite(Number(v))) cleaned[f.name] = Number(v);
    });
    return { ok: Object.keys(errors).length === 0, errors: errors, values: cleaned };
  }

  // Exportable JSON schema of the built form.
  function toSchema(title, fields) {
    return {
      title: String(title || "Untitled form").trim() || "Untitled form",
      version: 1,
      fields: (fields || []).map(function (f) {
        var out = { name: f.name, label: f.label, type: f.type, required: Boolean(f.required) };
        if (f.placeholder) out.placeholder = f.placeholder;
        if (f.type === "select") out.options = f.options.slice();
        return out;
      }),
    };
  }

  // Sanitize anything loaded from localStorage / imported JSON.
  function sanitizeFields(raw) {
    if (!Array.isArray(raw)) return [];
    var names = [];
    var out = [];
    raw.slice(0, MAX_FIELDS).forEach(function (item) {
      if (!item || typeof item !== "object") return;
      var res = validateFieldDef(item, names);
      if (!res.ok) return;
      // Preserve a valid stored name if it is still unique.
      if (typeof item.name === "string" && /^[a-z][a-z0-9_]*$/.test(item.name) && names.indexOf(item.name) === -1) {
        res.field.name = item.name;
      }
      names.push(res.field.name);
      out.push(res.field);
    });
    return out;
  }

  return {
    FIELD_TYPES: FIELD_TYPES,
    MAX_FIELDS: MAX_FIELDS,
    slugify: slugify,
    uniqueName: uniqueName,
    parseOptions: parseOptions,
    validateFieldDef: validateFieldDef,
    addField: addField,
    moveField: moveField,
    duplicateField: duplicateField,
    validateSubmission: validateSubmission,
    toSchema: toSchema,
    sanitizeFields: sanitizeFields,
  };
});
