/** O que o navegador pode saber de uma conta. O token nunca entra aqui. */
export type Account = {
  id: number;
  login: string;
  avatarUrl: string;
  warning: string | null;
  syncedAt: string | null;
  sshHost: string;
  /** Nulo quando o token não expira ou ainda não foi sincronizado. */
  tokenExpiresAt: string | null;
  /** Valor de credential.helper do git; aponta para o script, não contém o token. */
  credentialHelper: string;
};
