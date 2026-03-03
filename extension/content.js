/**
 * Aacharya – content script
 *
 * Injects a floating "Ask Aacharya" button when the user selects text that
 * looks like code, and renders the explanation panel in a Shadow DOM so that
 * page styles cannot interfere with the extension UI.
 */

(() => {
  // Prevent double-injection
  if (window.__aacharyaLoaded) return;
  window.__aacharyaLoaded = true;

  // ─── Constants ─────────────────────────────────────────────────────────────

  const MIN_SELECTION_LENGTH = 10;
  const CODE_LIKE_PATTERN =
    /[{};()\[\]=><\-+*\/\\|@#$%^&!~`]|\bfunction\b|\bconst\b|\blet\b|\bvar\b|\bimport\b|\breturn\b|\bclass\b|\bdef\b|\bpublic\b|\bprivate\b|\bvoid\b|\bint\b|\bstring\b|\bif\s*\(|\bfor\s*\(|\bwhile\s*\(|=>|\.\w+\(|\basync\b|\bawait\b/;

  // ─── Shadow DOM host ────────────────────────────────────────────────────────

  const host = document.createElement("div");
  host.id = "aacharya-host";
  document.body.appendChild(host);
  const shadow = host.attachShadow({ mode: "open" });

  // Inject scoped styles into shadow root
  const styleEl = document.createElement("link");
  styleEl.rel = "stylesheet";
  styleEl.href = chrome.runtime.getURL("shadow-styles.css");
  shadow.appendChild(styleEl);

  // ─── Floating button ────────────────────────────────────────────────────────

  const floatBtn = document.createElement("button");
  floatBtn.id = "aacharya-float-btn";
  floatBtn.innerHTML = "🎓 Ask Aacharya";
  floatBtn.setAttribute("aria-label", "Explain selected code with Aacharya");
  floatBtn.style.display = "none";
  shadow.appendChild(floatBtn);

  // ─── Explanation panel ──────────────────────────────────────────────────────

  const panel = document.createElement("div");
  panel.id = "aacharya-panel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Aacharya explanation");
  panel.style.display = "none";
  panel.innerHTML = `
    <div id="aacharya-panel-header">
      <span id="aacharya-panel-title">🎓 Aacharya</span>
      <div id="aacharya-panel-controls">
        <button id="aacharya-copy-btn" title="Copy explanation">📋 Copy</button>
        <button id="aacharya-close-btn" title="Close panel" aria-label="Close">✕</button>
      </div>
    </div>
    <div id="aacharya-panel-body">
      <div id="aacharya-loading" style="display:none;">
        <div class="aacharya-spinner"></div>
        <p>Aacharya is thinking…</p>
      </div>
      <div id="aacharya-error" style="display:none;"></div>
      <div id="aacharya-content"></div>
    </div>
    <div id="aacharya-panel-footer">
      <button id="aacharya-summary-btn">⚡ Quick Summary</button>
      <button id="aacharya-full-btn">📖 Full Explanation</button>
    </div>
  `;
  shadow.appendChild(panel);

  // ─── State ──────────────────────────────────────────────────────────────────

  let lastSelectedText = "";
  let lastBtnX = 0;
  let lastBtnY = 0;

  // ─── Helpers ────────────────────────────────────────────────────────────────

  function isCodeLike(text) {
    return CODE_LIKE_PATTERN.test(text);
  }

  function showFloatButton(x, y, text) {
    lastSelectedText = text;
    lastBtnX = x;
    lastBtnY = y;
    floatBtn.style.left = `${x}px`;
    floatBtn.style.top = `${y - 44}px`;
    floatBtn.style.display = "flex";
  }

  function hideFloatButton() {
    floatBtn.style.display = "none";
  }

  function showPanel() {
    panel.style.display = "flex";
  }

  function hidePanel() {
    panel.style.display = "none";
  }

  function setLoading(isLoading) {
    shadow.getElementById("aacharya-loading").style.display = isLoading ? "flex" : "none";
    shadow.getElementById("aacharya-content").style.display = isLoading ? "none" : "block";
    shadow.getElementById("aacharya-error").style.display = "none";
  }

  function showError(msg) {
    const errEl = shadow.getElementById("aacharya-error");
    errEl.textContent = msg;
    errEl.style.display = "block";
    shadow.getElementById("aacharya-loading").style.display = "none";
    shadow.getElementById("aacharya-content").style.display = "none";
  }

  function renderMarkdown(text) {
    // Minimal markdown renderer: process in order (code blocks → structure → inline)
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      // Fenced code blocks (must come before inline code and inline formatting)
      .replace(/```[\w]*\n?([\s\S]*?)```/g, "<pre><code>$1</code></pre>")
      // Inline code (before bold/italic so backtick content is preserved)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      // Headings
      .replace(/^#{1,6}\s+(.+)$/gm, "<h3>$1</h3>")
      // Numbered and bulleted lists (before bold/italic to avoid * collision)
      .replace(/^\d+\.\s+(.+)$/gm, "<li>$1</li>")
      .replace(/^[-]\s+(.+)$/gm, "<li>$1</li>")
      .replace(/(<li>.*<\/li>\n?)+/g, (match) => `<ul>${match}</ul>`)
      // Bold and italic (after list detection)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.+?)\*/g, "<em>$1</em>")
      .replace(/\n\n/g, "</p><p>")
      .replace(/\n/g, "<br>");
  }

  function setExplanation(text) {
    const contentEl = shadow.getElementById("aacharya-content");
    contentEl.innerHTML = `<p>${renderMarkdown(text)}</p>`;
    contentEl.style.display = "block";
    shadow.getElementById("aacharya-loading").style.display = "none";
    shadow.getElementById("aacharya-error").style.display = "none";
    // store raw text for copying
    contentEl.dataset.raw = text;
  }

  async function requestExplanation(code, mode) {
    showPanel();
    setLoading(true);

    try {
      const response = await chrome.runtime.sendMessage({
        type: "EXPLAIN_CODE",
        code,
        mode
      });

      if (response.success) {
        setExplanation(response.explanation);
      } else {
        showError(`⚠️ ${response.error}`);
      }
    } catch (err) {
      showError(`⚠️ Extension error: ${err.message}`);
    }
  }

  // ─── Event listeners ────────────────────────────────────────────────────────

  document.addEventListener("mouseup", (e) => {
    // Don't interfere with clicks inside the shadow host
    if (e.composedPath().some((el) => el === host)) return;

    setTimeout(() => {
      const selection = window.getSelection();
      const text = selection?.toString().trim();

      if (text && text.length >= MIN_SELECTION_LENGTH && isCodeLike(text)) {
        const range = selection.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        const x = rect.left + window.scrollX + rect.width / 2 - 80;
        const y = rect.top + window.scrollY;
        showFloatButton(x, y, text);
      } else {
        hideFloatButton();
      }
    }, 10);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      hidePanel();
      hideFloatButton();
    }
  });

  floatBtn.addEventListener("click", () => {
    hideFloatButton();
    requestExplanation(lastSelectedText, "full");
  });

  shadow.getElementById("aacharya-close-btn").addEventListener("click", hidePanel);

  shadow.getElementById("aacharya-copy-btn").addEventListener("click", () => {
    const raw = shadow.getElementById("aacharya-content").dataset.raw || "";
    navigator.clipboard.writeText(raw).then(() => {
      const btn = shadow.getElementById("aacharya-copy-btn");
      btn.textContent = "✅ Copied!";
      setTimeout(() => (btn.textContent = "📋 Copy"), 2000);
    });
  });

  shadow.getElementById("aacharya-summary-btn").addEventListener("click", () => {
    if (lastSelectedText) requestExplanation(lastSelectedText, "summary");
  });

  shadow.getElementById("aacharya-full-btn").addEventListener("click", () => {
    if (lastSelectedText) requestExplanation(lastSelectedText, "full");
  });

  // ─── Messages from background (context menu) ──────────────────────────────

  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === "EXPLAIN_SELECTION" && message.text) {
      lastSelectedText = message.text;
      requestExplanation(message.text, "full");
    }
  });
})();
