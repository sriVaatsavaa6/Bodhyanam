import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};

const MEDIA_EXTS = new Set([".jpg", ".png", ".webp", ".svg", ".ico", ".mp4", ".webm"]);

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
  const relPath = urlPath === "/" ? "/index.html" : urlPath;

  let filePath = path.join(__dirname, relPath);
  if (!path.extname(filePath) && fs.existsSync(`${filePath}.html`)) {
    filePath = `${filePath}.html`;
  }

  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(__dirname)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.stat(resolved, (statErr, stats) => {
    if (statErr || !stats.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("404 Not Found");
      return;
    }

    const etag = `W/"${stats.size}-${Math.floor(stats.mtimeMs)}"`;
    const ext = path.extname(resolved).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    const isMedia = MEDIA_EXTS.has(ext);
    const cacheHeader = isMedia ? "public, max-age=86400" : "no-cache";
    const totalSize = stats.size;
    const isHead = req.method === "HEAD";

    if (req.headers["if-none-match"] === etag) {
      res.writeHead(304, { ETag: etag, "Cache-Control": cacheHeader });
      res.end();
      return;
    }

    const rangeHeader = req.headers.range;
    if (rangeHeader) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
      if (!match) {
        res.writeHead(416, { "Content-Range": `bytes */${totalSize}` });
        res.end();
        return;
      }

      let start = match[1] ? Number.parseInt(match[1], 10) : NaN;
      let end = match[2] ? Number.parseInt(match[2], 10) : NaN;

      if (Number.isNaN(start) && !Number.isNaN(end)) {
        // Suffix range: bytes=-500
        start = Math.max(0, totalSize - end);
        end = totalSize - 1;
      } else {
        if (Number.isNaN(start)) start = 0;
        if (Number.isNaN(end) || end >= totalSize) end = totalSize - 1;
      }

      if (start < 0 || start >= totalSize || start > end) {
        res.writeHead(416, { "Content-Range": `bytes */${totalSize}` });
        res.end();
        return;
      }

      const chunkSize = end - start + 1;
      res.writeHead(206, {
        "Content-Type": contentType,
        "Content-Length": chunkSize,
        "Content-Range": `bytes ${start}-${end}/${totalSize}`,
        "Accept-Ranges": "bytes",
        ETag: etag,
        "Cache-Control": cacheHeader,
      });

      if (isHead) {
        res.end();
        return;
      }

      const stream = fs.createReadStream(resolved, { start, end });
      stream.on("error", () => {
        if (!res.headersSent) {
          res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
        }
        res.end();
      });
      stream.pipe(res);
      return;
    }

    res.writeHead(200, {
      "Content-Type": contentType,
      "Content-Length": totalSize,
      "Accept-Ranges": "bytes",
      ETag: etag,
      "Cache-Control": cacheHeader,
    });

    if (isHead) {
      res.end();
      return;
    }

    const stream = fs.createReadStream(resolved);
    stream.on("error", () => {
      if (!res.headersSent) {
        res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      }
      res.end();
    });
    stream.pipe(res);
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Divine Peace (HTML/CSS/JS) running at http://localhost:${PORT}`);
});
