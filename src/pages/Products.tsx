import { useState } from "react";
import { Plus } from "lucide-react";
import { useActiveBrand, useProducts } from "@/hooks/use-brand-data";
import AddProductModal from "@/components/products/AddProductModal";

export default function Products() {
  const { brand } = useActiveBrand();
  const { data: products } = useProducts(brand?.id);
  const [modalOpen, setModalOpen] = useState(false);

  if (!brand) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Products</h1>
        <p className="text-sm text-muted-foreground">
          {products?.length || 0} product{(products?.length || 0) !== 1 ? "s" : ""}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {products?.map((product) => (
          <div
            key={product.id}
            className="group overflow-hidden rounded-xl border border-border bg-card transition-all hover:glow-border"
          >
            <div className="aspect-square overflow-hidden bg-secondary">
              {product.images[0] ? (
                <img
                  src={product.images[0].url}
                  alt={product.name}
                  className="h-full w-full object-cover transition-transform group-hover:scale-105"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-muted-foreground">
                  No image
                </div>
              )}
            </div>
            <div className="p-4">
              <h3 className="font-semibold">{product.name}</h3>
              {product.description && (
                <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
                  {product.description}
                </p>
              )}
            </div>
          </div>
        ))}

        <button
          onClick={() => setModalOpen(true)}
          className="flex aspect-[3/4] flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-border bg-transparent text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary">
            <Plus className="h-5 w-5" />
          </div>
          <span className="text-sm font-medium">Add Product</span>
        </button>
      </div>

      {products?.length === 0 && (
        <p className="text-center text-sm text-muted-foreground">
          No products yet. Add your first product to get started!
        </p>
      )}

      <AddProductModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        brandId={brand.id}
      />
    </div>
  );
}
