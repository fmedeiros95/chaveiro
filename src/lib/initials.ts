/** "Maria da Silva" vira "MS", "ana" vira "A"; sem letra nem número, "?". */
export function initials(name: string): string {
  const words = name.match(/[\p{L}\p{N}]+/gu);
  if (!words) return "?";
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked.map((w) => [...w][0].toUpperCase()).join("");
}
