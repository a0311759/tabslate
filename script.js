
// Storage Config: 1 MB max session limit
const SESSION_KEY = "tabslate_session_v1";
const MAX_SESSION_BYTES = 1 * 1024 * 1024; // 1,048,576 bytes
const MAX_SINGLE_FILE_BYTES = 1 * 1024 * 1024; // 1 MB per file

const editor = document.getElementById("editor");
const editorStack = document.getElementById("editorStack");
const highlightLayer = document.getElementById("highlightLayer");
const highlightCode = document.getElementById("highlightCode");
const gutter = document.getElementById("gutter");
const stats = document.getElementById("stats");
const toast = document.getElementById("toast");
const findBar = document.getElementById("findBar");
const findInput = document.getElementById("findInput");
const replaceInput = document.getElementById("replaceInput");
const fileNameEl = document.getElementById("fileName");
const fileDrawer = document.getElementById("fileDrawer");
const fileListEl = document.getElementById("fileList");
const toggleFilesBtn = document.getElementById("toggleFilesBtn");
const quotaText = document.getElementById("quotaText");
const quotaFill = document.getElementById("quotaFill");
const vCtrlBtn = document.getElementById("vCtrl");
const keybar = document.getElementById("keybar");
const keybarScrollbar = document.getElementById("keybarScrollbar");
const keybarTrack = document.getElementById("keybarTrack");
const keybarThumb = document.getElementById("keybarThumb");
const modalOverlay = document.getElementById("modalOverlay");
const modalTitle = document.getElementById("modalTitle");
const modalMsg = document.getElementById("modalMsg");
const modalInputWrap = document.getElementById("modalInputWrap");
const modalInput = document.getElementById("modalInput");
const modalError = document.getElementById("modalError");
const modalCancelBtn = document.getElementById("modalCancelBtn");
const modalConfirmBtn = document.getElementById("modalConfirmBtn");
const acPopup = document.getElementById("acPopup");
const issuesBar = document.getElementById("issuesBar");
const snippetsBtn = document.getElementById("snippetsBtn");
const snippetsDrawer = document.getElementById("snippetsDrawer");
const snippetsEditor = document.getElementById("snippetsEditor");
const snippetsSourceLabel = document.getElementById("snippetsSourceLabel");
const uploadSnippetsFile = document.getElementById("uploadSnippetsFile");
const saveSnippetsBtn = document.getElementById("saveSnippetsBtn");
const resetSnippetsBtn = document.getElementById("resetSnippetsBtn");
const viewPrefsBtn = document.getElementById("viewPrefsBtn");
const viewBar = document.getElementById("viewBar");
const themeToggleBtn = document.getElementById("themeToggleBtn");
const fontDecBtn = document.getElementById("fontDecBtn");
const fontIncBtn = document.getElementById("fontIncBtn");
const fontSizeVal = document.getElementById("fontSizeVal");
const wordWrapBtn = document.getElementById("wordWrapBtn");


// View Preferences (Theme, Font Size, Word Wrap) backed by sessionStorage
const PREFS_SESSION_KEY = "tabslate_prefs_v1";
const MIN_FONT_SIZE = 11;
const MAX_FONT_SIZE = 24;
let viewPrefs = {
  theme: "dark",
  fontSize: 14,
  wordWrap: false
};

function getCurrentLineHeight() {
  return Math.max(18, Math.round(viewPrefs.fontSize * 1.55));
}

function applyViewPrefs(save = true) {
  const isLight = viewPrefs.theme === "light";
  document.body.classList.toggle("light-theme", isLight);
  if (themeToggleBtn) {
    themeToggleBtn.textContent = isLight ? "Dark" : "Light";
  }

  const lh = getCurrentLineHeight();
  document.documentElement.style.setProperty("--editor-font-size", `${viewPrefs.fontSize}px`);
  document.documentElement.style.setProperty("--editor-line-height", `${lh}px`);
  if (fontSizeVal) {
    fontSizeVal.textContent = `${viewPrefs.fontSize}px`;
  }

  document.body.classList.toggle("word-wrap", Boolean(viewPrefs.wordWrap));
  if (wordWrapBtn) {
    wordWrapBtn.textContent = viewPrefs.wordWrap ? "On" : "Off";
    wordWrapBtn.classList.toggle("btn-primary", Boolean(viewPrefs.wordWrap));
  }

  if (save) {
    try {
      sessionStorage.setItem(PREFS_SESSION_KEY, JSON.stringify(viewPrefs));
    } catch (_) {}
  }

  lastRenderedSig = "";
  scheduleGutterRender(true);
  scheduleHighlight(true);
}

function initViewPrefs() {
  try {
    const raw = sessionStorage.getItem(PREFS_SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        if (parsed.theme === "light" || parsed.theme === "dark") {
          viewPrefs.theme = parsed.theme;
        }
        if (typeof parsed.fontSize === "number" && parsed.fontSize >= MIN_FONT_SIZE && parsed.fontSize <= MAX_FONT_SIZE) {
          viewPrefs.fontSize = Math.round(parsed.fontSize);
        }
        if (typeof parsed.wordWrap === "boolean") {
          viewPrefs.wordWrap = parsed.wordWrap;
        }
      }
    }
  } catch (_) {}
  applyViewPrefs(false);
}

if (viewPrefsBtn && viewBar) {
  viewPrefsBtn.addEventListener("click", () => {
    viewBar.classList.toggle("open");
  });
}

if (themeToggleBtn) {
  themeToggleBtn.addEventListener("click", () => {
    viewPrefs.theme = viewPrefs.theme === "dark" ? "light" : "dark";
    applyViewPrefs(true);
    notify(`${viewPrefs.theme === "light" ? "Light" : "Dark"} theme`);
  });
}

if (fontDecBtn) {
  fontDecBtn.addEventListener("click", () => {
    if (viewPrefs.fontSize <= MIN_FONT_SIZE) return;
    viewPrefs.fontSize -= 1;
    applyViewPrefs(true);
    notify(`Font size ${viewPrefs.fontSize}px`);
  });
}

if (fontIncBtn) {
  fontIncBtn.addEventListener("click", () => {
    if (viewPrefs.fontSize >= MAX_FONT_SIZE) return;
    viewPrefs.fontSize += 1;
    applyViewPrefs(true);
    notify(`Font size ${viewPrefs.fontSize}px`);
  });
}

if (wordWrapBtn) {
  wordWrapBtn.addEventListener("click", () => {
    viewPrefs.wordWrap = !viewPrefs.wordWrap;
    applyViewPrefs(true);
    notify(`Word wrap ${viewPrefs.wordWrap ? "on" : "off"}`);
  });
}

