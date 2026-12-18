// A message that is safe to show to the user. All other errors are hidden.
export class UserError extends Error {}

export function safeErrorMessage(error: unknown, fallback: string) {
  return error instanceof UserError ? error.message : fallback;
}
