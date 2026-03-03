# 🎓 VibeCoding Aacharya

> **Aacharya** (आचार्य) means *Teacher* in Hindi.

Aacharya is a **Chrome extension** for non-technical "vibe coders" — people who use AI tools like Cursor, GitHub Copilot, ChatGPT, or Bolt to build software without a coding background.

It bridges the gap between *generating* code and *understanding* code, so that you truly own what has been built for you.

---

## The Problem

Everyone is vibe coding, but nobody understands the technical details.  
When you use AI to build your product, the AI writes the code — but *you* have to maintain it, explain it to others, debug it, and make decisions about it.

Without understanding what was built, non-technical founders, product owners, and makers are stuck.

**Aacharya is your teacher.** It explains your AI-generated code in plain English so you actually understand what it does, how it works, and what to watch out for.

---

## Features

| Feature | Description |
|---|---|
| 🖱️ **Select & Explain** | Highlight any code on any webpage and click "Ask Aacharya" |
| 🖱️ **Right-click menu** | Right-click selected code → "Explain with Aacharya 🎓" |
| ⚡ **Quick Summary** | One-paragraph overview of what the code does |
| 📖 **Full Explanation** | Step-by-step walkthrough with key concepts and gotchas |
| 📋 **Copy to clipboard** | Copy the explanation to share or save |
| 🎚️ **Depth settings** | Beginner / Intermediate / Advanced explanation levels |
| 🤖 **Model choice** | GPT-4o Mini, GPT-4o, or GPT-3.5 Turbo |
| 🔒 **Private by design** | Your API key is stored locally; only sent directly to OpenAI |

---

## Installation (Developer Mode)

> **Note:** Aacharya is not yet published on the Chrome Web Store.  
> Until then, install it in developer mode:

1. **Download or clone** this repository:
   ```bash
   git clone https://github.com/pushpendradwivedi/VibeCoding_AAcharya.git
   ```

2. Open **Google Chrome** and navigate to `chrome://extensions/`

3. Enable **Developer mode** (toggle in the top-right corner)

4. Click **"Load unpacked"** and select the `extension/` folder inside the cloned repository

5. The 🎓 Aacharya icon will appear in your Chrome toolbar

---

## Setup

1. Click the **🎓 Aacharya** icon in the Chrome toolbar
2. Enter your [OpenAI API key](https://platform.openai.com/api-keys)  
   *(Your key is stored locally and sent only to OpenAI — never to any third party)*
3. Choose your preferred model and explanation depth
4. Click **Save Settings**

---

## How to Use

### Method 1 – Select & Click
1. Go to any page that has code (GitHub, Cursor, StackOverflow, ChatGPT, etc.)
2. **Select/highlight** any code snippet
3. A floating **"🎓 Ask Aacharya"** button appears above the selection
4. Click it — an explanation panel slides in from the bottom-right

### Method 2 – Right-Click Menu
1. Select any code on any page
2. Right-click → **"Explain with Aacharya 🎓"**
3. The explanation panel opens automatically

### In the Explanation Panel
- **⚡ Quick Summary** — Get a brief one-paragraph description
- **📖 Full Explanation** — Get the full breakdown
- **📋 Copy** — Copy the explanation text to your clipboard
- Press **Escape** or click **✕** to close the panel

---

## What Aacharya Explains

For every piece of code, Aacharya provides:

1. **What this code does** – A plain-English summary
2. **How it works** – A step-by-step walkthrough
3. **Key concepts** – Important terms and ideas, each explained simply
4. **What to watch out for** – Potential gotchas and maintenance concerns
5. **Questions to ask your AI** – Follow-up prompts to learn more or improve the code

---

## Works Great With

- [Cursor](https://cursor.sh) – AI-powered code editor
- [GitHub Copilot](https://github.com/features/copilot)
- [ChatGPT](https://chat.openai.com)
- [Bolt.new](https://bolt.new)
- [Lovable](https://lovable.dev)
- [Replit](https://replit.com)
- Any website showing code!

---

## Extension Structure

```
extension/
├── manifest.json          # Chrome extension manifest (v3)
├── background.js          # Service worker: OpenAI API calls & context menu
├── content.js             # Content script: floating button & explanation panel
├── styles.css             # Page-level styles (Shadow DOM host)
├── shadow-styles.css      # Scoped styles inside the Shadow DOM
├── popup.html             # Settings popup HTML
├── popup.js               # Settings popup logic
├── popup.css              # Settings popup styles
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

---

## Privacy & Security

- Your OpenAI API key is stored using `chrome.storage.sync` (encrypted, synced to your Google account)
- The API key is only ever sent to `api.openai.com` — not to any other server
- No analytics, no tracking, no data collection
- All processing happens between your browser and OpenAI

---

## Contributing

Contributions are welcome! Ideas for future improvements:

- [ ] Support for other LLM providers (Anthropic Claude, Google Gemini)
- [ ] Export explanation as PDF/Markdown
- [ ] History of past explanations
- [ ] Integration with Cursor / VS Code as a plugin
- [ ] Side-panel mode (Chrome Side Panel API)
- [ ] Batch explain entire files

---

## License

MIT License — see [LICENSE](LICENSE) for details.

---

*Built with ❤️ for the vibe coding community.*