// In-memory state backed strictly by sessionStorage
let store = { activeId: null, files: [] };
let ctrlState = 0; // 0 = off, 1 = armed, 2 = locked
let lastCtrlTap = 0;

// Lightweight Undo/Redo capped at 40 steps to save RAM on entry-grade devices
const undoStack = [];
const redoStack = [];
let restoring = false;

// Syntax Highlighting Scheduler
let highlightRaf = null;
let lastHighlightKey = "";

function getEffectiveLang() {
  const active = getActiveFile();
  const name = (active && active.name) || "";
  return window.TabSlateHighlighter
    ? window.TabSlateHighlighter.detectLanguage(name)
    : "plain";
}

function renderHighlight(force = false) {
  if (!editorStack || !highlightLayer || !highlightCode) return;

  const hl = window.TabSlateHighlighter;
  const text = editor.value;
  const lang = getEffectiveLang();

  if (!hl || !text || lang === "plain" || text.length > hl.MAX_HIGHLIGHT_CHARS) {
    editorStack.classList.remove("hl-active");
    highlightCode.textContent = "";
    lastHighlightKey = "";
    return;
  }

  const key = lang + ":" + text.length + ":" + text;
  if (!force && key === lastHighlightKey && editorStack.classList.contains("hl-active")) {
    highlightLayer.scrollTop = editor.scrollTop;
    highlightLayer.scrollLeft = editor.scrollLeft;
    return;
  }

  try {
    highlightCode.innerHTML = hl.highlight(text, lang);
    editorStack.classList.add("hl-active");
    lastHighlightKey = key;
    highlightLayer.scrollTop = editor.scrollTop;
    highlightLayer.scrollLeft = editor.scrollLeft;
  } catch (_) {
    editorStack.classList.remove("hl-active");
    highlightCode.textContent = "";
    lastHighlightKey = "";
  }
}

function scheduleHighlight(force = false) {
  if (highlightRaf) cancelAnimationFrame(highlightRaf);
  highlightRaf = requestAnimationFrame(() => renderHighlight(force));
}

function getByteLength(str) {
  return new TextEncoder().encode(str || "").length;
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

let toastTimer;
function notify(msg, isWarn = false) {
  toast.textContent = msg;
  toast.style.color = isWarn ? "#f87171" : "#60a5fa";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.textContent = ""; }, 2200);
}

// Reusable Overlay Modal (replaces all native alert/prompt/confirm dialogs)
let modalState = null;

function isModalOpen() {
  return modalOverlay && modalOverlay.classList.contains("open");
}

function closeOverlayModal(refocusEditor = true) {
  if (!modalOverlay) return;
  modalOverlay.classList.remove("open");
  modalOverlay.setAttribute("aria-hidden", "true");
  modalError.textContent = "";
  modalError.classList.remove("show");
  modalState = null;
  if (refocusEditor) editor.focus();
}

function openOverlayModal({
  title = "",
  message = "",
  showInput = false,
  defaultValue = "",
  placeholder = "",
  confirmText = "OK",
  confirmDanger = false,
  cancelText = "Cancel",
  showCancel = true,
  validate = null,
  onConfirm = null
}) {
  modalTitle.textContent = title;
  modalMsg.textContent = message;
  modalInputWrap.classList.toggle("hidden", !showInput);
  modalError.textContent = "";
  modalError.classList.remove("show");
  modalConfirmBtn.textContent = confirmText;
  modalConfirmBtn.classList.toggle("btn-danger", Boolean(confirmDanger));
  modalConfirmBtn.classList.toggle("btn-primary", !confirmDanger);
  modalCancelBtn.textContent = cancelText;
  modalCancelBtn.classList.toggle("hidden", !showCancel);

  modalState = { showInput, validate, onConfirm };
  modalOverlay.classList.add("open");
  modalOverlay.setAttribute("aria-hidden", "false");

  if (showInput) {
    modalInput.value = defaultValue;
    modalInput.placeholder = placeholder;
    requestAnimationFrame(() => {
      modalInput.focus();
      const dot = defaultValue.lastIndexOf(".");
      if (dot > 0) modalInput.setSelectionRange(0, dot);
      else modalInput.select();
    });
  } else {
    requestAnimationFrame(() => modalConfirmBtn.focus());
  }
}

function showAlertOverlay(title, message) {
  openOverlayModal({
    title,
    message,
    showInput: false,
    showCancel: false,
    confirmText: "OK"
  });
}

function validateFileNameWithExt(raw) {
  const name = raw.trim();
  if (!name) return "Please enter a file name.";
  if (/[\\/:*?"<>|]/.test(name)) return "File name contains invalid characters.";
  const dot = name.lastIndexOf(".");
  if (dot <= 0 || dot === name.length - 1) {
    return "Include a file extension (e.g. main.py, app.js, notes.txt).";
  }
  return "";
}

function submitOverlayModal() {
  if (!modalState) return;
  const val = modalState.showInput ? modalInput.value.trim() : "";
  if (modalState.showInput && modalState.validate) {
    const err = modalState.validate(val);
    if (err) {
      modalError.textContent = err;
      modalError.classList.add("show");
      modalInput.focus();
      return;
    }
  }
  const cb = modalState.onConfirm;
  closeOverlayModal(true);
  if (cb) cb(val);
}

modalConfirmBtn.addEventListener("click", submitOverlayModal);
modalCancelBtn.addEventListener("click", () => closeOverlayModal(true));
modalOverlay.addEventListener("click", (e) => {
  if (e.target === modalOverlay) closeOverlayModal(true);
});
modalInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    submitOverlayModal();
  } else if (e.key === "Escape") {
    e.preventDefault();
    closeOverlayModal(true);
  }
});
modalInput.addEventListener("input", () => {
  if (modalError.classList.contains("show")) {
    modalError.textContent = "";
    modalError.classList.remove("show");
  }
});

function openNewFileModal() {
  openOverlayModal({
    title: "New File",
    message: "Enter a file name with extension (e.g. index.html, app.js, main.py):",
    showInput: true,
    defaultValue: `untitled_${store.files.length + 1}.txt`,
    placeholder: "filename.ext",
    confirmText: "Create",
    validate: validateFileNameWithExt,
    onConfirm: (fileName) => {
      const tpl = window.TabSlateAutocomplete
        ? window.TabSlateAutocomplete.getBoilerplate(fileName)
        : "";
      createNewFile(fileName, tpl);
    }
  });
}


// Autocomplete, VS Code Tabstops & Emmet Controller
let acState = { open: false, start: 0, end: 0, items: [], index: 0, navigated: false };
let snippetSession = null; // { stops: [{start, end}, ...], prevLen, anchor }

function clearSnippetSession() {
  snippetSession = null;
}

