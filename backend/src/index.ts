import { Hono } from "hono";
import { cors } from "hono/cors";
import { serveStatic } from "hono/bun";
import { auth } from "./auth.js";
import { env } from "./env.js";
import brands from "./routes/brands.js";
import products from "./routes/products.js";
import productImages from "./routes/product-images.js";
import batches from "./routes/batches.js";
import posts from "./routes/posts.js";
import ai from "./routes/ai.js";
import instagram from "./routes/instagram.js";

const app = new Hono();

app.use(
  "*",
  cors({
    origin: (origin) => origin || "http://localhost:8000",
    credentials: true,
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  })
);

app.use("/uploads/*", serveStatic({ root: "../public" }));

app.on(["POST", "GET"], "/api/auth/**", (c) => auth.handler(c.req.raw));

app.route("/api/brands", brands);
app.route("/api/products", products);
app.route("/api/product-images", productImages);
app.route("/api/batches", batches);
app.route("/api/posts", posts);
app.route("/api/ai", ai);
app.route("/api/instagram", instagram);

app.get("/api/health", (c) => c.json({ data: { status: "ok" } }));

console.log(`PostWeekly API running on port ${env.PORT} (HTTPS)`);

export default {
  port: Number(env.PORT),
  fetch: app.fetch,
  idleTimeout: 120,
  tls: {
    key: Bun.file(import.meta.dir + "/../key.pem"),
    cert: Bun.file(import.meta.dir + "/../cert.pem"),
  },
};
