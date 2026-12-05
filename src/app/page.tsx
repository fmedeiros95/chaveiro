import { connection } from "next/server";
import { listAccounts } from "@/features/accounts/server/account-store";
import { Workspace } from "@/features/repositories/components/workspace";
import { mergeByRepository } from "@/features/repositories/lib/catalog";
import { listOrganizations, listRepositoryRecords } from "@/features/repositories/server/repository-store";

export default async function Home() {
  // Os dados mudam em tempo de execução; nunca pré-renderizar no build.
  await connection();
  return (
    <Workspace
      accounts={listAccounts()}
      organizations={listOrganizations()}
      repositories={mergeByRepository(listRepositoryRecords())}
    />
  );
}
