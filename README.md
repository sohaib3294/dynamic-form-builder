# Dynamic Form Builder

A small, dependency-free web app for designing forms in the browser: add fields, reorder them, test the form in a live preview with real validation, and export the result as a JSON schema that a backend or another frontend can consume.

## Features

- **7 field types** — text, email, number, long text (textarea), dropdown (select), checkbox, and date
- **Field options** — label, placeholder, required flag, and dropdown options (one per line, duplicates removed)
- **Automatic machine names** — every label is slugified (`Full Name` → `full_name`) and kept unique (`email`, `email_2`, …), so the exported schema is ready to use as form keys
- **Reorder, duplicate, delete** — move fields up/down, clone a field, or remove it; the list is capped at 30 fields
- **Live preview with test submit** — fill the preview form and run the same validation a real submission would face: required checks, email format, numeric values, valid dates, dropdown membership, and required checkboxes, with per-field error messages
- **JSON schema export** — copy to clipboard or download as a `.json` file
- **Draft auto-save** — the form is stored in `localStorage` and restored on reload; stored data is sanitized before use, so corrupted or hand-edited storage cannot break the app
- **Sample form** — one click loads an "Internship Application" form to explore with
- **Safe rendering** — all user text is inserted with `textContent`/DOM APIs, never `innerHTML`, so a label like `<script>` is displayed, not executed

## Tech stack

- Vanilla HTML, CSS, and JavaScript — no frameworks, no build step
- Pure logic separated into `logic.js` (UMD-style: works in the browser and in Node)
- Node's built-in test runner for unit tests

## How to run

Open `index.html` in any modern browser, or serve the folder:

```bash
npx serve .
```

Run the tests:

```bash
node --test logic.test.js
```

## Project structure

| File | Purpose |
| --- | --- |
| `index.html` | Page structure: builder panel + preview/export panel |
| `style.css` | Responsive two-column layout, focus and error states |
| `logic.js` | Pure logic: slug/unique names, field validation, reorder/duplicate, submission validation, schema export, storage sanitizing |
| `script.js` | DOM wiring: rendering, events, `localStorage`, copy/download |
| `logic.test.js` | 10 unit tests for `logic.js` |

## Concepts learned

- Separating pure logic from DOM code so the same rules can be unit-tested in Node and reused in the browser
- Validating twice with one source of truth: field definitions when building, and submitted values when testing
- Defensive handling of persisted data (sanitize on load, never trust `localStorage`)
- Accessible forms: real `<label>` elements, `aria-live` status regions, `aria-invalid` on failed fields, visible focus outlines
- XSS-safe rendering by avoiding `innerHTML` for user-supplied text

## Author

Sohaib bin Naseer — Frontend Developer & Manual QA Tester, Lahore, Pakistan.
