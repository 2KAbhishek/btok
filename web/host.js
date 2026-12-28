const encoder = new TextEncoder();
const decoder = new TextDecoder();

let wasm = null;
let lastRecords = [];

const $ = (id) => document.getElementById(id);

async function initWasm() {
  const res = await fetch("./btok_core.wasm");
  const bytes = await res.arrayBuffer();
  const { instance } = await WebAssembly.instantiate(bytes, {});
  wasm = instance.exports;
  if (typeof wasm.__wasm_call_ctors === "function") wasm.__wasm_call_ctors();

  let badge = `${(bytes.byteLength / 1024).toFixed(1)} KB wasm`;
  if ("CompressionStream" in window) {
    const cs = new CompressionStream("gzip");
    const stream = new Blob([bytes]).stream().pipeThrough(cs);
    const gz = await new Response(stream).arrayBuffer();
    badge = `${(gz.byteLength / 1024).toFixed(1)} KB gzipped`;
  }
  $("wasm-badge").textContent = badge;
  runPaste();
}

function withWasmBytes(u8, fn) {
  const len = u8.length;
  if (len === 0) return fn(0, 0);
  const ptr = wasm.blood_alloc(len, 16) >>> 0;
  if (!ptr) throw new Error("Wasm allocation failed");
  new Uint8Array(wasm.memory.buffer, ptr, len).set(u8);
  try {
    return fn(ptr, len);
  } finally {
    wasm.blood_free(ptr, len);
  }
}

function analyzeFile(path, u8) {
  if (!wasm) return null;
  const pathBytes = encoder.encode(path);
  const outCap = Math.max(1024, pathBytes.length * 4 + 512);
  return withWasmBytes(pathBytes, (pPtr, pLen) =>
    withWasmBytes(u8, (dPtr, dLen) => {
      const oPtr = wasm.blood_alloc(outCap, 16) >>> 0;
      if (!oPtr) return null;
      try {
        const written = wasm.btok_analyze_file(pPtr, pLen, dPtr, dLen, oPtr, outCap) >>> 0;
        if (written === 0) return null;
        const view = new Uint8Array(wasm.memory.buffer, oPtr, written);
        return JSON.parse(decoder.decode(view));
      } finally {
        wasm.blood_free(oPtr, outCap);
      }
    })
  );
}

function parseTokenCount(raw) {
  const s = (raw || "").trim().replace(/_/g, "");
  if (!s) return null;
  const m = s.match(/^([0-9]+(?:\.[0-9]+)?)([kKmM]?)$/);
  if (!m) return null;
  const mult = m[2].toLowerCase() === "m" ? 1e6 : m[2].toLowerCase() === "k" ? 1e3 : 1;
  return Math.round(parseFloat(m[1]) * mult);
}

const fmtCompact = (n) =>
  n < 1000 ? `${n}` : n < 1e6 ? `${(n / 1000).toFixed(1)}k` : `${(n / 1e6).toFixed(1)}m`;

const fmtPct = (n, d) => (d > 0 ? `${((n / d) * 100).toFixed(1)}%` : "0.0%");

