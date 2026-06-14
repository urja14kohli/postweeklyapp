import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Plus, 
  ArrowRight, 
  Package, 
  Image as ImageIcon, 
  FileText, 
  Calendar, 
  MoreHorizontal, 
  ArrowLeft, 
  BarChart, 
  Pencil, 
  Clock 
} from "lucide-react";
import { useActiveBrand, useProducts, type Product, type ProductImage } from "@/hooks/use-brand-data";
import AddProductModal from "@/components/products/AddProductModal";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";

// ─── Shared Detail View ──────────────────────────────────────────────────

function ProductDetailView({ 
  product, 
  onBack,
  onEdit 
}: { 
  product: Product; 
  onBack: () => void;
  onEdit: () => void;
}) {
  const posts = product.posts || [];
  const postsGenerated = posts.length;
  const postsScheduled = posts.filter(p => p.status === "queued").length;
  
  const usageCount = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of posts) {
      if (p.imageUrl) {
        counts[p.imageUrl] = (counts[p.imageUrl] || 0) + 1;
      }
    }
    return counts;
  }, [posts]);

  // Find top performing image
  const topImage = useMemo(() => {
    if (!product.images.length || !posts.length) return null;
    
    let bestUrl = null;
    let bestCount = -1;
    for (const [url, count] of Object.entries(usageCount)) {
      if (count > bestCount) {
        bestCount = count;
        bestUrl = url;
      }
    }
    
    if (!bestUrl) return null;
    return {
      image: product.images.find(img => img.url === bestUrl) || product.images[0],
      count: bestCount,
      percentage: Math.round((bestCount / posts.length) * 100)
    };
  }, [product.images, posts, usageCount]);

  const lastContentGenerated = posts.length > 0 
    ? [...posts].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0].createdAt 
    : null;

  return (
    <div className="space-y-6">
      <button 
        onClick={onBack}
        className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to products
      </button>

      <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-border/40 pb-6">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 overflow-hidden rounded-xl bg-secondary shrink-0">
              {product.images[0] ? (
                <img src={product.images[0].url} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="h-full w-full flex items-center justify-center text-muted-foreground/40">
                  <Package className="h-5 w-5" />
                </div>
              )}
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl font-bold tracking-tight text-foreground">{product.name}</h1>
              </div>
              {product.description && (
                <p className="mt-1 text-[13px] text-muted-foreground">
                  {product.description.length > 120 
                    ? <>{product.description.slice(0, 120).trim()}... <span className="font-medium text-foreground cursor-pointer">view more</span></>
                    : product.description}
                </p>
              )}
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button 
              onClick={onEdit}
              className="flex items-center gap-1.5 rounded-full border border-border/60 px-3.5 py-1.5 text-[12px] font-medium text-foreground transition-colors hover:bg-secondary/50"
            >
              <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
              Edit product
            </button>
          </div>
        </div>

        {/* 3 Cols */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_2fr_1.2fr] gap-8 pt-6">
          {/* Col 1: Overview */}
          <div className="space-y-4">
            <h3 className="text-[13px] font-semibold text-foreground">Overview</h3>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <FileText className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                <div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-[14px] font-bold text-foreground">{postsGenerated}</span>
                    <span className="text-[12px] text-muted-foreground">Posts generated</span>
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Calendar className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                <div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-[14px] font-bold text-foreground">{postsScheduled}</span>
                    <span className="text-[12px] text-muted-foreground">Posts scheduled</span>
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                <div>
                  <div className="text-[12px] text-muted-foreground">Last content generated</div>
                  <div className="text-[13px] font-medium text-foreground mt-0.5">
                    {lastContentGenerated ? formatDistanceToNow(new Date(lastContentGenerated), { addSuffix: true }) : "Never"}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Col 2: Images */}
          <div className="space-y-4 lg:border-l lg:border-border/40 lg:pl-8">
            <div className="flex items-center justify-between">
              <h3 className="text-[13px] font-semibold text-foreground">Product images ({product.images.length})</h3>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
              {product.images.map((img) => {
                const count = usageCount[img.url] || 0;
                return (
                  <div key={img.id} className="flex flex-col gap-1.5">
                    <div className="relative aspect-square rounded-xl overflow-hidden bg-secondary group">
                      <img src={img.url} alt="" className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                      <button className="absolute right-2 top-2 h-6 w-6 rounded-full bg-background/90 opacity-0 transition-opacity group-hover:opacity-100 flex items-center justify-center">
                        <MoreHorizontal className="h-3 w-3 text-muted-foreground" />
                      </button>
                    </div>
                    <div className="text-[11px] font-medium text-muted-foreground">
                      {count} {count === 1 ? 'post' : 'posts'} generated
                    </div>
                  </div>
                );
              })}
              <div className="flex flex-col gap-1.5">
                <button 
                  onClick={onEdit}
                  className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border/80 bg-secondary/30 transition-colors hover:bg-secondary/60 hover:border-border"
                >
                  <Plus className="h-4 w-4 text-muted-foreground" />
                  <span className="text-[11px] font-medium text-muted-foreground">Add image</span>
                </button>
                <div className="h-[16px]" />
              </div>
            </div>
          </div>

          {/* Col 3: Top performance */}
          <div className="space-y-4 lg:border-l lg:border-border/40 lg:pl-8">
            <h3 className="text-[13px] font-semibold text-foreground">Top image performance</h3>
            {topImage ? (
              <div className="space-y-3">
                <div className="aspect-[16/9] w-full rounded-xl overflow-hidden bg-secondary">
                  <img src={topImage.image.url} alt="" className="h-full w-full object-cover" />
                </div>
                <div>
                  <div className="text-[16px] font-bold text-foreground">{topImage.count}</div>
                  <div className="text-[12px] text-muted-foreground">
                    {topImage.count === 1 ? 'Post' : 'Posts'} generated
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex aspect-[16/9] w-full flex-col items-center justify-center rounded-xl border border-dashed border-border/60 bg-secondary/30">
                <ImageIcon className="h-5 w-5 text-muted-foreground/50 mb-2" />
                <p className="text-[12px] text-muted-foreground">Not enough data yet</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Grid View ─────────────────────────────────────────────────────────────

export default function Products() {
  const { brand } = useActiveBrand();
  const { data: products } = useProducts(brand?.id);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);

  function openAddModal() {
    setEditingProduct(null);
    setModalOpen(true);
  }

  function openEditModal(product: Product) {
    setEditingProduct(product);
    setModalOpen(true);
  }

  if (!brand) return null;

  // Global stats
  const totalProducts = products?.length || 0;
  const totalImages = products?.reduce((acc, p) => acc + p.images.length, 0) || 0;
  const postsGenerated = products?.reduce((acc, p) => acc + (p.posts?.length || 0), 0) || 0;
  const postsScheduled = products?.reduce((acc, p) => acc + (p.posts?.filter(x => x.status === "queued" || x.status === "posted" || x.status === "approved").length || 0), 0) || 0;

  const selectedProduct = products?.find(p => p.id === selectedProductId);

  return (
    <div className="mx-auto w-full max-w-7xl px-6 sm:px-10 lg:px-14 pb-20 space-y-8 pt-4">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-foreground">Products</h1>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            Manage the products you create content for.
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="flex items-center gap-1.5 rounded-full bg-foreground px-4 py-2 text-[13px] font-medium text-background transition-colors hover:bg-foreground/90 shadow-sm"
        >
          <Plus className="h-3.5 w-3.5" />
          Add product
        </button>
      </div>

      {selectedProduct ? (
        <ProductDetailView 
          product={selectedProduct} 
          onBack={() => setSelectedProductId(null)} 
          onEdit={() => openEditModal(selectedProduct)}
        />
      ) : (
        <>
          {/* ── Summary Stats ────────────────────────────────────────────────── */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-sm">
              <div className="flex items-center gap-3 text-foreground">
                <Package className="h-5 w-5 text-muted-foreground" />
                <div className="flex flex-col">
                  <span className="text-xl font-bold leading-none">{totalProducts}</span>
                  <span className="text-[12px] text-muted-foreground mt-1">Total products</span>
                </div>
              </div>
            </div>
            <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-sm">
              <div className="flex items-center gap-3 text-foreground">
                <ImageIcon className="h-5 w-5 text-muted-foreground" />
                <div className="flex flex-col">
                  <span className="text-xl font-bold leading-none">{totalImages}</span>
                  <span className="text-[12px] text-muted-foreground mt-1">Total images</span>
                </div>
              </div>
            </div>
            <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-sm">
              <div className="flex items-center gap-3 text-foreground">
                <FileText className="h-5 w-5 text-muted-foreground" />
                <div className="flex flex-col">
                  <span className="text-xl font-bold leading-none">{postsGenerated}</span>
                  <span className="text-[12px] text-muted-foreground mt-1">Posts generated</span>
                </div>
              </div>
            </div>
            <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-sm">
              <div className="flex items-center gap-3 text-foreground">
                <Calendar className="h-5 w-5 text-muted-foreground" />
                <div className="flex flex-col">
                  <span className="text-xl font-bold leading-none">{postsScheduled}</span>
                  <span className="text-[12px] text-muted-foreground mt-1">Posts scheduled</span>
                </div>
              </div>
            </div>
          </div>

          {/* ── Grid ────────────────────────────────────────────────────────── */}
          <div className="space-y-4">
            <div className="flex items-center justify-between pt-4">
              <h2 className="text-[16px] font-bold text-foreground">Your products</h2>
            </div>

            {products?.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border/80 py-20 bg-card/50">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary mb-4">
                  <Package className="h-6 w-6 text-muted-foreground" />
                </div>
                <p className="text-[15px] font-semibold text-foreground">No products yet</p>
                <p className="text-[13px] text-muted-foreground mt-1 max-w-[250px] text-center">
                  Add your first product and its images to start generating content.
                </p>
                <button
                  onClick={openAddModal}
                  className="mt-6 rounded-full bg-foreground px-5 py-2.5 text-[13px] font-medium text-background transition-colors hover:bg-foreground/90 shadow-md"
                >
                  Add product
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {products?.map((product) => {
                  const pPosts = product.posts || [];
                  const pGenerated = pPosts.length;
                  const pScheduled = pPosts.filter(x => x.status === "queued").length;
                  const pUploaded = product.images.length;

                  return (
                    <div 
                      key={product.id}
                      className="group flex flex-col overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm transition-all hover:border-border hover:shadow-md"
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-secondary">
                        {product.images[0] ? (
                          <img
                            src={product.images[0].url}
                            alt=""
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-muted-foreground/40">
                            No image
                          </div>
                        )}
                        <div className="absolute right-3 top-3">
                          <button className="flex h-7 w-7 items-center justify-center rounded-full bg-background/90 shadow-sm opacity-0 transition-opacity group-hover:opacity-100 hover:bg-background">
                            <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
                          </button>
                        </div>
                      </div>
                      
                      <div className="flex flex-1 flex-col p-5">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <h3 className="font-bold text-[16px] leading-tight text-foreground line-clamp-1">{product.name}</h3>
                            <p className="mt-1 text-[13px] text-muted-foreground line-clamp-1">
                              {product.description || "No description"}
                            </p>
                          </div>
                        </div>

                        <div className="mt-6 flex items-center gap-6 border-t border-border/40 pt-5">
                          <div className="flex flex-col">
                            <span className="text-[14px] font-bold text-foreground">{pGenerated}</span>
                            <span className="text-[11px] text-muted-foreground">Posts generated</span>
                          </div>
                          <div className="flex flex-col">
                            <span className="text-[14px] font-bold text-foreground">{pUploaded}</span>
                            <span className="text-[11px] text-muted-foreground">Images uploaded</span>
                          </div>
                          <div className="flex flex-col">
                            <span className="text-[14px] font-bold text-foreground">{pScheduled}</span>
                            <span className="text-[11px] text-muted-foreground">Posts scheduled</span>
                          </div>
                        </div>

                        <button
                          onClick={() => setSelectedProductId(product.id)}
                          className="mt-6 flex w-full items-center justify-between rounded-xl border border-border/60 bg-secondary/20 px-4 py-2.5 text-[13px] font-medium text-foreground transition-colors hover:bg-secondary/60 hover:border-border"
                        >
                          View details
                          <ArrowRight className="h-4 w-4 text-muted-foreground" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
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
