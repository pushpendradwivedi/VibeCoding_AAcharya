/**
 * Aacharya – popup script
 * Loads and saves user settings using chrome.storage.sync.
 */

const apiKeyInput = document.getElementById("api-key-input");
const toggleKeyBtn = document.getElementById("toggle-key-btn");
const modelSelect = document.getElementById("model-select");
const saveBtn = document.getElementById("save-btn");
const statusMsg = document.getElementById("status-msg");
const depthRadios = document.querySelectorAll('input[name="depth"]');

// ─── Load saved settings ─────────────────────────────────────────────────────

chrome.storage.sync.get(["apiKey", "model", "explanationDepth"], (data) => {
  if (data.apiKey) apiKeyInput.value = data.apiKey;
  if (data.model) modelSelect.value = data.model;
  if (data.explanationDepth) {
    depthRadios.forEach((r) => {
      r.checked = r.value === data.explanationDepth;
    });
  }
});

// ─── Toggle API key visibility ───────────────────────────────────────────────

toggleKeyBtn.addEventListener("click", () => {
  const isHidden = apiKeyInput.type === "password";
  apiKeyInput.type = isHidden ? "text" : "password";
  toggleKeyBtn.textContent = isHidden ? "🙈" : "👁";
});

// ─── Save settings ───────────────────────────────────────────────────────────

saveBtn.addEventListener("click", () => {
  const apiKey = apiKeyInput.value.trim();
  const model = modelSelect.value;
  const explanationDepth = [...depthRadios].find((r) => r.checked)?.value || "beginner";

  if (!apiKey) {
    showStatus("Please enter your OpenAI API key.", "error");
    apiKeyInput.focus();
    return;
  }

  if (!apiKey.match(/^sk-[A-Za-z0-9\-_]{20,}/)) {
    showStatus('API key format looks incorrect. It should start with "sk-".', "error");
    apiKeyInput.focus();
    return;
  }

  chrome.storage.sync.set({ apiKey, model, explanationDepth }, () => {
    if (chrome.runtime.lastError) {
      showStatus(`Error saving settings: ${chrome.runtime.lastError.message}`, "error");
    } else {
      showStatus("✅ Settings saved!", "success");
    }
  });
});

// ─── Helper ──────────────────────────────────────────────────────────────────

function showStatus(msg, type) {
  statusMsg.textContent = msg;
  statusMsg.className = `status ${type}`;
  setTimeout(() => {
    statusMsg.textContent = "";
    statusMsg.className = "status";
  }, 3500);
}