function syncSnippetSessionOnEdit() {
  if (!snippetSession) return;
  const curLen = editor.value.length;
  const delta = curLen - snippetSession.prevLen;
  snippetSession.prevLen = curLen;
  if (delta !== 0) {
    for (const st of snippetSession.stops) {
      if (st.start >= snippetSession.anchor) {
        st.start = Math.max(0, st.start + delta);
        st.end = Math.max(st.start, st.end + delta);
      }
    }
  }
}

function jumpNextTabstop() {
  if (!snippetSession || !snippetSession.stops.length) {
    clearSnippetSession();
    return false;
  }
  const next = snippetSession.stops.shift();
  const maxLen = editor.value.length;
  const start = Math.max(0, Math.min(next.start, maxLen));
  const end = Math.max(start, Math.min(next.end, maxLen));
  editor.focus();
  editor.setSelectionRange(start, end);
  snippetSession.anchor = start;
  snippetSession.prevLen = maxLen;
  if (!snippetSession.stops.length) {
    clearSnippetSession();
  }
  scheduleGutterRender();
  return true;
}

function getLineIndentAt(text, pos) {
  const lineStart = text.lastIndexOf("\n", Math.max(0, pos - 1)) + 1;
  const linePart = text.slice(lineStart, pos);
  const m = linePart.match(/^[ \t]*/);
  return m ? m[0] : "";
}

function insertTemplateRange(startPos, endPos, template) {
  const val = editor.value;
  const baseIndent = getLineIndentAt(val, startPos);
  const parsed =
    window.TabSlateAutocomplete &&
    typeof window.TabSlateAutocomplete.parseSnippetTemplate === "function"
      ? window.TabSlateAutocomplete.parseSnippetTemplate(template, baseIndent)
      : { text: template, stops: [{ start: template.length, end: template.length }] };

  const nextVal = val.slice(0, startPos) + parsed.text + val.slice(endPos);
  editor.value = nextVal;

  const absStops = parsed.stops.map((st) => ({
    start: startPos + st.start,
    end: startPos + st.end
  }));

  const first = absStops.shift() || {
    start: startPos + parsed.text.length,
    end: startPos + parsed.text.length
  };

  editor.focus();
  editor.setSelectionRange(first.start, first.end);

  if (absStops.length) {
    snippetSession = {
      stops: absStops,
      prevLen: nextVal.length,
      anchor: first.start
    };
  } else {
    clearSnippetSession();
  }

  hideAutocomplete();
  recordHistory(editor.value);
  syncActiveContent(editor.value);
  refreshIssues();
  scheduleGutterRender(true);
  scheduleHighlight(true);
}

function hideAutocomplete() {
  acState.open = false;
  acState.items = [];
  acState.index = 0;
  acState.navigated = false;
  if (acPopup) {
    acPopup.classList.remove("open");
    acPopup.innerHTML = "";
  }
}

function applyAutocomplete(idx = acState.index) {
  if (!acState.open || !acState.items.length) return false;
  const entry = acState.items[idx] || acState.items[0];
  const insertText = typeof entry === "string" ? entry : entry.insertText;
  const start = entry && typeof entry.start === "number" ? entry.start : acState.start;
  const end = entry && typeof entry.end === "number" ? entry.end : acState.end;
  insertTemplateRange(start, end, insertText);
  return true;
}

function handleSmartTab() {
  // 1. Accept active autocomplete / Emmet suggestion
  if (acState.open && acState.items.length) {
    return applyAutocomplete(acState.index);
  }

  // 2. Try direct HTML Emmet or exact snippet expansion (e.g. !, h, ul>li*3, pri)
  if (
    editor.selectionStart === editor.selectionEnd &&
    window.TabSlateAutocomplete &&
    typeof window.TabSlateAutocomplete.tryExpandTab === "function"
  ) {
    const active = getActiveFile();
    const fileName = (active && active.name) || (fileNameEl && fileNameEl.textContent) || "";
    const hit = window.TabSlateAutocomplete.tryExpandTab(
      editor.value,
      editor.selectionStart || 0,
      fileName
    );
    if (hit) {
      insertTemplateRange(hit.start, hit.end, hit.template);
      return true;
    }
  }

  // 3. Jump to next snippet placeholder / final $0 tabstop
  if (snippetSession && snippetSession.stops.length) {
    return jumpNextTabstop();
  }

  // 4. Fallback: standard 2-space indent
  insertTab();
  return true;
}

function handleSmartEnter() {
  const s = editor.selectionStart || 0;
  const e = editor.selectionEnd || 0;
  const val = editor.value;
  const indent = getLineIndentAt(val, s);
  const prevCh = val[s - 1] || "";
  const nextCh = val[e] || "";

  // Between matching brackets: {|} or [|] or (|)
  const isBracketSplit =
    (prevCh === "{" && nextCh === "}") ||
    (prevCh === "[" && nextCh === "]") ||
    (prevCh === "(" && nextCh === ")");

  // Between HTML tags: >|</tag>
  const isTagSplit = prevCh === ">" && val.slice(e, e + 2) === "</";

  let insertStr;
  let caretOffset;

  if (isBracketSplit || isTagSplit) {
    insertStr = "\n" + indent + "  \n" + indent;
    caretOffset = s + 1 + indent.length + 2;
  } else {
    const lineStart = val.lastIndexOf("\n", Math.max(0, s - 1)) + 1;
    const beforeTrim = val.slice(lineStart, s).trimEnd();
    const extraIndent =
      beforeTrim.endsWith("{") ||
      beforeTrim.endsWith("[") ||
      beforeTrim.endsWith("(") ||
      beforeTrim.endsWith(":")
        ? "  "
        : "";
    insertStr = "\n" + indent + extraIndent;
    caretOffset = s + insertStr.length;
  }

  editor.value = val.slice(0, s) + insertStr + val.slice(e);
  editor.setSelectionRange(caretOffset, caretOffset);
  hideAutocomplete();
  syncSnippetSessionOnEdit();
  recordHistory(editor.value);
  syncActiveContent(editor.value);
  refreshIssues();
  scheduleGutterRender(true);
  scheduleHighlight(true);
}

function handleSmartBackspace() {
  const s = editor.selectionStart || 0;
  const e = editor.selectionEnd || 0;
  if (s !== e || s <= 0) return false;
  const val = editor.value;
  const prevCh = val[s - 1];
  const nextCh = val[s];
  const emptyPairs = { "(": ")", "[": "]", "{": "}", '"': '"', "'": "'", "`": "`" };
  if (emptyPairs[prevCh] && emptyPairs[prevCh] === nextCh) {
    editor.value = val.slice(0, s - 1) + val.slice(s + 1);
    editor.setSelectionRange(s - 1, s - 1);
    syncSnippetSessionOnEdit();
    recordHistory(editor.value);
    syncActiveContent(editor.value);
    refreshIssues();
    scheduleGutterRender(true);
    scheduleHighlight(true);
    updateAutocomplete();
    return true;
  }
  return false;
}

