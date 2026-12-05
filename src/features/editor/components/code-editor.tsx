"use client";

import * as monaco from "monaco-editor";
import { useEffect, useRef } from "react";

// Cada linguagem com serviço próprio roda num worker; o resto usa o do editor.
self.MonacoEnvironment = {
  getWorker(_id, label) {
    if (label === "json") return new Worker(new URL("../workers/json.worker.ts", import.meta.url), { type: "module" });
    if (label === "css" || label === "scss" || label === "less") {
      return new Worker(new URL("../workers/css.worker.ts", import.meta.url), { type: "module" });
    }
    if (label === "html" || label === "handlebars" || label === "razor") {
      return new Worker(new URL("../workers/html.worker.ts", import.meta.url), { type: "module" });
    }
    if (label === "typescript" || label === "javascript") {
      return new Worker(new URL("../workers/ts.worker.ts", import.meta.url), { type: "module" });
    }
    return new Worker(new URL("../workers/editor.worker.ts", import.meta.url), { type: "module" });
  },
};

// Sem o resto do projeto, a checagem de tipos só acusaria imports "faltando".
for (const defaults of [monaco.typescript.typescriptDefaults, monaco.typescript.javascriptDefaults]) {
  defaults.setDiagnosticsOptions({ noSemanticValidation: true, noSyntaxValidation: false });
  defaults.setCompilerOptions({
    target: monaco.typescript.ScriptTarget.ESNext,
    module: monaco.typescript.ModuleKind.ESNext,
    jsx: monaco.typescript.JsxEmit.Preserve,
    allowJs: true,
    allowNonTsExtensions: true,
  });
}

const uriOf = (path: string) => monaco.Uri.from({ scheme: "file", path: `/${path}` });
const originalUriOf = (path: string) => monaco.Uri.from({ scheme: "original", path: `/${path}` });

function modelFor(uri: monaco.Uri, text: string): monaco.editor.ITextModel {
  const model = monaco.editor.getModel(uri) ?? monaco.editor.createModel(text, undefined, uri);
  // Descartar uma mudança (ou um commit de fora) troca o texto por baixo do editor.
  if (model.getValue() !== text) model.setValue(text);
  return model;
}

const dark = () => window.matchMedia("(prefers-color-scheme: dark)").matches;

export type Cursor = { line: number; column: number; language: string };

type Props = {
  path: string;
  text: string;
  /** Com o original, mostra lado a lado o que mudou. */
  original?: string;
  readOnly: boolean;
  onChange: (path: string, value: string) => void;
  onCursor: (cursor: Cursor) => void;
  onSave: () => void;
  onQuickOpen: () => void;
};

export function CodeEditor({ path, text, original, readOnly, onChange, onCursor, onSave, onQuickOpen }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<monaco.editor.IStandaloneCodeEditor | monaco.editor.IStandaloneDiffEditor | null>(null);
  const views = useRef(new Map<string, monaco.editor.ICodeEditorViewState | null>());
  const callbacks = useRef({ onChange, onCursor, onSave, onQuickOpen });
  const diff = original !== undefined;

  useEffect(() => {
    callbacks.current = { onChange, onCursor, onSave, onQuickOpen };
  });

  // Um editor por modo; trocar de arquivo só troca o modelo.
  useEffect(() => {
    const element = host.current!;
    const fontFamily = getComputedStyle(document.documentElement).getPropertyValue("--font-code").trim() || "monospace";
    const options = { automaticLayout: true, fontFamily, fontSize: 13, minimap: { enabled: !diff }, scrollBeyondLastLine: false, tabSize: 2 };
    const created = diff
      ? monaco.editor.createDiffEditor(element, { ...options, renderSideBySide: element.clientWidth > 700, originalEditable: false })
      : monaco.editor.create(element, options);
    monaco.editor.setTheme(dark() ? "vs-dark" : "vs");
    const code = diff ? (created as monaco.editor.IStandaloneDiffEditor).getModifiedEditor() : (created as monaco.editor.IStandaloneCodeEditor);
    code.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => callbacks.current.onSave());
    code.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyP, () => callbacks.current.onQuickOpen());
    const report = () => {
      const position = code.getPosition();
      const model = code.getModel();
      if (position && model) callbacks.current.onCursor({ line: position.lineNumber, column: position.column, language: model.getLanguageId() });
    };
    const subscriptions = [
      code.onDidChangeModelContent(() => {
        const model = code.getModel();
        if (model) callbacks.current.onChange(model.uri.path.slice(1), model.getValue());
      }),
      code.onDidChangeCursorPosition(report),
      code.onDidChangeModel(report),
    ];
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    const retheme = () => monaco.editor.setTheme(dark() ? "vs-dark" : "vs");
    scheme.addEventListener("change", retheme);
    editor.current = created;
    return () => {
      scheme.removeEventListener("change", retheme);
      subscriptions.forEach((s) => s.dispose());
      created.dispose();
      editor.current = null;
    };
  }, [diff]);

  useEffect(() => {
    const current = editor.current;
    if (!current) return;
    const model = modelFor(uriOf(path), text);
    if (diff) {
      const diffEditor = current as monaco.editor.IStandaloneDiffEditor;
      const before = modelFor(originalUriOf(path), original ?? "");
      monaco.editor.setModelLanguage(before, model.getLanguageId());
      if (diffEditor.getModel()?.modified !== model || diffEditor.getModel()?.original !== before) {
        diffEditor.setModel({ original: before, modified: model });
      }
      diffEditor.updateOptions({ readOnly });
      return;
    }
    const code = current as monaco.editor.IStandaloneCodeEditor;
    if (code.getModel() !== model) {
      const previous = code.getModel();
      if (previous) views.current.set(previous.uri.path, code.saveViewState());
      code.setModel(model);
      const view = views.current.get(model.uri.path);
      if (view) code.restoreViewState(view);
      code.focus();
    }
    code.updateOptions({ readOnly });
  }, [path, text, original, diff, readOnly]);

  return <div ref={host} className="size-full" />;
}
