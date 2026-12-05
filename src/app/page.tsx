import { connection } from "next/server";
import { listAccounts } from "@/features/accounts/server/account-store";
import { Workspace } from "@/features/repositories/components/workspace";
import { mergeByRepository } from "@/features/repositories/lib/catalog";
import { listOrganizations, listRepositoryRecords } from "@/features/repositories/server/repository-store";

export default async function Home() {
  // Os dados mudam em tempo de execução; nunca pré-renderizar no build.
  await connection();
  // eslint-disable-next-line react-hooks/purity -- renderizado uma vez por requisição, no servidor
  const now = Date.now();
  return (
    <Workspace
      now={now}
      accounts={listAccounts()}
      organizations={listOrganizations()}
      repositories={mergeByRepository(listRepositoryRecords())}
    />
  );
}
