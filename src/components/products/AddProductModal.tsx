import { useState, useRef } from "react";
import { Upload, X, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useCreateProduct } from "@/hooks/use-brand-data";
import { useQueryClient } from "@tanstack/react-query";

interface AddProductModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  brandId: string;
}

export default function AddProductModal({
  open,
  onOpenChange,
  brandId,
}: AddProductModalProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [images, setImages] = useState<{ file: File; preview: string }[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const createProduct = useCreateProduct(brandId);
  const queryClient = useQueryClient();

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    const remaining = 5 - images.length;
    const toAdd = files.slice(0, remaining).map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }));
    setImages((prev) => [...prev, ...toAdd]);
    if (fileRef.current) fileRef.current.value = "";
  }

  function removeImage(index: number) {
    setImages((prev) => {
      const updated = [...prev];
      URL.revokeObjectURL(updated[index].preview);
      updated.splice(index, 1);
      return updated;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name || images.length === 0) return;

    setUploading(true);
    try {
      const product = await createProduct.mutateAsync({
        name,
        description: description || undefined,
      });

      for (const img of images) {
        const formData = new FormData();
        formData.append("image", img.file);
        await fetch(`/api/product-images/upload/${product.id}`, {
          method: "POST",
          credentials: "include",
          body: formData,
        });
      }

      await queryClient.invalidateQueries({ queryKey: ["products", brandId] });

      setName("");
      setDescription("");
      images.forEach((img) => URL.revokeObjectURL(img.preview));
      setImages([]);
      onOpenChange(false);
    } catch {
    } finally {
      setUploading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-[15px]">Add product</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[13px] font-medium">Name <span className="text-primary">*</span></label>
            <input
              placeholder="e.g., Wireless Earbuds Pro"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="flex h-10 w-full rounded-lg border border-border bg-white px-3 py-2 text-[13px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground/20"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[13px] font-medium">
              Description <span className="text-muted-foreground font-normal">(optional)</span>
            </label>
            <textarea
              placeholder="Brief description of your product..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="flex w-full rounded-lg border border-border bg-white px-3 py-2 text-[13px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground/20 resize-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[13px] font-medium">Images <span className="text-primary">*</span></label>

            {images.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {images.map((img, i) => (
                  <div key={i} className="group relative h-16 w-16 overflow-hidden rounded-lg">
                    <img src={img.preview} alt="" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeImage(i)}
                      className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100"
                    >
                      <X className="h-3.5 w-3.5 text-white" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {images.length < 5 && (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex w-full flex-col items-center gap-1.5 rounded-xl border border-dashed border-border py-8 text-muted-foreground transition-colors hover:border-foreground/20 hover:text-foreground"
              >
                <Upload className="h-6 w-6" />
                <span className="text-[13px] font-medium">
                  {images.length === 0 ? "Upload images" : "Add more"}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {images.length} / 5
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
              onClick={() => onOpenChange(false)}
              className="rounded-lg px-3.5 py-2 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name || images.length === 0 || uploading || createProduct.isPending}
              className="rounded-lg bg-foreground px-4 py-2 text-[13px] font-medium text-background transition-colors hover:bg-foreground/90 disabled:opacity-50"
            >
              {uploading || createProduct.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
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
