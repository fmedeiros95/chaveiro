import { connection } from "next/server";
import { CloneList } from "@/features/local/components/clone-list";
import { listClones } from "@/features/local/server/clones";
import { projectsDir } from "@/features/settings/server/settings-store";

export default async function ClonesPage() {
  await connection();
  const root = projectsDir();
  return <CloneList key={root} root={root} clones={await listClones()} />;
}
