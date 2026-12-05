"use client";

import { createContext, useContext } from "react";

export type RepoInfo = {
  fullName: string;
  description: string | null;
  language: string | null;
  private: boolean;
  pushedAt: string | null;
  ciState: "success" | "failure" | "pending" | null;
  access: { login: string; permission: "admin" | "write" | "read" }[];
};

type Directory = { repos: Record<number, RepoInfo>; logins: string[]; now: number };

const Context = createContext<Directory>({ repos: {}, logins: [], now: 0 });

/** O que os cartões precisam saber, carregado uma vez no layout. Nunca inclui tokens. */
export function DirectoryProvider({ value, children }: { value: Directory; children: React.ReactNode }) {
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export const useDirectory = () => useContext(Context);
