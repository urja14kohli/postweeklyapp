import { Hono } from "hono";
import { prisma } from "../db.js";
import { auth } from "../auth.js";
import { saveUploadedFile } from "../utils/image-generation.js";

const productImages = new Hono();

async function getUser(c: any) {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session?.user) return null;
  return session.user;
}

productImages.post("/upload/:productId", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const product = await prisma.product.findFirst({
    where: {
      id: c.req.param("productId"),
      brand: { userId: user.id },
    },
    include: { images: true },
  });

  if (!product) {
    return c.json({ error: { message: "Product not found", code: "NOT_FOUND" } }, 404);
  }

  if (product.images.length >= 5) {
    return c.json({ error: { message: "Maximum 5 images per product", code: "LIMIT_REACHED" } }, 400);
  }

  const formData = await c.req.formData();
  const file = formData.get("image") as File | null;

  if (!file) {
    return c.json({ error: { message: "No image file provided", code: "MISSING_FILE" } }, 400);
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const url = saveUploadedFile(buffer, file.name);

  const image = await prisma.productImage.create({
    data: {
      url,
      filename: file.name,
      productId: product.id,
    },
  });

  return c.json({ data: image }, 201);
});

productImages.delete("/:imageId", async (c) => {
  const user = await getUser(c);
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const image = await prisma.productImage.findFirst({
    where: {
      id: c.req.param("imageId"),
      product: { brand: { userId: user.id } },
    },
  });

  if (!image) {
    return c.json({ error: { message: "Image not found", code: "NOT_FOUND" } }, 404);
  }

  await prisma.productImage.delete({ where: { id: image.id } });
  return c.json({ data: { success: true } });
});

export default productImages;
