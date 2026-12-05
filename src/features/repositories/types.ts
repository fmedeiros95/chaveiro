export type Permission = "admin" | "write" | "read";

export type RepositoryRecord = {
  accountId: number;
  githubId: number;
  owner: string;
  ownerType: "User" | "Organization";
  name: string;
  description: string | null;
  private: boolean;
  fork: boolean;
  archived: boolean;
  language: string | null;
  htmlUrl: string;
  pushedAt: string | null;
  permission: Permission;
};

export type Organization = { accountId: number; login: string; avatarUrl: string };

/** Um repositório uma única vez, com todas as contas que chegam nele. */
export type Repository = Omit<RepositoryRecord, "accountId" | "permission"> & {
  access: { accountId: number; permission: Permission }[];
};
