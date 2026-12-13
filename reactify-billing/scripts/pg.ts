// Starts a project-local PostgreSQL server. No root needed.
import EmbeddedPostgres from "embedded-postgres";
import path from "node:path";

const dataDir = path.join(process.cwd(), ".pgdata");

const pg = new EmbeddedPostgres({
  databaseDir: dataDir,
  user: "reactify",
  password: "reactify",
  port: 54329,
  persistent: true,
  onLog: () => {},
});

async function main() {
  try {
    await pg.initialise();
    console.log("postgres: initialised");
  } catch {
    console.log("postgres: data dir exists, skip init");
  }
  await pg.start();
  try {
    await pg.createDatabase("reactify");
    console.log("postgres: database reactify created");
  } catch {
    console.log("postgres: database reactify exists");
  }
  console.log("postgres: ready on port 54329");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

setInterval(() => {}, 1 << 30);
