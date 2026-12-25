// UI wiring for Dynamic Form Builder. All user text is rendered with
// textContent / DOM APIs — never innerHTML — so labels cannot inject markup.
(function () {
  "use strict";
  var L = window.FormLogic;
  var STORAGE_KEY = "dynamic-form-builder-v1";

  var els = {};
  ["formTitle", "addForm", "fieldLabel", "fieldType", "fieldPlaceholder", "fieldOptions",
   "optionsRow", "placeholderRow", "fieldRequired", "addError", "fieldList", "fieldCount",
   "emptyNote", "sampleBtn", "clearBtn", "previewTitle", "previewForm", "previewEmpty",
   "testSubmitBtn", "submitResult", "schemaOut", "copyBtn", "downloadBtn", "exportStatus"
  ].forEach(function (id) { els[id] = document.getElementById(id); });

  var state = load() || { title: "", fields: [] };

  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      return { title: String(data.title || "").slice(0, 80), fields: L.sanitizeFields(data.fields) };
    } catch (e) {
      return null;
    }
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* storage full/blocked: keep working in memory */ }
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function render() {
    els.formTitle.value = state.title;
    els.previewTitle.textContent = state.title.trim() || "Untitled form";
    els.fieldCount.textContent = state.fields.length ? "(" + state.fields.length + ")" : "";
    els.emptyNote.hidden = state.fields.length > 0;
    renderFieldList();
    renderPreview();
    els.schemaOut.textContent = JSON.stringify(L.toSchema(state.title, state.fields), null, 2);
    save();
  }

  function renderFieldList() {
    els.fieldList.textContent = "";
    state.fields.forEach(function (f, i) {
      var li = el("li", "field-item");
      var info = el("div", "field-info");
      info.appendChild(el("strong", "", f.label + (f.required ? " *" : "")));
      info.appendChild(el("span", "muted", " " + f.type + " · " + f.name));
      li.appendChild(info);

      var actions = el("div", "field-actions");
      actions.appendChild(actionBtn("↑", "Move up", i === 0, function () {
        state.fields = L.moveField(state.fields, i, -1); render();
      }));
      actions.appendChild(actionBtn("↓", "Move down", i === state.fields.length - 1, function () {
        state.fields = L.moveField(state.fields, i, 1); render();
      }));
      actions.appendChild(actionBtn("Duplicate", "Duplicate field", false, function () {
        var r = L.duplicateField(state.fields, i);
        if (r.ok) { state.fields = r.fields; render(); }
      }));
      actions.appendChild(actionBtn("Delete", "Delete field", false, function () {
        state.fields.splice(i, 1); render();
      }));
      li.appendChild(actions);
      els.fieldList.appendChild(li);
    });
  }

  function actionBtn(label, title, disabled, onClick) {
    var b = el("button", "btn small", label);
    b.type = "button";
    b.title = title;
    b.disabled = Boolean(disabled);
    b.addEventListener("click", onClick);
    return b;
  }

  function renderPreview() {
    els.previewForm.textContent = "";
    els.previewEmpty.hidden = state.fields.length > 0;
    els.testSubmitBtn.hidden = state.fields.length === 0;
    els.submitResult.hidden = true;

    state.fields.forEach(function (f) {
      var wrap = el("div", "preview-field");
      var id = "preview-" + f.name;
      var label = el("label", "field-label", f.label + (f.required ? " *" : ""));
      label.htmlFor = id;
      wrap.appendChild(label);

      var input;
      if (f.type === "textarea") {
        input = el("textarea");
        input.rows = 3;
      } else if (f.type === "select") {
        input = el("select");
        var blank = el("option", "", "Select…");
        blank.value = "";
        input.appendChild(blank);
        f.options.forEach(function (opt) {
          var o = el("option", "", opt);
          o.value = opt;
          input.appendChild(o);
        });
      } else {
        input = el("input");
        input.type = f.type;
      }
      input.id = id;
      input.name = f.name;
      if (f.placeholder) input.placeholder = f.placeholder;
      wrap.appendChild(input);
      wrap.appendChild(el("p", "error field-error"));
      els.previewForm.appendChild(wrap);
    });
  }

  function syncTypeRows() {
    var type = els.fieldType.value;
    els.optionsRow.hidden = type !== "select";
    els.placeholderRow.hidden = type === "select" || type === "checkbox" || type === "date";
  }

  els.fieldType.addEventListener("change", syncTypeRows);
  els.formTitle.addEventListener("input", function () {
    state.title = els.formTitle.value;
    els.previewTitle.textContent = state.title.trim() || "Untitled form";
    els.schemaOut.textContent = JSON.stringify(L.toSchema(state.title, state.fields), null, 2);
    save();
  });

  els.addForm.addEventListener("submit", function (event) {
    event.preventDefault();
    var result = L.addField(state.fields, {
      label: els.fieldLabel.value,
      type: els.fieldType.value,
      placeholder: els.fieldPlaceholder.value,
      options: els.fieldOptions.value,
      required: els.fieldRequired.checked,
    });
    if (!result.ok) {
      els.addError.textContent = result.error;
      els.addError.hidden = false;
      return;
    }
    els.addError.hidden = true;
    state.fields = result.fields;
    els.fieldLabel.value = "";
    els.fieldPlaceholder.value = "";
    els.fieldOptions.value = "";
    els.fieldRequired.checked = false;
    els.fieldLabel.focus();
    render();
  });

  els.testSubmitBtn.addEventListener("click", function () {
    var values = {};
    state.fields.forEach(function (f) {
      var input = document.getElementById("preview-" + f.name);
      values[f.name] = f.type === "checkbox" ? input.checked : input.value;
    });
    var result = L.validateSubmission(state.fields, values);

    state.fields.forEach(function (f) {
      var input = document.getElementById("preview-" + f.name);
      var errorNode = input.parentNode.querySelector(".field-error");
      errorNode.textContent = result.errors[f.name] || "";
      input.setAttribute("aria-invalid", result.errors[f.name] ? "true" : "false");
    });

    els.submitResult.hidden = false;
    els.submitResult.textContent = result.ok
      ? "Validation passed. Submitted values:\n" + JSON.stringify(result.values, null, 2)
      : "Validation failed — fix the highlighted fields and try again.";
  });

  els.sampleBtn.addEventListener("click", function () {
    if (state.fields.length && !window.confirm("Replace the current form with the sample form?")) return;
    var sample = [
      { label: "Full Name", type: "text", required: true, placeholder: "Your full name" },
      { label: "Email", type: "email", required: true, placeholder: "you@example.com" },
      { label: "City", type: "select", required: true, options: "Lahore\nKarachi\nIslamabad\nOther" },
      { label: "Years of Experience", type: "number", required: false },
      { label: "Available From", type: "date", required: false },
      { label: "Cover Note", type: "textarea", required: false, placeholder: "Tell us about yourself" },
      { label: "I agree to the terms", type: "checkbox", required: true },
    ];
    var fields = [];
    sample.forEach(function (def) {
      var r = L.addField(fields, def);
      if (r.ok) fields = r.fields;
    });
    state = { title: "Internship Application", fields: fields };
    render();
  });

  els.clearBtn.addEventListener("click", function () {
    if (!state.fields.length && !state.title) return;
    if (!window.confirm("Clear the whole form? This cannot be undone.")) return;
    state = { title: "", fields: [] };
    render();
  });

  els.copyBtn.addEventListener("click", function () {
    var text = els.schemaOut.textContent;
    function done(msg) { els.exportStatus.textContent = msg; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () { done("JSON schema copied to clipboard."); },
        function () { done("Copy failed — select the JSON above and copy it manually."); }
      );
    } else {
      done("Clipboard is not available here — select the JSON above and copy it manually.");
    }
  });

  els.downloadBtn.addEventListener("click", function () {
    var blob = new Blob([els.schemaOut.textContent], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = L.slugify(state.title || "form") + "-schema.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    els.exportStatus.textContent = "Schema downloaded.";
  });

  syncTypeRows();
  render();
})();
