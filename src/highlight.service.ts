import * as vscode from 'vscode';

interface Highlight {
  word: string
  color: string
}

export class HighlightService {
  private decorations: Map<string, vscode.TextEditorDecorationType> = new Map();
  private static readonly STORAGE_KEY = 'highlightRules';
  public static readonly DEFAULT_COLOR = 'yellow'

  constructor(private storage: vscode.Memento) { }

  getRules () {
    const rules = this.storage.get<Highlight[]>(HighlightService.STORAGE_KEY, []);
    return new Map(rules.map(rule => [rule.word, rule]));
  }

  saveToStorage (updated: Map<string, Highlight>): void {
    this.storage.update(HighlightService.STORAGE_KEY, Array.from(updated.values()));
  }

  async changeColor (word: string, color: string) {
    const rules = this.getRules()
    const existing = rules.get(word)
    if (!existing) return;

    rules.set(word, { ...existing, color });
    await this.saveToStorage(rules);
    this.updateDecoration(word, color)
    this.refreshAllEditors();
  }

  private updateDecoration (word: string, color: string) {
    const decoration = this.decorations.get(word);
    if (decoration) {
      decoration.dispose();

      const newDecoration = vscode.window.createTextEditorDecorationType({
        backgroundColor: color,
        border: `1px solid ${color}`,
        borderRadius: '2px',
        borderSpacing: '2px'
      })
      this.decorations.set(word, newDecoration);
    }
  }

  private getOrCreateDecoration (word: string, color: string) {
    const existing = this.decorations.get(word);
    if (existing) return existing;

    const decoration = vscode.window.createTextEditorDecorationType({
      backgroundColor: color,
      border: `1px solid ${color}`,
      borderRadius: '2px',
      borderSpacing: '2px'
    });
    this.decorations.set(word, decoration);
    return decoration;
  }

  async addWord (word: string, color = HighlightService.DEFAULT_COLOR) {
    const rules = this.getRules()
    if (rules.has(word)) {
      await this.changeColor(word, color);
      return;
    }

    rules.set(word, { word, color });
    await this.saveToStorage(rules);
    this.refreshAllEditors();
  }

  async removeWord (word: string) {
    const rules = this.getRules()
    const existingHighlight = rules.get(word);

    if (existingHighlight) {
      rules.delete(word);
      await this.saveToStorage(rules);
      // this.cleanDecoration(Array.from(rules.values()))
      this.refreshAllEditors()
    }
  }

  async removeAll () {
    await this.saveToStorage(new Map());
    this.cleanAllDecorations();
    this.refreshAllEditors()
  }

  private cleanAllDecorations () {
    for (const decor of this.decorations.values()) {
      decor.dispose();
    }

    this.decorations.clear()
  }

  private cleanDecoration (activeRules: Highlight[]): void {
    const activeWords = new Set(activeRules.map((r) => r.word));
    for (const [word, decoration] of this.decorations.entries()) {
      if (!activeWords.has(word)) {
        decoration.dispose();
        this.decorations.delete(word);
      }
    }
  }

  refreshAllEditors () {
    vscode.window.visibleTextEditors.forEach(editor => this.applyHighlights(editor));
  }

  applyHighlights (editor: vscode.TextEditor) {
    if (!editor) return;

    const rules = this.getRules().values()
    for (const decor of this.decorations.values()) {
      editor.setDecorations(decor, []);
    }

    for (const { word, color } of rules) {
      // rules.forEach(highlight => {
      const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

      // Strictly matches standalone words or phrases without matching inside larger identifiers
      const regex = new RegExp(`(?<![\\w-])(${escaped})(?![\\w-])`, 'g');
      const ranges: vscode.DecorationOptions[] = [];
      const decoration = this.getOrCreateDecoration(word, color);
      for (let i = 0; i < editor.document.lineCount; i++) {
        const line = editor.document.lineAt(i);
        let match;
        while ((match = regex.exec(line.text)) !== null) {
          const startPos = new vscode.Position(i, match.index);
          const endPos = new vscode.Position(i, match.index + match[0].length);
          const range = new vscode.Range(startPos, endPos);
          ranges.push({ range });
        }
      }
      editor.setDecorations(decoration, ranges);
    }
  }

  dispose () {
    this.cleanAllDecorations();
  }

  public async cleanupLegacyStorage (): Promise<void> {
    await this.storage.update(HighlightService.STORAGE_KEY, undefined);
  }
}
