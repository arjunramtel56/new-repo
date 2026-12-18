import { PlanLimitError } from "@/lib/rbac";

// Return a short, safe message for the user. Database and server details stay
// in the server log, never in a URL or on the page.
export function safeErrorMessage(error: unknown, fallback: string) {
  if (error instanceof PlanLimitError) return error.message;

  const message = error instanceof Error ? error.message.trim() : "";
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code ?? "")
      : "";

  if (
    code.startsWith("P") ||
    /prisma|invalid `|database|connect|econn|etimedout|enotfound|timeout|raw query|does not exist|duplicate key|unique constraint|foreign key constraint|null constraint|sql/i.test(
      message,
    )
  ) {
    return fallback;
  }

  if (!message || message.length > 200 || message.includes("\n")) return fallback;
  return message;
}
