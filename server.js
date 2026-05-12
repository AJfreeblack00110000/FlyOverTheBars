const crypto = require("crypto");
const fs = require("fs");
const http = require("http");
const path = require("path");
const vm = require("vm");

const ROOT = __dirname;
const PORT = Number(process.env.PORT || 4173);
const ADMIN_USER = process.env.FOTB_ADMIN_USER || "ajsc";
const ADMIN_PASSWORD = process.env.FOTB_ADMIN_PASSWORD || "@Jsc2026";
const CONTENT_FILE = path.join(ROOT, "data", "content.json");
const GENERATED_FILE = path.join(ROOT, "assets", "js", "generated-content.js");
const UPLOAD_DIR = path.join(ROOT, "assets", "uploads");
const sessions = new Set();

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

function readDefaultContent() {
  const file = fs.readFileSync(path.join(ROOT, "assets", "js", "default-content.js"), "utf8");
  const context = { window: {} };
  vm.createContext(context);
  vm.runInContext(file, context);
  return context.window.FOTB_DEFAULT_CONTENT;
}

function readContent() {
  if (fs.existsSync(CONTENT_FILE)) {
    return JSON.parse(fs.readFileSync(CONTENT_FILE, "utf8"));
  }
  return readDefaultContent();
}

function writeContent(content) {
  fs.mkdirSync(path.dirname(CONTENT_FILE), { recursive: true });
  fs.writeFileSync(CONTENT_FILE, JSON.stringify(content, null, 2));
  const safeJson = JSON.stringify(content, null, 2)
    .replace(/<\/script/gi, "<\\/script")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
  fs.writeFileSync(GENERATED_FILE, `window.FOTB_SAVED_CONTENT = ${safeJson};\n`);
}

function sendJson(res, status, payload, headers = {}) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", ...headers });
  res.end(JSON.stringify(payload));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 8_000_000) {
        reject(new Error("Payload demasiado grande."));
        req.destroy();
      }
    });
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (error) {
        reject(new Error("JSON invalido."));
      }
    });
  });
}

function getSession(req) {
  const cookie = req.headers.cookie || "";
  const match = cookie.match(/(?:^|;\s*)fotb_session=([^;]+)/);
  return match ? match[1] : "";
}

function isAuthenticated(req) {
  return sessions.has(getSession(req));
}

function requireAuth(req, res) {
  if (isAuthenticated(req)) return true;
  sendJson(res, 401, { ok: false, error: "No autorizado." });
  return false;
}

async function handleApi(req, res) {
  try {
    if (req.method === "POST" && req.url === "/api/login") {
      const body = await parseBody(req);
      if (body.username === ADMIN_USER && body.password === ADMIN_PASSWORD) {
        const token = crypto.randomBytes(32).toString("hex");
        sessions.add(token);
        sendJson(res, 200, { ok: true }, {
          "Set-Cookie": `fotb_session=${token}; HttpOnly; SameSite=Lax; Path=/`
        });
        return;
      }
      sendJson(res, 401, { ok: false, error: "Usuario o contrasena incorrectos." });
      return;
    }

    if (req.method === "POST" && req.url === "/api/logout") {
      sessions.delete(getSession(req));
      sendJson(res, 200, { ok: true }, {
        "Set-Cookie": "fotb_session=; Max-Age=0; HttpOnly; SameSite=Lax; Path=/"
      });
      return;
    }

    if (req.method === "GET" && req.url === "/api/session") {
      sendJson(res, 200, { ok: true, authenticated: isAuthenticated(req) });
      return;
    }

    if (req.method === "GET" && req.url === "/api/content") {
      sendJson(res, 200, readContent());
      return;
    }

    if (req.method === "PUT" && req.url === "/api/content") {
      if (!requireAuth(req, res)) return;
      const body = await parseBody(req);
      writeContent(body);
      sendJson(res, 200, { ok: true });
      return;
    }

    if (req.method === "POST" && req.url === "/api/upload") {
      if (!requireAuth(req, res)) return;
      const body = await parseBody(req);
      const match = String(body.dataUrl || "").match(/^data:(image\/(?:png|jpeg|webp));base64,(.+)$/);
      if (!match) {
        sendJson(res, 400, { ok: false, error: "Imagen invalida." });
        return;
      }
      const ext = match[1] === "image/jpeg" ? ".jpg" : `.${match[1].split("/")[1]}`;
      const baseName = String(body.filename || "imagen").replace(/[^a-z0-9_-]+/gi, "-").slice(0, 50) || "imagen";
      const filename = `${Date.now()}-${baseName}${ext}`;
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
      fs.writeFileSync(path.join(UPLOAD_DIR, filename), Buffer.from(match[2], "base64"));
      sendJson(res, 200, { ok: true, path: `assets/uploads/${filename}` });
      return;
    }

    sendJson(res, 404, { ok: false, error: "Ruta API no encontrada." });
  } catch (error) {
    sendJson(res, 500, { ok: false, error: error.message });
  }
}

function serveStatic(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = decodeURIComponent(url.pathname);
  const requested = pathname === "/" ? "/index.html" : pathname;
  const filePath = path.normalize(path.join(ROOT, requested));

  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, data) => {
    if (error) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("No encontrado");
      return;
    }

    res.writeHead(200, { "Content-Type": mimeTypes[path.extname(filePath)] || "application/octet-stream" });
    res.end(data);
  });
}

fs.mkdirSync(path.dirname(GENERATED_FILE), { recursive: true });
if (!fs.existsSync(GENERATED_FILE)) {
  fs.writeFileSync(GENERATED_FILE, "window.FOTB_SAVED_CONTENT = null;\n");
}

http.createServer((req, res) => {
  if (req.url.startsWith("/api/")) {
    handleApi(req, res);
    return;
  }
  serveStatic(req, res);
}).listen(PORT, () => {
  console.log(`Fly Over The Bars listo en http://localhost:${PORT}`);
});