function renderAutocompletePopup() {
  if (!acPopup) return;
  acPopup.innerHTML = "";
  for (let i = 0; i < acState.items.length; i++) {
    const entry = acState.items[i];
    const label = typeof entry === "string" ? entry : entry.label;
    const isSnippet = Boolean(entry && entry.isSnippet);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className =
      "ac-item" +
      (isSnippet ? " snippet" : "") +
      (i === acState.index ? " selected" : "");
    btn.setAttribute("role", "option");
    btn.setAttribute("aria-selected", i === acState.index ? "true" : "false");
    btn.textContent = label;
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      editor.focus();
      applyAutocomplete(i);
    });
    acPopup.appendChild(btn);
  }
  acPopup.classList.add("open");
}

function updateAutocomplete() {
  if (!acPopup || !window.TabSlateAutocomplete || isModalOpen()) {
    hideAutocomplete();
    return;
  }
  if (editor.selectionStart !== editor.selectionEnd) {
    hideAutocomplete();
    return;
  }
  const active = getActiveFile();
  const fileName = (active && active.name) || fileNameEl.textContent || "";
  const res = window.TabSlateAutocomplete.getSuggestions(
    editor.value,
    editor.selectionStart || 0,
    fileName
  );
  if (!res.items.length) {
    hideAutocomplete();
    return;
  }
  acState = {
    open: true,
    start: res.start,
    end: res.end,
    items: res.items,
    index: 0,
    navigated: false
  };
  renderAutocompletePopup();
}


// Bracket & Indentation Issue Highlighting Controller
let issueLinesSet = new Set();
let lastIssueSourceKey = "";

function refreshIssues() {
  if (!issuesBar || !window.TabSlateAutocomplete || typeof window.TabSlateAutocomplete.analyzeIssues !== "function") {
    return;
  }
  const active = getActiveFile();
  const fileName = (active && active.name) || (fileNameEl && fileNameEl.textContent) || "";
  const text = editor.value;
  const key = fileName + ":" + text.length + ":" + text;
  if (key === lastIssueSourceKey) return;
  lastIssueSourceKey = key;

  const list = window.TabSlateAutocomplete.analyzeIssues(text, fileName);
  issueLinesSet = new Set(list.map(item => item.line));

  if (!list.length) {
    issuesBar.classList.remove("open");
    issuesBar.innerHTML = "";
    return;
  }

  issuesBar.innerHTML = "";
  for (const item of list) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "issue-chip";
    chip.title = item.message;
    chip.textContent = item.message;
    chip.addEventListener("click", () => {
      jumpToLine(item.line);
    });
    issuesBar.appendChild(chip);
  }
  issuesBar.classList.add("open");
}

function jumpToLine(targetLine) {
  const lines = editor.value.split("\n");
  const clampedLine = Math.max(1, Math.min(targetLine, lines.length));
  let offset = 0;
  for (let i = 0; i < clampedLine - 1; i++) {
    offset += lines[i].length + 1;
  }
  editor.focus();
  editor.setSelectionRange(offset, offset);
  const lineHeight = getCurrentLineHeight();
  editor.scrollTop = Math.max(0, (clampedLine - 3) * lineHeight);
  gutter.scrollTop = editor.scrollTop;
  if (highlightLayer) highlightLayer.scrollTop = editor.scrollTop;
  scheduleGutterRender(true);
  notify(`Jumped to Ln ${clampedLine}`);
}

function getTotalUsedBytes() {
  return store.files.reduce((sum, f) => sum + getByteLength(f.name) + getByteLength(f.content), 0);
}

function persistSession() {
  const totalBytes = getTotalUsedBytes();
  if (totalBytes > MAX_SESSION_BYTES) {
    notify("Session storage limit (1 MB) reached!", true);
    return false;
  }
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(store));
    updateQuotaUI(totalBytes);
    return true;
  } catch (_) {
    notify("Browser session storage full!", true);
    return false;
  }
}

function updateQuotaUI(used = getTotalUsedBytes()) {
  const pct = Math.min(100, Math.round((used / MAX_SESSION_BYTES) * 100));
  quotaText.textContent = `${formatBytes(used)} / 1.00 MB (${pct}%)`;
  quotaFill.style.width = `${pct}%`;
  quotaFill.style.background = pct > 85 ? "#ef4444" : (pct > 65 ? "#f59e0b" : "#22c55e");
  toggleFilesBtn.textContent = `Files (${store.files.length})`;
}

function getActiveFile() {
  return store.files.find(f => f.id === store.activeId) || store.files[0];
}

function renderFileDrawer() {
  fileListEl.innerHTML = "";
  for (const f of store.files) {
    const row = document.createElement("div");
    row.className = "file-item" + (f.id === store.activeId ? " active" : "");

    const nameBtn = document.createElement("button");
    nameBtn.type = "button";
    nameBtn.className = "file-name-btn";
    nameBtn.textContent = f.name;
    nameBtn.onclick = () => switchToFile(f.id);

    const sizeSpan = document.createElement("span");
    sizeSpan.className = "file-meta";
    sizeSpan.textContent = formatBytes(getByteLength(f.content));

    const renBtn = document.createElement("button");
    renBtn.type = "button";
    renBtn.className = "btn";
    renBtn.textContent = "Rename";
    renBtn.onclick = () => promptRename(f.id);

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-danger";
    delBtn.textContent = "×";
    delBtn.title = "Delete file";
    delBtn.onclick = () => deleteFile(f.id);

    row.append(nameBtn, sizeSpan, renBtn, delBtn);
    fileListEl.appendChild(row);
  }
  updateQuotaUI();
}

function switchToFile(id) {
  hideAutocomplete();
  clearSnippetSession();
  const target = store.files.find(f => f.id === id);
  if (!target) return;
  store.activeId = target.id;
  fileNameEl.textContent = target.name;
  editor.value = target.content;
  undoStack.length = 0;
  undoStack.push(target.content);
  redoStack.length = 0;
  persistSession();
  renderFileDrawer();
  refreshIssues();
  scheduleGutterRender(true);
  scheduleHighlight(true);
}

function createNewFile(name = null, content = "") {
  const fileName = name || `untitled_${store.files.length + 1}.txt`;
  const needed = getByteLength(fileName) + getByteLength(content);
  if (getTotalUsedBytes() + needed > MAX_SESSION_BYTES) {
    showAlertOverlay("Storage Limit Reached", "Not enough session storage remaining (1 MB total limit).");
    return false;
  }
  const id = "f_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
  store.files.push({ id, name: fileName, content });
  switchToFile(id);
  notify(`Created ${fileName}`);
  return true;
}

