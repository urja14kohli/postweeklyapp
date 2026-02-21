import { Hono } from "hono";
import { prisma } from "../db.js";
import { auth } from "../auth.js";
import { createBrandSchema, updateBrandSchema } from "../types.js";

const brands = new Hono();

async function getUser(c: any) {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session?.user) return null;
  return session.user;
}

brands.get("/", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const userBrands = await prisma.brand.findMany({
    where: { userId: user.id },
    include: {
      products: { include: { images: true } },
      _count: { select: { products: true, batches: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return c.json({ data: userBrands });
});

brands.get("/:id", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const brand = await prisma.brand.findFirst({
    where: { id: c.req.param("id"), userId: user.id },
    include: {
      products: { include: { images: true } },
      instagramConnection: true,
    },
  });

  if (!brand) return c.json({ error: { message: "Brand not found", code: "NOT_FOUND" } }, 404);
  return c.json({ data: brand });
});

brands.post("/", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const body = await c.req.json();
  const parsed = createBrandSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: { message: "Invalid input", code: "VALIDATION_ERROR" } }, 400);
  }

  const brand = await prisma.brand.create({
    data: { ...parsed.data, userId: user.id },
  });

  return c.json({ data: brand }, 201);
});

brands.patch("/:id", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const existing = await prisma.brand.findFirst({
    where: { id: c.req.param("id"), userId: user.id },
  });
  if (!existing) return c.json({ error: { message: "Brand not found", code: "NOT_FOUND" } }, 404);

  const body = await c.req.json();
  const parsed = updateBrandSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: { message: "Invalid input", code: "VALIDATION_ERROR" } }, 400);
  }

  const brand = await prisma.brand.update({
    where: { id: c.req.param("id") },
    data: parsed.data,
  });

  return c.json({ data: brand });
});

brands.delete("/:id", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const existing = await prisma.brand.findFirst({
    where: { id: c.req.param("id"), userId: user.id },
  });
  if (!existing) return c.json({ error: { message: "Brand not found", code: "NOT_FOUND" } }, 404);

  await prisma.brand.delete({ where: { id: c.req.param("id") } });
  return c.json({ data: { success: true } });
});

export default brands;
