#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const webDir = path.join(rootDir, "moodboard_2026");

function main() {
  const args = process.argv.slice(2);
  const dev = args.includes("--dev");
  const portIndex = args.indexOf("--port");
  const hostIndex = args.indexOf("--host");
  const port = portIndex >= 0 ? args[portIndex + 1] : process.env.PORT || "3000";
  const host = hostIndex >= 0 ? args[hostIndex + 1] : process.env.HOST || "127.0.0.1";

  if (dev) {
    execFileSync("pnpm", ["run", "dev", "--", "--host", host, "--port", port], { cwd: webDir, stdio: "inherit" });
    return;
  }

  execFileSync("pnpm", ["run", "build"], { cwd: webDir, stdio: "inherit" });
  execFileSync("node", ["dist/index.js"], {
    cwd: webDir,
    stdio: "inherit",
    env: {
      ...process.env,
      HOST: host,
      PORT: port,
      NODE_ENV: "production",
    },
  });
}

main();