function promptRename(id) {
  const target = store.files.find(f => f.id === id);
  if (!target) return;
  openOverlayModal({
    title: "Rename File",
    message: "Enter a new file name with extension:",
    showInput: true,
    defaultValue: target.name,
    placeholder: "filename.ext",
    confirmText: "Rename",
    validate: validateFileNameWithExt,
    onConfirm: (nextName) => {
      target.name = nextName;
      if (target.id === store.activeId) {
        fileNameEl.textContent = target.name;
        scheduleHighlight(true);
      }
      persistSession();
      renderFileDrawer();
      notify(`Renamed to ${target.name}`);
    }
  });
}

function performDeleteFile(id) {
  if (store.files.length <= 1) {
    store.files[0].content = "";
    store.files[0].name = "notes.txt";
    switchToFile(store.files[0].id);
    return notify("Cleared workspace");
  }
  store.files = store.files.filter(f => f.id !== id);
  if (store.activeId === id) {
    switchToFile(store.files[0].id);
  } else {
    persistSession();
    renderFileDrawer();
  }
  notify("File deleted");
}

function deleteFile(id) {
  const target = store.files.find(f => f.id === id);
  if (!target) return;
  const isLastFile = store.files.length <= 1;
  openOverlayModal({
    title: isLastFile ? "Clear Workspace" : "Delete File",
    message: isLastFile
      ? `This is the last file ("${target.name}"). Clear its content and reset to notes.txt?`
      : `Delete "${target.name}" from this session?`,
    showInput: false,
    confirmText: isLastFile ? "Clear" : "Delete",
    confirmDanger: true,
    cancelText: "Cancel",
    showCancel: true,
    onConfirm: () => performDeleteFile(id)
  });
}

function initSession() {
  try {
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && Array.isArray(parsed.files) && parsed.files.length) {
        store = parsed;
        switchToFile(store.activeId || store.files[0].id);
        return;
      }
    }
  } catch (_) {}
  createNewFile("notes.txt", "");
}

// Performance-Optimized Sidebar Line Numbering
let gutterRaf = null;
let lastRenderedSig = "";

function scheduleGutterRender(force = false) {
  if (gutterRaf) cancelAnimationFrame(gutterRaf);
  gutterRaf = requestAnimationFrame(() => renderGutter(force));
}

function estimateWrappedRows(lineStr, charsPerRow) {
  if (!lineStr) return 1;
  // Expand tabs to 2 spaces for width calculation
  const expandedLen = lineStr.replace(/\t/g, "  ").length;
  return Math.max(1, Math.ceil(expandedLen / charsPerRow));
}

function renderGutter(force = false) {
  const val = editor.value;
  const lineHeight = getCurrentLineHeight();
  const scrollTop = editor.scrollTop;
  const viewHeight = editor.clientHeight || 400;

  const pos = editor.selectionStart || 0;
  let activeLine = 1;
  let lastNl = -1;
  for (let i = 0; i < pos; i++) {
    if (val.charCodeAt(i) === 10) {
      activeLine++;
      lastNl = i;
    }
  }
  const col = pos - lastNl;

  if (viewPrefs.wordWrap) {
    const rawLines = val.split("\n");
    const totalLines = rawLines.length;
    const digits = String(totalLines).length;
    const gutterWidth = Math.max(42, digits * Math.ceil(viewPrefs.fontSize * 0.68) + 20);
    gutter.style.width = gutterWidth + "px";

    const innerEditorWidth = Math.max(120, (editor.clientWidth || 300) - 24);
    const charWidth = viewPrefs.fontSize * 0.601;
    const charsPerRow = Math.max(8, Math.floor(innerEditorWidth / charWidth));

    const sig = `wrap:${totalLines}:${activeLine}:${charsPerRow}:${lineHeight}:${val.length}:${issueLinesSet.size}`;
    if (!force && sig === lastRenderedSig) {
      stats.textContent = `Ln ${activeLine}, Col ${col} | ${formatBytes(getByteLength(val))}`;
      return;
    }
    lastRenderedSig = sig;

    let html = "";
    for (let idx = 0; idx < totalLines; idx++) {
      const ln = idx + 1;
      const rows = estimateWrappedRows(rawLines[idx], charsPerRow);
      const h = rows * lineHeight;
      const cls = ["gutter-line"];
      if (ln === activeLine) cls.push("current");
      if (issueLinesSet.has(ln)) cls.push("issue");
      html += `<div class="${cls.join(" ")}" style="height:${h}px">${ln}</div>`;
    }
    gutter.innerHTML = html;
    gutter.scrollTop = scrollTop;
    stats.textContent = `Ln ${activeLine}, Col ${col} | ${formatBytes(getByteLength(val))}`;
    return;
  }

  let totalLines = activeLine;
  for (let i = pos; i < val.length; i++) {
    if (val.charCodeAt(i) === 10) totalLines++;
  }

  const digits = String(totalLines).length;
  gutter.style.width = Math.max(42, digits * Math.ceil(viewPrefs.fontSize * 0.68) + 20) + "px";

  const firstVisible = Math.max(1, Math.floor(scrollTop / lineHeight) + 1);
  const visibleCount = Math.ceil(viewHeight / lineHeight) + 2;
  const lastVisible = Math.min(totalLines, firstVisible + visibleCount);

  let visibleIssueSig = "";
  for (let ln = firstVisible; ln <= lastVisible; ln++) {
    if (issueLinesSet.has(ln)) visibleIssueSig += `,${ln}`;
  }
  const sig = `${totalLines}:${firstVisible}:${lastVisible}:${activeLine}:${lineHeight}${visibleIssueSig}`;
  if (!force && sig === lastRenderedSig) {
    stats.textContent = `Ln ${activeLine}, Col ${col} | ${formatBytes(getByteLength(val))}`;
    return;
  }
  lastRenderedSig = sig;

  const topPad = (firstVisible - 1) * lineHeight;
  const bottomPad = Math.max(0, (totalLines - lastVisible) * lineHeight);
  let html = `<div style="height:${topPad}px"></div>`;
  for (let ln = firstVisible; ln <= lastVisible; ln++) {
    const cls = ["gutter-line"];
    if (ln === activeLine) cls.push("current");
    if (issueLinesSet.has(ln)) cls.push("issue");
    html += `<div class="${cls.join(" ")}">${ln}</div>`;
  }
  html += `<div style="height:${bottomPad}px"></div>`;
  gutter.innerHTML = html;

  stats.textContent = `Ln ${activeLine}, Col ${col} | ${formatBytes(getByteLength(val))}`;
}

