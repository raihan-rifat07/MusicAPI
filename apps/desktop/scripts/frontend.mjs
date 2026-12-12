// Runs the Vite frontend (../../frontend) for Tauri's beforeDev/BuildCommand.
//
// The desktop app is a shell: all API calls go to the hosted MusicAPI
// backend, so the frontend must be built with VITE_API_BASE pointing at it.
// An explicitly set VITE_API_BASE (env var / CI variable) always wins; the
// production deployment is only the default. A Node script is used instead
// of `VITE_API_BASE=... npm run build` so this also works on Windows.
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const mode = process.argv[2] === "dev" ? "dev" : "build";
const frontendDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../frontend",
);

const env = {
  ...process.env,
  VITE_API_BASE:
    process.env.VITE_API_BASE || "https://musicapi-theta-inky.vercel.app",
};

const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const child = spawn(npm, ["run", mode], {
  cwd: frontendDir,
  env,
  stdio: "inherit",
  shell: process.platform === "win32",
});

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code ?? 1);
});