function toonQuote(s) {
  if (!s || /^\s|\s$/.test(s) || /^(true|false|null|-?\d+(\.\d+)?)$/.test(s) || /[,:"\\\[\]{}\r\n\t]/.test(s)) {
    return JSON.stringify(s);
  }
  return s;
}

function buildReport(records) {
  const ctx = parseTokenCount($("opt-ctx").value) || 200000;
  const budget = parseTokenCount($("opt-budget").value);
  const topN = Math.max(0, parseInt($("opt-top").value || "0", 10));

  const langMap = new Map();
  let files = 0, code = 0, comment = 0, blank = 0, tokens = 0;
  for (const r of records) {
    files += 1; code += r.code; comment += r.comment; blank += r.blank; tokens += r.tokens;
    const prev = langMap.get(r.lang) || { name: r.lang, files: 0, code: 0, comment: 0, blank: 0, tokens: 0 };
    prev.files += 1; prev.code += r.code; prev.comment += r.comment; prev.blank += r.blank; prev.tokens += r.tokens;
    langMap.set(r.lang, prev);
  }
  const langs = [...langMap.values()].sort((a, b) => b.tokens - a.tokens || a.name.localeCompare(b.name));
  const top_files = topN > 0 ? [...records].sort((a, b) => b.tokens - a.tokens).slice(0, topN) : [];
  return {
    mode: "~est",
    context_window: ctx,
    has_budget: budget !== null,
    budget: budget || 0,
    budget_passed: budget === null ? true : tokens <= budget,
    total_files: files,
    total_code: code,
    total_comment: comment,
    total_blank: blank,
    total_tokens: tokens,
    langs,
    top_files,
  };
}

function renderReport(rep, fmt) {
  if (fmt === "json") return JSON.stringify(rep, null, 2);
  if (fmt === "md") {
    const lines = [
      "| Language | Files | Code | Comment | Blank | Tokens (~est) | %Ctx |",
      "| :--- | ---: | ---: | ---: | ---: | ---: | ---: |",
      ...rep.langs.map((l) => `| ${l.name} | ${l.files} | ${l.code} | ${l.comment} | ${l.blank} | ${l.tokens} | ${fmtPct(l.tokens, rep.context_window)} |`),
      `| **Total** | **${rep.total_files}** | **${rep.total_code}** | **${rep.total_comment}** | **${rep.total_blank}** | **${rep.total_tokens}** | **${fmtPct(rep.total_tokens, rep.context_window)}** |`,
    ];
    if (rep.top_files.length) {
      lines.push("", "### Top token-heavy files", "", "| # | File | Tokens | Share | Tag |", "| ---: | :--- | ---: | ---: | :--- |");
      rep.top_files.forEach((f, i) => lines.push(`| ${i + 1} | \`${f.path}\` | ${f.tokens} | ${fmtPct(f.tokens, rep.total_tokens)} | ${f.is_lockfile ? "lockfile" : ""} |`));
    }
    return lines.join("\n");
  }
  if (fmt === "toon") {
    const lines = [
      `mode: ${toonQuote(rep.mode)}`,
      `context_window: ${rep.context_window}`,
      ...(rep.has_budget ? [`budget: ${rep.budget}`, `budget_passed: ${rep.budget_passed}`] : []),
      "totals:",
      `  files: ${rep.total_files}`,
      `  code: ${rep.total_code}`,
      `  comment: ${rep.total_comment}`,
      `  blank: ${rep.total_blank}`,
      `  tokens: ${rep.total_tokens}`,
      `langs[${rep.langs.length}]{name,files,code,comment,blank,tokens}:`,
      ...rep.langs.map((l) => `  ${toonQuote(l.name)},${l.files},${l.code},${l.comment},${l.blank},${l.tokens}`),
    ];
    return lines.join("\n");
  }
  const padR = (s, w) => s + " ".repeat(Math.max(0, w - s.length));
  const padL = (s, w) => " ".repeat(Math.max(0, w - s.length)) + s;
  const wL = Math.max(12, ...rep.langs.map((l) => l.name.length));
  const hdr = ` ${padR("Language", wL)}  ${padL("Files", 6)}  ${padL("Code", 8)}  ${padL("Comment", 8)}  ${padL("Blank", 7)}  ${padL("Tokens (~est)", 13)}  ${padL("%Ctx", 7)}`;
  const sep = " " + "─".repeat(hdr.length - 1);
  const rows = rep.langs.map(
    (l) => ` ${padR(l.name, wL)}  ${padL(`${l.files}`, 6)}  ${padL(fmtCompact(l.code), 8)}  ${padL(fmtCompact(l.comment), 8)}  ${padL(fmtCompact(l.blank), 7)}  ${padL(fmtCompact(l.tokens), 13)}  ${padL(fmtPct(l.tokens, rep.context_window), 7)}`
  );
  const tot = ` ${padR("Total", wL)}  ${padL(`${rep.total_files}`, 6)}  ${padL(fmtCompact(rep.total_code), 8)}  ${padL(fmtCompact(rep.total_comment), 8)}  ${padL(fmtCompact(rep.total_blank), 7)}  ${padL(fmtCompact(rep.total_tokens), 13)}  ${padL(fmtPct(rep.total_tokens, rep.context_window), 7)}`;
  const out = [hdr, sep, ...rows, sep, tot];
  if (rep.top_files.length) {
    out.push("", " Top token-heavy files:");
    rep.top_files.forEach((f, i) => {
      out.push(`   ${i + 1}. ${padR(f.path, 38)}  ${padL(fmtCompact(f.tokens), 8)} tok  (${fmtPct(f.tokens, rep.total_tokens)})${f.is_lockfile ? " [lockfile]" : ""}`);
    });
  }
  if (rep.has_budget) {
    out.push("", ` Budget check: ${fmtCompact(rep.total_tokens)} / ${fmtCompact(rep.budget)} ${rep.budget_passed ? "PASS" : "FAIL"}`);
  }
  return out.join("\n");
}

function updateView() {
  const rep = buildReport(lastRecords);
  const fmt = $("opt-format").value;
  $("output").textContent = renderReport(rep, fmt);
  const status = rep.has_budget
    ? `<span class="${rep.budget_passed ? "status-ok" : "status-fail"}">${rep.budget_passed ? "PASS" : "FAIL"} (${fmtCompact(rep.total_tokens)} / ${fmtCompact(rep.budget)})</span>`
    : `<span>${fmtCompact(rep.total_tokens)} tok (${fmtPct(rep.total_tokens, rep.context_window)} of ${fmtCompact(rep.context_window)})</span>`;
  $("summary-bar").innerHTML = `<span>${rep.total_files} file(s) · ${fmtCompact(rep.total_code)} code lines</span>${status}`;
}

function runPaste() {
  const name = $("paste-name").value.trim() || "snippet.txt";
  const rec = analyzeFile(name, encoder.encode($("paste-input").value));
  lastRecords = rec ? [rec] : [];
  updateView();
}

function isDefaultIgnored(path) {
  return /(^|\/)(\.git|node_modules|dist|build|target|\.next|\.cache)\//.test(path);
}

async function handleFileList(files) {
  const out = [];
  for (const f of files) {
    const rel = f.webkitRelativePath || f.name;
    if (isDefaultIgnored(rel)) continue;
    const buf = new Uint8Array(await f.arrayBuffer());
    const rec = analyzeFile(rel, buf);
    if (rec) out.push(rec);
  }
  lastRecords = out;
  updateView();
}

async function scanGitHub() {
  const raw = $("gh-url").value.trim();
  const m = raw.match(/github\.com\/([^/]+)\/([^/#?]+)/);
  if (!m) {
    $("output").textContent = "Please enter a valid GitHub repo URL like https://github.com/owner/repo";
    return;
  }
  const owner = m[1], repo = m[2].replace(/\.git$/, "");
  const pat = $("gh-pat").value.trim();
  const cap = Math.min(500, Math.max(1, parseInt($("gh-cap").value || "150", 10)));
  const headers = pat ? { Authorization: `Bearer ${pat}` } : {};

  const prog = $("gh-progress"), bar = $("gh-bar"), status = $("gh-status");
  prog.classList.remove("hidden");
  bar.style.width = "5%";
  status.textContent = `Fetching metadata for ${owner}/${repo}…`;

  const metaRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers });
  if (!metaRes.ok) {
    status.textContent = `GitHub API error ${metaRes.status} (check URL or rate limit)`;
    return;
  }
  const meta = await metaRes.json();
  const branch = meta.default_branch;

  const treeRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/trees/${branch}?recursive=1`, { headers });
  if (!treeRes.ok) {
    status.textContent = `Tree fetch failed (${treeRes.status})`;
    return;
  }
  const tree = await treeRes.json();
  const blobs = (tree.tree || [])
    .filter((e) => e.type === "blob" && !isDefaultIgnored(e.path) && (e.size || 0) < 512000)
    .slice(0, cap);

  const records = [];
  const batchSize = 8;
  for (let i = 0; i < blobs.length; i += batchSize) {
    const slice = blobs.slice(i, i + batchSize);
    await Promise.all(
      slice.map(async (b) => {
        try {
          const r = await fetch(`https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${b.path}`);
          if (!r.ok) return;
          const u8 = new Uint8Array(await r.arrayBuffer());
          const rec = analyzeFile(b.path, u8);
          if (rec) records.push(rec);
        } catch {}
      })
    );
    const done = Math.min(blobs.length, i + batchSize);
    bar.style.width = `${Math.round((done / Math.max(1, blobs.length)) * 100)}%`;
    status.textContent = `Scanned ${done}/${blobs.length} files (cap ${cap})`;
  }
  lastRecords = records;
  updateView();
}

document.querySelectorAll(".tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab, .panel").forEach((el) => el.classList.remove("active"));
    btn.classList.add("active");
    $(`panel-${btn.dataset.tab}`).classList.add("active");
  });
});

$("btn-paste-scan").addEventListener("click", runPaste);
$("btn-gh-scan").addEventListener("click", scanGitHub);
$("file-picker").addEventListener("change", (e) => handleFileList(e.target.files));
$("dir-picker").addEventListener("change", (e) => handleFileList(e.target.files));
["opt-ctx", "opt-budget", "opt-top", "opt-format"].forEach((id) => $(id).addEventListener("input", updateView));
$("btn-copy").addEventListener("click", async () => {
  await navigator.clipboard.writeText($("output").textContent);
  $("btn-copy").textContent = "Copied!";
  setTimeout(() => ($("btn-copy").textContent = "Copy output"), 1200);
});

const dz = $("dropzone");
dz.addEventListener("dragover", (e) => { e.preventDefault(); dz.classList.add("drag"); });
dz.addEventListener("dragleave", () => dz.classList.remove("drag"));
dz.addEventListener("drop", (e) => {
  e.preventDefault();
  dz.classList.remove("drag");
  if (e.dataTransfer?.files?.length) handleFileList(e.dataTransfer.files);
});

initWasm().catch((err) => {
  $("wasm-badge").textContent = "wasm load failed";
  $("output").textContent = String(err);
});
