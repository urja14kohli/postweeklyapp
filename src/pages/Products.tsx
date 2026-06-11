import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, ArrowRight, Calendar, Pencil } from "lucide-react";
import { useActiveBrand, useProducts, useCurrentPlan, type Product } from "@/hooks/use-brand-data";
import AddProductModal from "@/components/products/AddProductModal";

function ProductRow({ product, onEdit }: { product: Product; onEdit: () => void }) {
  const [mainImage, ...otherImages] = product.images;

  return (
    <button
      type="button"
      onClick={onEdit}
      className="group w-full overflow-hidden rounded-2xl border border-border/60 bg-card p-4 text-left transition-all hover:border-border hover:shadow-sm sm:p-5"
    >
      <div className="flex items-start gap-3 sm:gap-4">
        <div className="flex w-[34%] shrink-0 flex-col sm:w-[32%]">
          <div className="relative aspect-[5/6] w-full overflow-hidden rounded-xl bg-secondary">
            {mainImage ? (
              <img
                src={mainImage.url}
                alt={product.name}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-[13px] text-muted-foreground">
                No image
              </div>
            )}
            <div className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-background/90 opacity-0 shadow-sm transition-opacity group-hover:opacity-100">
              <Pencil className="h-3 w-3 text-muted-foreground" />
            </div>
          </div>
          <h3 className="mt-3 px-1 text-center font-display text-[17px] font-bold leading-snug tracking-tight text-foreground sm:text-[18px]">
            {product.name}
          </h3>
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          {otherImages.length > 0 ? (
            <div className="flex aspect-[66/32] w-full gap-3 sm:gap-4">
              {otherImages.map((image) => (
                <div
                  key={image.id}
                  className="min-w-0 flex-1 overflow-hidden rounded-xl bg-secondary"
                >
                  <img src={image.url} alt="" className="h-full w-full object-cover" />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex aspect-[66/32] w-full items-center justify-center rounded-xl border border-dashed border-border/60 bg-secondary/40 px-4">
              <p className="text-[12px] text-muted-foreground">No additional images</p>
            </div>
          )}
          {product.description ? (
            <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">
              {product.description}
            </p>
          ) : (
            <p className="mt-3 text-[13px] italic text-muted-foreground/60">No description</p>
          )}
        </div>
      </div>
    </button>
  );
}

export default function Products() {
  const navigate = useNavigate();
  const { brand } = useActiveBrand();
  const { data: products } = useProducts(brand?.id);
  const { data: currentPlan } = useCurrentPlan(brand?.id);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  function openAddModal() {
    setEditingProduct(null);
    setModalOpen(true);
  }

  function openEditModal(product: Product) {
    setEditingProduct(product);
    setModalOpen(true);
  }

  if (!brand) return null;

  const hasProducts = (products?.length || 0) > 0;
  const hasPlan = !!currentPlan;

  return (
    <div className="mx-auto w-full max-w-7xl px-6 sm:px-10 lg:px-14 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Products</h1>
          <p className="text-[13px] text-muted-foreground mt-0.5">
            {products?.length || 0} product{(products?.length || 0) !== 1 ? "s" : ""} added
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="flex items-center gap-1.5 rounded-xl bg-foreground px-3.5 py-2 text-[13px] font-medium text-background transition-colors hover:bg-foreground/90"
        >
          <Plus className="h-3.5 w-3.5" />
          Add product
        </button>
      </div>

      {/* Next step banner */}
      {hasProducts && !hasPlan && (
        <button
          onClick={() => navigate("/plan")}
          className="w-full flex items-center justify-between rounded-2xl border-2 border-primary/20 bg-primary/[0.04] p-5 text-left transition-all hover:border-primary/30 hover:bg-primary/[0.06]"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
              <Calendar className="h-4.5 w-4.5 text-primary" />
            </div>
            <div>
              <p className="text-[14px] font-semibold text-foreground">
                Ready to plan your week
              </p>
              <p className="text-[12px] text-muted-foreground mt-0.5">
                Choose your posting frequency, goals, and create your content plan
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-primary" />
        </button>
      )}

      {products?.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/80 py-20">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-secondary mb-3">
            <Plus className="h-5 w-5 text-muted-foreground" />
          </div>
          <p className="text-[14px] font-medium text-foreground">No products yet</p>
          <p className="text-[13px] text-muted-foreground mt-1">Add your first product to get started</p>
          <button
            onClick={openAddModal}
            className="mt-4 rounded-xl bg-foreground px-4 py-2 text-[13px] font-medium text-background transition-colors hover:bg-foreground/90"
          >
            Add product
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {products?.map((product) => (
            <ProductRow
              key={product.id}
              product={product}
              onEdit={() => openEditModal(product)}
            />
          ))}
        </div>
      )}

      <AddProductModal
        open={modalOpen}
        onOpenChange={(open) => {
          setModalOpen(open);
          if (!open) setEditingProduct(null);
        }}
        brandId={brand.id}
        product={editingProduct}
      />
    </div>
  );
}
