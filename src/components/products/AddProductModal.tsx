import { useState, useRef, useEffect } from "react";
import { Upload, X, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useCreateProduct,
  useUpdateProduct,
  useDeleteProductImage,
  type Product,
  type ProductImage,
} from "@/hooks/use-brand-data";
import { useQueryClient } from "@tanstack/react-query";

interface AddProductModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  brandId: string;
  product?: Product | null;
}

type NewImage = { file: File; preview: string };

export default function AddProductModal({
  open,
  onOpenChange,
  brandId,
  product,
}: AddProductModalProps) {
  const isEdit = !!product;
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [existingImages, setExistingImages] = useState<ProductImage[]>([]);
  const [removedImageIds, setRemovedImageIds] = useState<string[]>([]);
  const [newImages, setNewImages] = useState<NewImage[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  function resizeDescription() {
    const el = descriptionRef.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${Math.max(160, el.scrollHeight)}px`;
  }

  const createProduct = useCreateProduct(brandId);
  const updateProduct = useUpdateProduct(brandId);
  const deleteProductImage = useDeleteProductImage(brandId);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!open) return;
    if (product) {
      setName(product.name);
      setDescription(product.description || "");
      setExistingImages(product.images);
      setRemovedImageIds([]);
      setNewImages([]);
    } else {
      setName("");
      setDescription("");
      setExistingImages([]);
      setRemovedImageIds([]);
      setNewImages([]);
    }
  }, [open, product]);

  useEffect(() => {
    if (!open) return;
    resizeDescription();
    const t1 = setTimeout(resizeDescription, 50);
    const t2 = setTimeout(resizeDescription, 250);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [open, description, product]);

  const visibleExisting = existingImages.filter((img) => !removedImageIds.includes(img.id));
  const totalImages = visibleExisting.length + newImages.length;
  const maxNew = Math.max(0, 5 - visibleExisting.length);

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    const toAdd = files.slice(0, maxNew - newImages.length).map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }));
    setNewImages((prev) => [...prev, ...toAdd]);
    if (fileRef.current) fileRef.current.value = "";
  }

  function removeNewImage(index: number) {
    setNewImages((prev) => {
      const updated = [...prev];
      URL.revokeObjectURL(updated[index].preview);
      updated.splice(index, 1);
      return updated;
    });
  }

  function removeExistingImage(imageId: string) {
    setRemovedImageIds((prev) => [...prev, imageId]);
  }

  function resetAndClose() {
    newImages.forEach((img) => URL.revokeObjectURL(img.preview));
    setNewImages([]);
    onOpenChange(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name || totalImages === 0) return;

    setUploading(true);
    try {
      if (isEdit && product) {
        await updateProduct.mutateAsync({
          productId: product.id,
          data: { name, description: description || undefined },
        });

        for (const imageId of removedImageIds) {
          await deleteProductImage.mutateAsync(imageId);
        }

        for (const img of newImages) {
          const formData = new FormData();
          formData.append("image", img.file);
          await fetch(`/api/product-images/upload/${product.id}`, {
            method: "POST",
            credentials: "include",
            body: formData,
          });
        }
      } else {
        const created = await createProduct.mutateAsync({
          name,
          description: description || undefined,
        });

        for (const img of newImages) {
          const formData = new FormData();
          formData.append("image", img.file);
          await fetch(`/api/product-images/upload/${created.id}`, {
            method: "POST",
            credentials: "include",
            body: formData,
          });
        }
      }

      await queryClient.invalidateQueries({ queryKey: ["products", brandId] });
      resetAndClose();
    } catch {
    } finally {
      setUploading(false);
    }
  }

  const isPending = uploading || createProduct.isPending || updateProduct.isPending;

  return (
    <Dialog open={open} onOpenChange={(v) => (v ? onOpenChange(true) : resetAndClose())}>
      <DialogContent className="max-h-[92vh] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto p-8 sm:max-w-4xl">
        <DialogHeader className="mb-1">
          <DialogTitle className="text-[17px]">
            {isEdit ? "Edit product" : "Add product"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-[14px] font-medium">Name <span className="text-primary">*</span></label>
            <input
              placeholder="e.g., Wireless Earbuds Pro"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="flex h-11 w-full rounded-xl border border-border bg-white px-4 py-2 text-[14px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground/20"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[14px] font-medium">
              Description <span className="text-muted-foreground font-normal">(optional)</span>
            </label>
            <textarea
              ref={descriptionRef}
              placeholder="Brief description of your product..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onInput={resizeDescription}
              rows={1}
              className="block w-full min-h-[160px] overflow-hidden rounded-xl border border-border bg-white px-4 py-3 text-[14px] leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground/20 resize-none"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[14px] font-medium">Images <span className="text-primary">*</span></label>

            {totalImages > 0 && (
              <div className="flex flex-wrap gap-3">
                {visibleExisting.map((img) => (
                  <div key={img.id} className="group relative h-24 w-24 overflow-hidden rounded-xl">
                    <img src={img.url} alt="" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeExistingImage(img.id)}
                      className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100"
                    >
                      <X className="h-3.5 w-3.5 text-white" />
                    </button>
                  </div>
                ))}
                {newImages.map((img, i) => (
                  <div key={`new-${i}`} className="group relative h-24 w-24 overflow-hidden rounded-xl">
                    <img src={img.preview} alt="" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeNewImage(i)}
                      className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100"
                    >
                      <X className="h-3.5 w-3.5 text-white" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {totalImages < 5 && (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex w-full flex-col items-center gap-2 rounded-xl border border-dashed border-border py-10 text-muted-foreground transition-colors hover:border-foreground/20 hover:text-foreground"
              >
                <Upload className="h-6 w-6" />
                <span className="text-[13px] font-medium">
                  {totalImages === 0 ? "Upload images" : "Add more"}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {totalImages} / 5
                </span>
              </button>
            )}

            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={resetAndClose}
              className="rounded-lg px-3.5 py-2 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name || totalImages === 0 || isPending}
              className="rounded-lg bg-foreground px-4 py-2 text-[13px] font-medium text-background transition-colors hover:bg-foreground/90 disabled:opacity-50"
            >
              {isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : isEdit ? (
                "Save changes"
              ) : (
                "Add product"
              )}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