editor.addEventListener("scroll", () => {
  gutter.scrollTop = editor.scrollTop;
  if (highlightLayer) {
    highlightLayer.scrollTop = editor.scrollTop;
    highlightLayer.scrollLeft = editor.scrollLeft;
  }
  scheduleGutterRender();
}, { passive: true });

// Save edits into sessionStorage (debounced)
let saveTimer;
function syncActiveContent(newVal) {
  const active = getActiveFile();
  if (!active) return;

  const prevContent = active.content;
  active.content = newVal;

  if (getTotalUsedBytes() > MAX_SESSION_BYTES) {
    active.content = prevContent;
    editor.value = prevContent;
    scheduleHighlight(true);
    showAlertOverlay("Storage Limit Exceeded", "Session storage is capped at 1 MB. Delete unused files or shorten text to continue.");
    return;
  }

  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    persistSession();
    if (fileDrawer.classList.contains("open")) renderFileDrawer();
    else updateQuotaUI();
  }, 250);
}

// Undo / Redo
function recordHistory(val) {
  if (restoring || undoStack[undoStack.length - 1] === val) return;
  undoStack.push(val);
  if (undoStack.length > 40) undoStack.shift();
  redoStack.length = 0;
}

function undo() {
  if (undoStack.length <= 1) return notify("Nothing to undo");
  restoring = true;
  redoStack.push(undoStack.pop());
  editor.value = undoStack[undoStack.length - 1];
  restoring = false;
  syncActiveContent(editor.value);
  scheduleGutterRender(true);
  scheduleHighlight(true);
  notify("Undo (Ctrl+Z)");
}

function redo() {
  if (!redoStack.length) return notify("Nothing to redo");
  restoring = true;
  const next = redoStack.pop();
  undoStack.push(next);
  editor.value = next;
  restoring = false;
  syncActiveContent(editor.value);
  scheduleGutterRender(true);
  scheduleHighlight(true);
  notify("Redo (Ctrl+Y)");
}

// Mobile Ctrl State
function setCtrlState(state) {
  ctrlState = state;
  vCtrlBtn.classList.toggle("armed", state > 0);
  vCtrlBtn.classList.toggle("locked", state === 2);
  vCtrlBtn.textContent = state === 2 ? "Ctrl [LOCK]" : (state === 1 ? "Ctrl *" : "Ctrl");
  updateKeybarScrollbar();
}

function toggleFind(force) {
  const open = force !== undefined ? force : !findBar.classList.contains("open");
  findBar.classList.toggle("open", open);
  if (open) {
    const sel = editor.value.slice(editor.selectionStart, editor.selectionEnd);
    if (sel && !sel.includes("\n")) findInput.value = sel;
    findInput.focus();
    findInput.select();
    notify("Find (Ctrl+F)");
  } else {
    editor.focus();
    notify("Closed Find (Esc)");
  }
}

function handleEsc() {
  if (isModalOpen()) { closeOverlayModal(true); return notify("Closed dialog (Esc)"); }
  if (acState.open) { hideAutocomplete(); return; }
  if (snippetSession) { clearSnippetSession(); return notify("Snippet exit (Esc)"); }
  if (ctrlState > 0) { setCtrlState(0); return notify("Ctrl off (Esc)"); }
  if (findBar.classList.contains("open")) return toggleFind(false);
  if (fileDrawer.classList.contains("open")) {
    fileDrawer.classList.remove("open");
    return notify("Closed Files (Esc)");
  }
  if (viewBar && viewBar.classList.contains("open")) {
    viewBar.classList.remove("open");
    return notify("Closed View (Esc)");
  }
  if (editor.selectionStart !== editor.selectionEnd) {
    editor.selectionStart = editor.selectionEnd;
    scheduleGutterRender();
    return notify("Cleared selection (Esc)");
  }
  editor.blur();
  notify("Unfocused (Esc)");
}

function downloadActiveFile() {
  const active = getActiveFile();
  const name = ((active && active.name) || "notes.txt");
  const blob = new Blob([editor.value], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  notify(`Downloaded ${name}`);
}

function duplicateLine() {
  const val = editor.value, pos = editor.selectionStart;
  const start = val.lastIndexOf("\n", pos - 1) + 1;
  let end = val.indexOf("\n", pos);
  if (end === -1) end = val.length;
  const line = val.slice(start, end);
  editor.value = val.slice(0, end) + "\n" + line + val.slice(end);
  const nextPos = end + 1 + (pos - start);
  editor.setSelectionRange(nextPos, nextPos);
  recordHistory(editor.value);
  syncActiveContent(editor.value);
  scheduleGutterRender(true);
  scheduleHighlight(true);
  notify("Duplicated line (Ctrl+D)");
}

function selectLine() {
  const val = editor.value, pos = editor.selectionStart;
  const start = val.lastIndexOf("\n", pos - 1) + 1;
  let end = val.indexOf("\n", pos);
  end = end === -1 ? val.length : end + 1;
  editor.setSelectionRange(start, end);
  scheduleGutterRender();
  notify("Selected line (Ctrl+L)");
}

function insertTab() {
  const s = editor.selectionStart, e = editor.selectionEnd;
  editor.value = editor.value.slice(0, s) + "  " + editor.value.slice(e);
  editor.setSelectionRange(s + 2, s + 2);
  recordHistory(editor.value);
  syncActiveContent(editor.value);
  scheduleGutterRender(true);
  scheduleHighlight(true);
}

function executeShortcut(key) {
  switch (key) {
    case "s": downloadActiveFile(); return true;
    case "f": toggleFind(); return true;
    case "z": undo(); return true;
    case "y": redo(); return true;
    case "d": duplicateLine(); return true;
    case "l": selectLine(); return true;
    case "n": openNewFileModal(); return true;
    case "a": editor.focus(); editor.select(); scheduleGutterRender(); notify("Select All (Ctrl+A)"); return true;
    default: return false;
  }
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { e.preventDefault(); return handleEsc(); }
  if (isModalOpen()) return;

  if (e.target === editor) {
    if (acState.open) {
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        acState.index = (acState.index + 1) % acState.items.length;
        acState.navigated = true;
        renderAutocompletePopup();
        return;
      }
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        acState.index = (acState.index - 1 + acState.items.length) % acState.items.length;
        acState.navigated = true;
        renderAutocompletePopup();
        return;
      }
      if (e.key === "Enter" && acState.navigated) {
        e.preventDefault();
        applyAutocomplete(acState.index);
        return;
      }
    }

    if (e.key === "Tab" && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      handleSmartTab();
      return;
    }

    if (e.key === "Enter" && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      handleSmartEnter();
      return;
    }

    if (e.key === "Backspace" && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (handleSmartBackspace()) {
        e.preventDefault();
        return;
      }
    }
  }

  if ((e.ctrlKey || e.metaKey || ctrlState > 0) && e.key.length === 1) {
    if (executeShortcut(e.key.toLowerCase())) {
      e.preventDefault();
      if (ctrlState === 1) setCtrlState(0);
    }
  }
});

