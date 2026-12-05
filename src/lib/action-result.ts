export type ActionResult = { ok: true } | { ok: false; error: string };

export async function toActionResult(work: () => void | Promise<void>): Promise<ActionResult> {
  try {
    await work();
    return { ok: true };
  } catch (error) {
    console.error(error);
    return { ok: false, error: error instanceof Error ? error.message : "Algo deu errado." };
  }
}
