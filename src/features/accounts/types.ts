/** O que o navegador pode saber de uma conta. O token nunca entra aqui. */
export type Account = {
  id: number;
  login: string;
  avatarUrl: string;
  warning: string | null;
  syncedAt: string | null;
  sshHost: string;
  /** Valor de credential.helper do git; aponta para o script, não contém o token. */
  credentialHelper: string;
};
