// Runs once when the Next.js server starts, before it handles requests.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  // `next build` must work without secrets or a database.
  if (process.env.NEXT_PHASE === "phase-production-build") return;

  const required = ["DATABASE_URL", "BETTER_AUTH_SECRET", "BETTER_AUTH_URL"];
  const missing = required.filter((name) => !process.env[name]?.trim());
  if (missing.length > 0) {
    // Do not exit. An exit makes hosts such as Coolify restart the container in
    // a loop. Keep the server up and print the missing names so they can be
    // fixed in the hosting panel.
    console.error(
      `[startup] Missing required environment variables: ${missing.join(", ")}. Set them in the hosting panel. The server will keep running, but login, signup and database pages will not work until they are set.`,
    );
  }
}
