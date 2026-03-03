/**
 * Aacharya – background service worker
 *
 * Handles:
 *  - OpenAI API calls (keeps the API key out of content scripts)
 *  - Context-menu registration
 *  - Message routing between content scripts and the popup
 */

const OPENAI_API_URL = "https://api.openai.com/v1/chat/completions";

// ─── Context menu ───────────────────────────────────────────────────────────

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "aacharya-explain",
    title: "Explain with Aacharya 🎓",
    contexts: ["selection"]
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "aacharya-explain" && info.selectionText) {
    chrome.tabs.sendMessage(tab.id, {
      type: "EXPLAIN_SELECTION",
      text: info.selectionText
    });
  }
});

// ─── Message handler ─────────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "EXPLAIN_CODE") {
    handleExplainCode(message.code, message.mode)
      .then((explanation) => sendResponse({ success: true, explanation }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true; // keep the message channel open for async response
  }

  if (message.type === "GET_SETTINGS") {
    chrome.storage.sync.get(["apiKey", "model", "explanationDepth"], (data) => {
      sendResponse(data);
    });
    return true;
  }
});

// ─── OpenAI helper ───────────────────────────────────────────────────────────

async function handleExplainCode(code, mode = "standard") {
  const settings = await getSettings();

  if (!settings.apiKey) {
    throw new Error(
      "No API key configured. Please open the Aacharya extension popup and enter your OpenAI API key."
    );
  }

  const systemPrompt = buildSystemPrompt(settings.explanationDepth || "beginner");
  const userPrompt = buildUserPrompt(code, mode);

  const response = await fetch(OPENAI_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${settings.apiKey}`
    },
    body: JSON.stringify({
      model: settings.model || "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      max_tokens: 2048,
      temperature: 0.4
    })
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    const apiMessage =
      errorBody?.error?.message || `HTTP ${response.status}: ${response.statusText}`;
    throw new Error(`OpenAI API error – ${apiMessage}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content?.trim() ?? "No explanation returned.";
}

function getSettings() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(["apiKey", "model", "explanationDepth"], resolve);
  });
}

function buildSystemPrompt(depth) {
  const depthInstructions = {
    beginner:
      "Explain as if talking to someone who has never written a single line of code. " +
      "Avoid all jargon. Use simple analogies from everyday life.",
    intermediate:
      "Explain as if talking to someone who uses technology daily but has limited coding experience. " +
      "You may use basic terms but always clarify them.",
    advanced:
      "Explain as if talking to a junior developer who wants to understand the design decisions and trade-offs."
  };

  return (
    `You are Aacharya (meaning "Teacher" in Hindi), a friendly and patient guide who helps ` +
    `non-technical people understand the code that AI tools like Cursor, GitHub Copilot, ` +
    `or ChatGPT have generated for them.\n\n` +
    `${depthInstructions[depth] || depthInstructions.beginner}\n\n` +
    `Always structure your response with these sections:\n` +
    `1. **What this code does** – one or two plain-English sentences.\n` +
    `2. **How it works** – a short step-by-step walkthrough.\n` +
    `3. **Key concepts** – a bullet list of the important ideas/terms, each explained simply.\n` +
    `4. **What to watch out for** – potential gotchas or things the owner should know about.\n` +
    `5. **Questions to ask your AI** – 2–3 follow-up questions the owner can ask their AI tool ` +
    `to learn more or improve the code.\n\n` +
    `Use markdown formatting (bold, bullets, numbered lists). Keep the total response concise.`
  );
}

function buildUserPrompt(code, mode) {
  if (mode === "summary") {
    return `Please give me a brief summary of what the following code does:\n\n\`\`\`\n${code}\n\`\`\``;
  }
  return (
    `Please explain the following code to me so I truly understand what it does, ` +
    `how it works, and what I need to know to maintain it:\n\n\`\`\`\n${code}\n\`\`\``
  );
}
