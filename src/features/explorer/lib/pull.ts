type User = { login: string } | null;

export type TimelineItem = {
  key: string;
  author: string;
  date: string;
  body: string;
  review?: "approved" | "changes" | "commented" | "dismissed";
  file?: { path: string; hunk: string };
};

const REVIEW = { APPROVED: "approved", CHANGES_REQUESTED: "changes", COMMENTED: "commented", DISMISSED: "dismissed" } as const;

export function buildTimeline(
  comments: { id: number; user: User; body: string | null; created_at: string }[],
  reviews: { id: number; user: User; body: string | null; state: string; submitted_at?: string }[],
  lineComments: { id: number; user: User; body: string; created_at: string; path: string; diff_hunk: string }[],
): TimelineItem[] {
  const items: TimelineItem[] = [
    ...comments.map((c) => ({ key: `c${c.id}`, author: c.user?.login ?? "?", date: c.created_at, body: c.body ?? "" })),
    ...reviews.flatMap((r) => {
      const review = REVIEW[r.state as keyof typeof REVIEW];
      // Rascunhos não aparecem; revisão "comentou" sem texto só repete os comentários de linha.
      if (!review || !r.submitted_at || (review === "commented" && !r.body)) return [];
      return [{ key: `r${r.id}`, author: r.user?.login ?? "?", date: r.submitted_at, body: r.body ?? "", review }];
    }),
    ...lineComments.map((c) => ({
      key: `l${c.id}`,
      author: c.user?.login ?? "?",
      date: c.created_at,
      body: c.body,
      file: { path: c.path, hunk: c.diff_hunk.split("\n").slice(-4).join("\n") },
    })),
  ];
  return items.sort((a, b) => a.date.localeCompare(b.date));
}

export type RawContext =
  | { __typename: "CheckRun"; name: string; status: string; conclusion: string | null; detailsUrl: string | null }
  | { __typename: "StatusContext"; context: string; state: string; targetUrl: string | null };

export type Check = { name: string; state: "success" | "failure" | "pending" | "skipped"; url: string | null };

export function toChecks(contexts: RawContext[]): Check[] {
  const order = { failure: 0, pending: 1, success: 2, skipped: 3 };
  return contexts
    .map((context): Check => {
      const run = context.__typename === "CheckRun";
      const result = run ? (context.status === "COMPLETED" ? context.conclusion : "PENDING") : context.state;
      const state =
        result === "SUCCESS" ? "success"
        : result === "PENDING" || result === "EXPECTED" ? "pending"
        : result === "SKIPPED" || result === "NEUTRAL" ? "skipped"
        : "failure";
      const url = run ? context.detailsUrl : context.targetUrl;
      // O link vem de integrações de terceiros: só endereços https.
      return { name: run ? context.name : context.context, state, url: url?.startsWith("https://") ? url : null };
    })
    .sort((a, b) => order[a.state] - order[b.state]);
}
