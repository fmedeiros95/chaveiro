import "server-only";
import { db } from "@/server/db";

export const listFavorites = (): number[] =>
  db().prepare("SELECT github_id AS id FROM favorites").all().map((row) => row.id as number);

export function setFavorite(githubId: number, favorite: boolean): void {
  db()
    .prepare(favorite ? "INSERT OR IGNORE INTO favorites VALUES (?)" : "DELETE FROM favorites WHERE github_id = ?")
    .run(githubId);
}
