const COLORS = 6;

/** A cor segue o id, então não muda quando outra conta é removida. */
export const accountColor = (accountId: number) => `var(--key-${(accountId - 1) % COLORS})`;