editor.addEventListener("beforeinput", (e) => {
  if (isModalOpen()) return;
  if (ctrlState > 0 && e.data && e.data.length === 1) {
    const ran = executeShortcut(e.data.toLowerCase());
    if (ctrlState === 1) setCtrlState(0);
    if (ran) e.preventDefault();
    return;
  }

  if (
    e.inputType === "insertText" &&
    e.data &&
    e.data.length === 1 &&
    window.TabSlateAutocomplete &&
    typeof window.TabSlateAutocomplete.getAutoClosePair === "function"
  ) {
    const s = editor.selectionStart || 0;
    const endSel = editor.selectionEnd || 0;
    const active = getActiveFile();
    const fileName = (active && active.name) || (fileNameEl && fileNameEl.textContent) || "";
    const nextCh = editor.value[endSel] || "";

    // Overtype closing bracket/quote if cursor is already right before it (VS Code behavior)
    if (s === endSel && nextCh === e.data && [")", "]", "}", '"', "'", "`"].includes(e.data)) {
      e.preventDefault();
      editor.setSelectionRange(s + 1, s + 1);
      scheduleGutterRender();
      return;
    }

    const closeCh = window.TabSlateAutocomplete.getAutoClosePair(e.data, nextCh, fileName);

    if (closeCh) {
      e.preventDefault();
      const val = editor.value;
      const selectedText = val.slice(s, endSel);
      const pairText = e.data + selectedText + closeCh;
      editor.value = val.slice(0, s) + pairText + val.slice(endSel);
      if (selectedText.length > 0) {
        editor.setSelectionRange(s + 1, s + 1 + selectedText.length);
      } else {
        editor.setSelectionRange(s + 1, s + 1);
      }
      syncSnippetSessionOnEdit();
      recordHistory(editor.value);
      syncActiveContent(editor.value);
      refreshIssues();
      scheduleGutterRender(true);
      scheduleHighlight(true);
      updateAutocomplete();
    }
  }
});

editor.addEventListener("input", () => {
  syncSnippetSessionOnEdit();
  recordHistory(editor.value);
  syncActiveContent(editor.value);
  refreshIssues();
  scheduleGutterRender();
  scheduleHighlight();
  updateAutocomplete();
});

editor.addEventListener("blur", () => {
  setTimeout(() => {
    if (document.activeElement && document.activeElement.closest("#acPopup")) return;
    hideAutocomplete();
  }, 120);
});

editor.addEventListener("compositionend", () => {
  scheduleHighlight(true);
});

["click", "keyup", "select"].forEach(ev => editor.addEventListener(ev, (e) => {
  scheduleGutterRender();
  if (e.type === "click") { hideAutocomplete(); clearSnippetSession(); }
}));

// File Upload (with 1 MB file & session quota check)
document.getElementById("openFile").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;

  if (f.size > MAX_SINGLE_FILE_BYTES) {
    return showAlertOverlay("File Too Large", "Uploaded files must be 1 MB or smaller.");
  }
  const text = await f.text();
  createNewFile(f.name, text);
});

document.getElementById("newFileBtn").addEventListener("click", openNewFileModal);
document.getElementById("saveBtn").addEventListener("click", downloadActiveFile);
toggleFilesBtn.addEventListener("click", () => {
  fileDrawer.classList.toggle("open");
  if (fileDrawer.classList.contains("open")) renderFileDrawer();
});

// Dedicated Scrollbar Control for Bottom Keybar (Scrolling allowed via scrollbar only)
let isDraggingScrollbar = false;
let scrollbarGrabOffset = 0;

function updateKeybarScrollbar() {
  const maxScroll = Math.max(0, keybar.scrollWidth - keybar.clientWidth);
  const trackWidth = keybarTrack.clientWidth;

  if (trackWidth <= 0) return;

  if (maxScroll <= 0) {
    keybar.scrollLeft = 0;
    keybarScrollbar.classList.add("disabled");
    keybarThumb.style.width = trackWidth + "px";
    keybarThumb.style.transform = "translateX(0px)";
    keybarScrollbar.setAttribute("aria-valuenow", "0");
    return;
  }

  keybarScrollbar.classList.remove("disabled");
  const clampedScroll = Math.min(keybar.scrollLeft, maxScroll);
  if (clampedScroll !== keybar.scrollLeft) keybar.scrollLeft = clampedScroll;

  const visibleRatio = keybar.clientWidth / keybar.scrollWidth;
  const thumbWidth = Math.max(36, Math.min(trackWidth, Math.round(trackWidth * visibleRatio)));
  const maxThumbLeft = Math.max(1, trackWidth - thumbWidth);
  const scrollPct = clampedScroll / maxScroll;
  const thumbLeft = Math.round(scrollPct * maxThumbLeft);

  keybarThumb.style.width = thumbWidth + "px";
  keybarThumb.style.transform = `translateX(${thumbLeft}px)`;
  keybarScrollbar.setAttribute("aria-valuenow", String(Math.round(scrollPct * 100)));
}

function scrollKeybarFromClientX(clientX) {
  const maxScroll = Math.max(0, keybar.scrollWidth - keybar.clientWidth);
  if (maxScroll <= 0) return;

  const trackRect = keybarTrack.getBoundingClientRect();
  const thumbWidth = keybarThumb.offsetWidth;
  const maxThumbLeft = Math.max(1, trackRect.width - thumbWidth);
  const desiredLeft = Math.max(0, Math.min(maxThumbLeft, clientX - trackRect.left - scrollbarGrabOffset));
  const pct = desiredLeft / maxThumbLeft;

  keybar.scrollLeft = pct * maxScroll;
  updateKeybarScrollbar();
}

keybarScrollbar.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  const maxScroll = Math.max(0, keybar.scrollWidth - keybar.clientWidth);
  if (maxScroll <= 0) return;

  isDraggingScrollbar = true;
  keybarScrollbar.classList.add("dragging");
  keybarScrollbar.setPointerCapture(e.pointerId);

  const thumbRect = keybarThumb.getBoundingClientRect();
  if (e.clientX >= thumbRect.left && e.clientX <= thumbRect.right) {
    scrollbarGrabOffset = e.clientX - thumbRect.left;
  } else {
    scrollbarGrabOffset = thumbRect.width / 2;
    scrollKeybarFromClientX(e.clientX);
  }
});

keybarScrollbar.addEventListener("pointermove", (e) => {
  if (!isDraggingScrollbar) return;
  e.preventDefault();
  scrollKeybarFromClientX(e.clientX);
});

