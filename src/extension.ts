// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from 'vscode';
import { HighlightService } from './highlight.service';

// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed
export function activate (context: vscode.ExtensionContext) {

	// Use the console to output diagnostic information (console.log) and errors (console.error)
	// This line of code will only be executed once when your extension is activated
	console.log('Congratulations, your extension "word-highlight" is now active!');

	const highlightService = new HighlightService(context.globalState);

	const addWordCmd = vscode.commands.registerCommand('word-highlight.addWord', async () => {
		const editor = vscode.window.activeTextEditor
		if (!editor) return

		const range = editor.selection.isEmpty ? editor.document.getWordRangeAtPosition(editor.selection.active) : editor.selection
		const word = range ? editor.document.getText(range) : ''

		const input = await vscode.window.showInputBox({ prompt: 'Enter a word to highlight and save', value: word });
		if (!input?.trim()) return

		const color = await vscode.window.showInputBox({
			prompt: 'Enter the highlight color. eg yellow, #333, rgba(255, 215, 0, 0.35). Leave blank for default color',
			placeHolder: 'Default color is yellow',
			value: HighlightService.DEFAULT_COLOR
		});

		if (color === undefined) return;

		await highlightService.addWord(input.trim(), color.trim());
	});

	const removeWordCmd = vscode.commands.registerCommand('word-highlight.removeWord', async () => {
		const rules = highlightService.getRules()

		const selected = await vscode.window.showQuickPick(Array.from(rules.keys()));

		if (!selected) return

		await highlightService.removeWord(selected)
	})

	const removeAllCmd = vscode.commands.registerCommand('word-highlight.removeAll', async () => {
		await highlightService.removeAll();
	});

	const changeColorCmd = vscode.commands.registerCommand('word-highlight.changeColor', async () => {
		const rules = highlightService.getRules()

		const selected = await vscode.window.showQuickPick(Array.from(rules.keys()));

		if (!selected) return

		const defaultColor = rules.get(selected)?.color ?? HighlightService.DEFAULT_COLOR

		const color = await vscode.window.showInputBox({
			prompt: 'Enter the highlight color. eg yellow, #333, rgba(255, 215, 0, 0.35). Leave blank for default color',
			placeHolder: 'Default color is yellow',
			value: defaultColor
		});

		if (color === undefined) return;

		await highlightService.changeColor(selected, color.trim());
	})

	const manageWordsCmd = vscode.commands.registerCommand('word-highlight.manageWords', async () => {
		const list = Array.from(highlightService.getRules().values())
		if (list.length === 0) {
			vscode.window.showInformationMessage('No highlighted words found.');
			return
		}
		const quickPick = vscode.window.createQuickPick();
		quickPick.title = 'Manage Highlighted Words';
		quickPick.placeholder = 'Click on edit icon to change color or trash icon to remove a word';
		quickPick.items = list.map(label => ({
			label: label.word,
			description: label.color,
			buttons: [
				{
					iconPath: new vscode.ThemeIcon('edit'),
					tooltip: 'Edit color'
				},
				{
					iconPath: new vscode.ThemeIcon('trash'),
					tooltip: 'Remove word'
				}
			]
		}));
		quickPick.onDidTriggerItemButton(async event => {
			if (event.button.tooltip === 'Edit color') {
				const color = await vscode.window.showInputBox({
					prompt: 'Change the highlight color. Leave blank for default color',
					placeHolder: 'Default color is yellow',
					value: event.item.description
				});
				if (color !== undefined) {
					await highlightService.changeColor(event.item.label, color.trim());
					quickPick.items = quickPick.items.map(i => i.label === event.item.label ? { ...i, description: color.trim() } : i);
				}
			} else if (event.button.tooltip === 'Remove word') {
				await highlightService.removeWord(event.item.label);
				highlightService.refreshAllEditors()
				quickPick.items = quickPick.items.filter(i => i.label !== event.item.label)

				if (quickPick.items.length === 0) {
					quickPick.hide();
				}
			}
		})
		quickPick.onDidHide(() => quickPick.dispose());
		quickPick.show();
	})


	// The command has been defined in the package.json file
	// Now provide the implementation of the command with registerCommand
	// The commandId parameter must match the command field in package.json
	const disposable = vscode.commands.registerCommand('word-highlight.helloWorld', () => {
		// The code you place here will be executed every time your command is executed
		// Display a message box to the user
		vscode.window.showInformationMessage('Hello World from word-highlight!');
	});

	context.subscriptions.push(highlightService, addWordCmd, removeWordCmd, removeAllCmd, changeColorCmd, manageWordsCmd, disposable,
		vscode.window.onDidChangeVisibleTextEditors(highlightService.refreshAllEditors.bind(highlightService)),
		vscode.window.onDidChangeActiveTextEditor(editor => {
			if (editor) {
				highlightService.applyHighlights(editor);
			}
		}),
		vscode.window.onDidChangeTextEditorSelection(event => {
			const editor = event.textEditor;
			if (editor) {
				highlightService.applyHighlights(editor);
			}
		})
	);

	highlightService.refreshAllEditors()
}

// This method is called when your extension is deactivated
export function deactivate () { }
