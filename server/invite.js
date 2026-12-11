import "dotenv/config";
import { randomBytes } from "node:crypto";
import { openDb } from "./db.js";

const role = process.argv[2] === "moderator" ? "moderator" : "member";
const code = randomBytes(8).toString("hex");
openDb(process.env.DATABASE_PATH).prepare("INSERT INTO invites (code, role) VALUES (?, ?)").run(code, role);
console.log(`One-time ${role} invite code: ${code}`);
