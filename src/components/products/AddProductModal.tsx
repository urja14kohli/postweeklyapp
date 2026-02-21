import { useState, useRef } from "react";
import { Upload, X, Loader2, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useCreateProduct, useUploadProductImage } from "@/hooks/use-brand-data";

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
  const uploadImage = useUploadProductImage(undefined);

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
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/20">
              <Package className="h-4 w-4 text-primary" />
            </div>
            Add New Product
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label>
              Product Name <span className="text-primary">*</span>
            </Label>
            <Input
              placeholder="e.g., Wireless Earbuds Pro"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label>
              Description <span className="text-muted-foreground">(optional)</span>
            </Label>
            <Textarea
              placeholder="Brief description of your product..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label>
              Product Images <span className="text-primary">*</span>
            </Label>

            {images.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {images.map((img, i) => (
                  <div key={i} className="group relative h-16 w-16 overflow-hidden rounded-lg">
                    <img
                      src={img.preview}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeImage(i)}
                      className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100"
                    >
                      <X className="h-4 w-4 text-white" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {images.length < 5 && (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed border-border p-8 text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
              >
                <Upload className="h-8 w-8" />
                <span className="text-sm font-medium">
                  {images.length === 0 ? "Upload product images" : "Add more images"}
                </span>
                <span className="text-xs text-muted-foreground">
                  {images.length} / 5 images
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

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!name || images.length === 0 || uploading || createProduct.isPending}
            >
              {uploading || createProduct.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Add Product"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