const stopScrollbarDrag = () => {
  if (!isDraggingScrollbar) return;
  isDraggingScrollbar = false;
  keybarScrollbar.classList.remove("dragging");
};

keybarScrollbar.addEventListener("pointerup", stopScrollbarDrag);
keybarScrollbar.addEventListener("pointercancel", stopScrollbarDrag);

// Block direct scrolling on the bottom keybar itself
keybar.addEventListener("wheel", (e) => e.preventDefault(), { passive: false });
keybar.addEventListener("touchmove", (e) => e.preventDefault(), { passive: false });


// Mobile Virtual Keyboard & Device Viewport Sync (keeps modifier keybar right above soft keyboard)
function syncMobileViewport() {
  const vv = window.visualViewport;
  const height = vv ? vv.height : window.innerHeight;
  document.documentElement.style.setProperty("--app-height", `${Math.round(height)}px`);

  // Keep page scroll pinned to top on iOS Safari when virtual keyboard opens
  if (vv && vv.offsetTop > 0) {
    window.scrollTo(0, 0);
  }

  const keyboardLikelyOpen = vv ? (window.innerHeight - vv.height > 120) : false;
  document.body.classList.toggle("kb-open", keyboardLikelyOpen);

  updateKeybarScrollbar();
  scheduleGutterRender(true);
}

if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", syncMobileViewport);
  window.visualViewport.addEventListener("scroll", syncMobileViewport);
}

window.addEventListener("resize", syncMobileViewport);

if (typeof ResizeObserver !== "undefined") {
  const ro = new ResizeObserver(() => updateKeybarScrollbar());
  ro.observe(keybar);
  ro.observe(keybarTrack);
}

// Mobile Keybar Bindings
const bindKey = (id, fn) => {
  document.getElementById(id).addEventListener("pointerdown", (e) => {
    e.preventDefault();
    fn();
  });
};

bindKey("vCtrl", () => {
  const now = Date.now();
  if (ctrlState === 0) {
    setCtrlState(1);
    notify("Ctrl armed — tap S, F, Z, Y, D, L, N, A");
  } else if (ctrlState === 1 && (now - lastCtrlTap) < 450) {
    setCtrlState(2);
    notify("Ctrl locked — tap Ctrl or Esc to release");
  } else {
    setCtrlState(0);
    notify("Ctrl off");
  }
  lastCtrlTap = now;
  editor.focus();
});

bindKey("vEsc", handleEsc);
bindKey("vTab", () => { editor.focus(); handleSmartTab(); });
bindKey("vUndo", () => { editor.focus(); undo(); });
bindKey("vRedo", () => { editor.focus(); redo(); });
bindKey("vFind", () => toggleFind());
bindKey("vLine", () => { editor.focus(); selectLine(); });
bindKey("vDup", () => { editor.focus(); duplicateLine(); });
bindKey("vAll", () => { editor.focus(); editor.select(); scheduleGutterRender(); notify("Select All"); });

// Find & Replace
document.getElementById("findNextBtn").addEventListener("click", () => {
  const q = findInput.value;
  if (!q) return;
  const val = editor.value.toLowerCase();
  let idx = val.indexOf(q.toLowerCase(), editor.selectionEnd || 0);
  if (idx === -1) idx = val.indexOf(q.toLowerCase(), 0);
  if (idx !== -1) {
    editor.focus();
    editor.setSelectionRange(idx, idx + q.length);
    scheduleGutterRender();
  } else notify("Not found");
});

document.getElementById("replaceAllBtn").addEventListener("click", () => {
  const q = findInput.value;
  if (!q) return;
  const parts = editor.value.split(q);
  if (parts.length <= 1) return notify("No matches");
  const updated = parts.join(replaceInput.value);
  editor.value = updated;
  recordHistory(updated);
  syncActiveContent(updated);
  scheduleGutterRender(true);
  scheduleHighlight(true);
  notify(`Replaced ${parts.length - 1} match(es)`);
});

document.getElementById("closeFindBtn").addEventListener("click", () => toggleFind(false));


function syncSnippetsDrawerUI() {
  if (!window.TabSlateAutocomplete) return;
  if (snippetsEditor) {
    snippetsEditor.value = window.TabSlateAutocomplete.getSnippetsRawText();
  }
  if (snippetsSourceLabel) {
    snippetsSourceLabel.textContent = window.TabSlateAutocomplete.isUsingSessionSnippets()
      ? "Source: Session Storage (Custom)"
      : "Source: snippets.js";
  }
}

if (snippetsBtn && snippetsDrawer) {
  snippetsBtn.addEventListener("click", () => {
    const willOpen = !snippetsDrawer.classList.contains("open");
    snippetsDrawer.classList.toggle("open", willOpen);
    if (willOpen) syncSnippetsDrawerUI();
  });
}

if (saveSnippetsBtn && snippetsEditor) {
  saveSnippetsBtn.addEventListener("click", () => {
    try {
      window.TabSlateAutocomplete.applySnippetsJsonText(snippetsEditor.value, true);
      syncSnippetsDrawerUI();
      updateAutocomplete();
      notify("Snippets saved to session");
    } catch (err) {
      showAlertOverlay("Invalid Snippets JSON", err && err.message ? err.message : "Please check JSON syntax.");
    }
  });
}

if (resetSnippetsBtn) {
  resetSnippetsBtn.addEventListener("click", () => {
    window.TabSlateAutocomplete.clearSessionSnippetsOverride();
    syncSnippetsDrawerUI();
    updateAutocomplete();
    notify("Reset to default snippets");
  });
}

if (uploadSnippetsFile) {
  uploadSnippetsFile.addEventListener("change", async (e) => {
    const f = e.target.files[0];
    e.target.value = "";
    if (!f) return;
    if (f.size > MAX_SINGLE_FILE_BYTES) {
      return showAlertOverlay("File Too Large", "Snippets JSON file must be 1 MB or smaller.");
    }
    try {
      const text = await f.text();
      window.TabSlateAutocomplete.applySnippetsJsonText(text, true);
      syncSnippetsDrawerUI();
      updateAutocomplete();
      notify(`Loaded ${f.name} into session`);
    } catch (err) {
      showAlertOverlay("Invalid Snippets File", err && err.message ? err.message : "Could not parse JSON file.");
    }
  });
}

initViewPrefs();
initSession();
refreshIssues();
scheduleGutterRender(true);
requestAnimationFrame(syncMobileViewport);
if (window.TabSlateAutocomplete && typeof window.TabSlateAutocomplete.initSnippets === "function") {
  window.TabSlateAutocomplete.initSnippets().then(() => {
    syncSnippetsDrawerUI();
    updateAutocomplete();
  });
}
