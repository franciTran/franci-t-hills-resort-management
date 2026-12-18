import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const backendDirectory = join(root, "backend");
const apiBase = "http://127.0.0.1:5000";
const children = new Set();

function start(script, cwd) {
  const child = spawn(process.execPath, [script], { cwd, stdio: "inherit" });
  children.add(child);
  child.once("exit", () => children.delete(child));
  return child;
}

function stop() {
  for (const child of children) child.kill();
}

process.once("SIGINT", stop);
process.once("SIGTERM", stop);
process.once("exit", stop);

async function check(path) {
  try {
    const response = await fetch(`${apiBase}${path}`, { signal: AbortSignal.timeout(1500) });
    return response.ok ? "ready" : `HTTP ${response.status}`;
  } catch {
    return "offline";
  }
}

async function existingFrontend() {
  for (const host of ["localhost", "127.0.0.1"]) {
    try {
      const response = await fetch(`http://${host}:5173/`, { signal: AbortSignal.timeout(1500) });
      if (!response.ok) continue;
      const html = await response.text();
      const lower = html.toLowerCase();
      if ((lower.includes("<title>franci.t hills golf & resort</title>") || lower.includes("<title>franci-t-hills-golf-and-resort</title>")) && html.includes("/src/main.jsx")) return true;
    } catch {
      // Vite may be listening on the other localhost address family.
    }
  }
  return false;
}

let backend;
if ((await check("/")) !== "ready") {
  backend = start(join(backendDirectory, "server.js"), backendDirectory);
}

let catalogStatus = "offline";
for (let attempt = 0; attempt < 30; attempt += 1) {
  if (backend && backend.exitCode !== null) break;
  catalogStatus = await check("/api/catalog/rooms");
  if (catalogStatus === "ready") break;
  await wait(500);
}

if (catalogStatus !== "ready") {
  console.error(`\nKhông thể tải danh mục phòng từ API (${catalogStatus}). Kiểm tra MySQL, backend/.env và log backend ở trên.`);
  stop();
  process.exitCode = 1;
} else {
  if (await existingFrontend()) {
    console.log("API đã sẵn sàng. Giao diện project đang chạy tại http://localhost:5173; dùng lại giao diện này. Tải lại trang /rooms.");
    if (backend) await new Promise((resolve) => backend.once("exit", resolve));
  } else {
    console.log("API và danh mục phòng đã sẵn sàng. Đang mở giao diện...");
    const frontend = start(join(root, "node_modules", "vite", "bin", "vite.js"), root);
    frontend.once("exit", (code) => {
      stop();
      if (process.exitCode !== 1) process.exitCode = code ?? 1;
    });
    backend?.once("exit", (code) => {
      if (frontend.exitCode === null) {
        console.error(`Backend đã dừng (${code ?? "unknown"}). Dừng giao diện để tránh hiển thị danh mục trống.`);
        frontend.kill();
        process.exitCode = 1;
      }
    });
  }
}
