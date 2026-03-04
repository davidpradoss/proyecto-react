import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, "..");

const sourceDataFile = path.join(backendRoot, "data.json");
const tempDir = path.join(backendRoot, ".tmp");
const targetDataFile = path.join(tempDir, "e2e-data.json");

await fs.mkdir(tempDir, { recursive: true });
await fs.copyFile(sourceDataFile, targetDataFile);

process.env.PORT = process.env.PORT ?? "4010";
process.env.DATA_FILE = targetDataFile;
process.env.JWT_SECRET = process.env.JWT_SECRET ?? "clave-jwt-e2e";

await import("../src/server.js");
