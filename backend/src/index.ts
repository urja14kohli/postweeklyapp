import { Hono } from "hono";
import { cors } from "hono/cors";
import { serveStatic } from "hono/bun";
import { auth } from "./auth.js";
import { env } from "./env.js";
import brands from "./routes/brands.js";
import products from "./routes/products.js";
import productImages from "./routes/product-images.js";
import plans from "./routes/plans.js";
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

app.get("/robots.txt", (c) =>
  c.text(
    [
      "User-agent: facebookexternalhit",
      "Allow: /",
      "",
      "User-agent: *",
      "Disallow: /api/auth/",
      "Allow: /api/posts/",
      "Allow: /uploads/",
    ].join("\n"),
    200,
    { "Content-Type": "text/plain" }
  )
);

app.on(["POST", "GET"], "/api/auth/*", (c) => {
  console.log("Auth request:", c.req.raw.method, c.req.raw.url);
  return auth.handler(c.req.raw);
});

app.route("/api/brands", brands);
app.route("/api/products", products);
app.route("/api/product-images", productImages);
app.route("/api/plans", plans);
app.route("/api/posts", posts);
app.route("/api/ai", ai);
app.route("/api/instagram", instagram);

app.get("/api/health", (c) => c.json({ data: { status: "ok", url: c.req.raw.url, method: c.req.raw.method } }));

const useHttp = env.USE_HTTP === "true";

console.log(`postweekly API running on port ${env.PORT} (${useHttp ? "HTTP" : "HTTPS"})`);

export default useHttp
  ? {
      port: Number(env.PORT),
      fetch: app.fetch,
      idleTimeout: 120,
    }
  : {
      port: Number(env.PORT),
      fetch: app.fetch,
      idleTimeout: 120,
      tls: {
        key: Bun.file(import.meta.dir + "/../key.pem"),
        cert: Bun.file(import.meta.dir + "/../cert.pem"),
      },
    };
