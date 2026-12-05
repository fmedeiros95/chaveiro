export type RunState = "success" | "failure" | "pending" | "skipped";

export function runState(status: string, conclusion: string | null): RunState {
  if (status !== "completed") return "pending";
  if (conclusion === "success") return "success";
  if (conclusion === "skipped" || conclusion === "neutral" || conclusion === "cancelled") return "skipped";
  return "failure";
}

export type LogKind = "plain" | "command" | "error" | "warning" | "notice" | "debug";
export type LogLine = { n: number; text: string; kind: LogKind };
/** Um `##[group]` do runner (com título) ou linhas soltas entre eles (sem título). */
export type LogBlock = { title: LogLine | null; lines: LogLine[] };

const STAMP = /^\uFEFF?\d{4}-\d\d-\d\dT[\d:.]+Z ?/;
// O runner escreve `##[error]`, mas comandos de ações em JS saem só como `[command]`.
const MARKER = /^(?:##)?\[(group|endgroup|command|error|warning|notice|debug)\]/;

/**
 * Lê o log do runner: tira o carimbo de hora, separa os `##[group]` em blocos e
 * marca comandos, erros e avisos. Com `lines`, só o fim (onde o erro costuma estar),
 * mantendo a numeração original. As cores ANSI ficam no texto.
 */
export function parseLog(log: string, lines = Infinity): LogBlock[] {
  const all = log.trimEnd().split("\n");
  const start = Math.max(0, all.length - lines);
  const blocks: LogBlock[] = [];
  let open: LogBlock | null = null;
  const loose = () => {
    const last = blocks.at(-1);
    if (last && !last.title) return last;
    const block: LogBlock = { title: null, lines: [] };
    blocks.push(block);
    return block;
  };

  all.slice(start).forEach((raw, i) => {
    const n = start + i + 1;
    let text = raw.replace(STAMP, "").replace(/\r$/, "");
    const match = MARKER.exec(text);
    const marker = match?.[1];
    if (match) text = text.slice(match[0].length);
    if (marker === "group") {
      open = { title: { n, text, kind: "plain" }, lines: [] };
      blocks.push(open);
    } else if (marker === "endgroup") {
      open = null;
    } else {
      (open ?? loose()).lines.push({ n, text, kind: (marker as LogKind | undefined) ?? "plain" });
    }
  });
  return blocks;
}

export type AnsiSegment = { text: string; color: number | null; bold: boolean; dim: boolean };

const ANSI = /\u001b\[([0-9;]*)([A-Za-z])/g;

/** Quebra o texto nas cores do terminal (só SGR: cor de frente, negrito e esmaecido). */
export function ansiSegments(text: string): AnsiSegment[] {
  const segments: AnsiSegment[] = [];
  let style = { color: null as number | null, bold: false, dim: false };
  let last = 0;
  const push = (end: number) => {
    if (end > last) segments.push({ text: text.slice(last, end), ...style });
  };
  for (const match of text.matchAll(ANSI)) {
    push(match.index);
    last = match.index + match[0].length;
    if (match[2] !== "m") continue;
    const codes = match[1] === "" ? [0] : match[1].split(";").map(Number);
    for (let i = 0; i < codes.length; i++) {
      const code = codes[i];
      if (code === 0) style = { color: null, bold: false, dim: false };
      else if (code === 1) style = { ...style, bold: true };
      else if (code === 2) style = { ...style, dim: true };
      else if (code === 22) style = { ...style, bold: false, dim: false };
      else if (code === 39) style = { ...style, color: null };
      else if ((code >= 30 && code <= 37) || (code >= 90 && code <= 97)) style = { ...style, color: code };
      else if (code === 38 || code === 48) i += codes[i + 1] === 5 ? 2 : 4; // 256 cores / RGB: ignora
    }
  }
  push(text.length);
  return segments;
}
