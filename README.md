# Niva Insurance knowledge base (portfolio demo)

A front-end-only rebuild of the knowledge-base interface Liat Inbar Reis designed and built,
shown for a **fictional** insurer ("ניבה ביטוח") with **dummy content**. No back end: roles,
edits, history and trash are kept in the browser (localStorage).

- Preview: `node serve.mjs` (or `start.cmd`) → http://localhost:5193
- Content: `tools/content.cjs` (topics, departments and 44 items)
- `tools/build.cjs <knowledge-base index.html>` regenerates `index.html` from the interface code
  and the demo content. It refuses to write if any source content or brand is left.
