# word-highlight README

**Word Highlight** is a lightweight Visual Studio Code extension that lets you highlight specific words and phrases across your open files with custom colors and persistent storage across sessions.

## Features

* **Persistent Word & Phrase Highlighting:** Save single words or multi-word phrases and automatically highlight them across all visible editors, even after restarting VS Code.
* **Custom & Default Colors:** Assign any valid CSS color (hex, `rgb`/`rgba`, or named colors) to each word, or rely on the built-in default highlight color (`rgba(255, 215, 0, 0.35)`).
* **Smart Selection Pre-fill:** Automatically captures your currently selected phrase or the word under your cursor when adding a new highlight.
* **Strict Word Boundary Matching:** Matches standalone words and phrases cleanly without accidentally highlighting substrings inside larger variable or function names.
* **Explorer Sidebar View & Commands:** View, add, delete individual words, or clear all saved highlights directly from the **Highlighted Words** panel in the Explorer sidebar or via the Command Palette:
  * `Word Highlight: Add word`
  * `Word Highlight: Remove word`
  * `Word Highlight: Clear all words`
  * `Word Highlight: Change highlight color`
  * `Word Highlight: Manage highlighted words`

## Requirements

* Visual Studio Code **v1.85.0** or higher.
* No external dependencies required.

## Extension Settings

This extension currently stores rules internally via VS Code's global storage rather than `settings.json`, so no manual configuration is needed to get started.

## Known Issues

* Very large files with dozens of active highlight rules may experience a slight delay when typing rapidly.

## Release Notes

### 0.0.1

Initial release of **Word Highlight**:
* Added persistent word and phrase highlighting with custom and default CSS colors.
* Added strict boundary matching for standalone words and phrases.
* Added Explorer sidebar view and Command Palette actions to add, remove, and clear highlights.

---

**Enjoy!**
