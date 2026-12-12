import { spawn } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import { setTimeout as delay } from "node:timers/promises";
import { readConfig } from "../auth-service/config.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
let children = [];
let stopping = false;

function stop(code = 0) {
  if (stopping) {
    return;
  }
  stopping = true;
  process.exitCode = code;
  for (const child of children) {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill("SIGTERM");
    }
  }
}

function launch(label, args) {
  const child = spawn(process.execPath, args, { cwd: root, stdio: "inherit" });
  children.push(child);
  child.on("error", () => {
    console.error(`Could not start ${label}.`);
    stop(1);
  });
  child.on("exit", (code, signal) => {
    if (stopping) {
      return;
    }
    console.error(`${label} stopped (${code ?? signal}). Closing development services.`);
    stop(code || 1);
  });
  return child;
}

async function isHealthy(port) {
  try {
    const response = await fetch(`http://127.0.0.1:${port}/health`, {
      signal: AbortSignal.timeout(500),
    });
    return response.ok && (await response.json()).status === "OK";
  } catch {
    return false;
  }
}

process.on("SIGINT", () => stop());
process.on("SIGTERM", () => stop());

try {
  if (!existsSync(new URL("../auth-service/node_modules/better-auth", import.meta.url))) {
    throw new Error(
      "Install authentication dependencies first: pnpm --dir auth-service install --frozen-lockfile",
    );
  }
  const envFile = new URL("../.env.local", import.meta.url);
  const local = existsSync(envFile) ? parseEnv(readFileSync(envFile, "utf8")) : {};
  const config = readConfig({ ...local, ...process.env });
  if (await isHealthy(config.port)) {
    throw new Error(
      `Port ${config.port} already has a responding service. Stop it before running pnpm dev, or use pnpm dev:web if the identity service is already running.`,
    );
  }
  launch("LinkPulse identity service", ["--watch", "auth-service/server.mjs"]);
  const deadline = Date.now() + 12000;
  while (!stopping && Date.now() < deadline) {
    if (await isHealthy(config.port)) {
      break;
    }
    await delay(200);
  }
  if (stopping) {
    // The child already reported its startup error.
  } else if (!(await isHealthy(config.port))) {
    throw new Error("Identity service did not become ready. Check its startup output.");
  } else {
    console.log("Identity service is ready. Starting Vite...");
    launch("Vite", ["node_modules/vite/bin/vite.js", ...process.argv.slice(2)]);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : "Development startup failed.");
  stop(1);
}
