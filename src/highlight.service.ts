import * as vscode from 'vscode';

interface Highlight {
  word: string
  color: string
  decoration: vscode.TextEditorDecorationType
}

export class HighlightService {
  private rules: Map<string, Highlight> = new Map();
  private readonly STORAGE_KEY = 'highlightRules';
  public static readonly DEFAULT_COLOR = 'rgba(255, 215, 0, 0.35)'

  constructor(private storage: vscode.Memento) {
    this.loadFromStorage();
  }

  getRules (): Map<string, Highlight> {
    return this.rules;
  }

  loadFromStorage (): void {
    const storedRules = this.storage.get<Map<string, Highlight>>(this.STORAGE_KEY);
    if (storedRules) {
      this.rules = new Map(storedRules);
    }
  }

  saveToStorage (): void {
    this.storage.update(this.STORAGE_KEY, Array.from(this.rules.entries()));
  }

  async changeColor (word: string, color: string) {
    const existing = this.rules.get(word)
    if (!existing) return;

    this.rules.set(word, { ...existing, color, decoration: this.createDecorEntry(color) });
    this.refreshAllEditors();
    await this.saveToStorage();
  }

  createDecorEntry (color: string) {
    return vscode.window.createTextEditorDecorationType({
      backgroundColor: color,
      border: `1px solid ${color}`,
      borderRadius: '2px'
    });

  }

  async addWord (word: string, color = HighlightService.DEFAULT_COLOR) {
    this.rules.set(word, { word, color, decoration: this.createDecorEntry(color) });
    this.refreshAllEditors();
    await this.saveToStorage();
  }

  async removeWord (word: string) {
    const existingHighlight = this.rules.get(word);
    if (existingHighlight) {
      existingHighlight.decoration.dispose();
      this.rules.delete(word);
      this.refreshAllEditors()
      await this.saveToStorage();
    }
  }

  async removeAll () {
    this.rules.clear();
    this.refreshAllEditors()
    await this.saveToStorage();
  }

  refreshAllEditors () {
    vscode.window.visibleTextEditors.forEach(editor => this.applyHighlights(editor));
  }

  applyHighlights (editor: vscode.TextEditor) {
    if (!editor) return;
    // const rules = this.getRules();
    const activeColors = new Set(Array.from(this.rules.values()).map((r) => r.color));

    // Clear decorations for colors that no longer have rules
    for (const [, highlight] of this.rules.entries()) {
      if (!activeColors.has(highlight.color)) {
        editor.setDecorations(highlight.decoration, [])
      }
    }

    if (this.rules.size === 0) {
      return;
    }

    this.rules.forEach(highlight => {
      const regex = new RegExp(`(${highlight.word})`, 'gi');
      const decorations: vscode.DecorationOptions[] = [];
      for (let i = 0; i < editor.document.lineCount; i++) {
        const line = editor.document.lineAt(i);
        let match;
        while ((match = regex.exec(line.text)) !== null) {
          const startPos = new vscode.Position(i, match.index);
          const endPos = new vscode.Position(i, match.index + match[0].length);
          const range = new vscode.Range(startPos, endPos);
          decorations.push({ range });
        }
      }
      editor.setDecorations(highlight.decoration, decorations);
    });
  }

  highlightWord (text: string, word: string): string {
    const regex = new RegExp(`(${word})`, 'gi');
    return text.replace(regex, '<mark>$1</mark>');
  }

  dispose () {
    for (const rule of this.rules.values()) {
      rule.decoration.dispose();
    }

    this.rules.clear()
  }
}
