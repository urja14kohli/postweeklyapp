import { Hono } from "hono";
import { prisma } from "../db.js";
import { auth } from "../auth.js";
import { createProductSchema, updateProductSchema } from "../types.js";

const products = new Hono();

async function getUser(c: any) {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session?.user) return null;
  return session.user;
}

products.get("/:brandId", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const brand = await prisma.brand.findFirst({
    where: { id: c.req.param("brandId"), userId: user.id },
  });
  if (!brand) return c.json({ error: { message: "Brand not found", code: "NOT_FOUND" } }, 404);

  const brandProducts = await prisma.product.findMany({
    where: { brandId: brand.id },
    include: { 
      images: true,
      posts: { select: { id: true, status: true, imageUrl: true, createdAt: true, scheduledAt: true } }
    },
    orderBy: { createdAt: "desc" },
  });

  return c.json({ data: brandProducts });
});

products.post("/:brandId", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const brand = await prisma.brand.findFirst({
    where: { id: c.req.param("brandId"), userId: user.id },
  });
  if (!brand) return c.json({ error: { message: "Brand not found", code: "NOT_FOUND" } }, 404);

  const body = await c.req.json();
  const parsed = createProductSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message || "Invalid input";
    return c.json({ error: { message, code: "VALIDATION_ERROR" } }, 400);
  }

  const product = await prisma.product.create({
    data: { ...parsed.data, brandId: brand.id },
    include: { 
      images: true,
      posts: { select: { id: true, status: true, imageUrl: true, createdAt: true, scheduledAt: true } }
    },
  });

  return c.json({ data: product }, 201);
});

products.patch("/:brandId/:productId", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const product = await prisma.product.findFirst({
    where: {
      id: c.req.param("productId"),
      brand: { id: c.req.param("brandId"), userId: user.id },
    },
  });
  if (!product) return c.json({ error: { message: "Product not found", code: "NOT_FOUND" } }, 404);

  const body = await c.req.json();
  const parsed = updateProductSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message || "Invalid input";
    return c.json({ error: { message, code: "VALIDATION_ERROR" } }, 400);
  }

  const updated = await prisma.product.update({
    where: { id: product.id },
    data: parsed.data,
    include: { 
      images: true,
      posts: { select: { id: true, status: true, imageUrl: true, createdAt: true, scheduledAt: true } }
    },
  });

  return c.json({ data: updated });
});

products.delete("/:brandId/:productId", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const product = await prisma.product.findFirst({
    where: {
      id: c.req.param("productId"),
      brand: { id: c.req.param("brandId"), userId: user.id },
    },
  });
  if (!product) return c.json({ error: { message: "Product not found", code: "NOT_FOUND" } }, 404);

  await prisma.product.delete({ where: { id: product.id } });
  return c.json({ data: { success: true } });
});

export default products;
