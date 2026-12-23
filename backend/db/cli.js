import dotenv from "dotenv";
import { openDatabase } from "../src/db.js";
import { migrate } from "./migrate.js";
import { seed } from "./seed.js";

dotenv.config();

const commands = {
  async migrate(db) {
    const applied = await migrate(db);
    console.log(applied.length ? `Applied: ${applied.join(", ")}` : "Already up to date.");
  },
  async seed(db) {
    console.log(`Seeded ${await seed(db)} listings.`);
  },
};

const command = commands[process.argv[2]];
if (!command) {
  console.error(`Usage: node db/cli.js <${Object.keys(commands).join("|")}>`);
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set. Copy .env.example to .env first.");
  process.exit(1);
}

const db = await openDatabase(process.env.DATABASE_URL);
try {
  await command(db);
} finally {
  await db.close();
}
