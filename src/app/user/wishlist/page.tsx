"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getToken, http } from "../../../lib/http";

type Product = {
  id: number;
  name: string;
  description?: string | null;
  price: number;
  discountPercent?: number;
  stock: number;
  image?: string | null;
  createdBy: string;
  createdAt: string;
  avgRating?: number;
  reviewCount?: number;
};

type WishlistItem = {
  id: number;
  productId: number;
  createdAt: string;
  product: Product;
};

const getDiscountedPrice = (p: Product) => {
  const base = Number(p.price || 0);
  const pct = Number((p as any).discountPercent ?? 0);
  if (!Number.isFinite(base) || base <= 0) return 0;
  if (!Number.isFinite(pct) || pct <= 0) return base;
  const clamped = Math.max(0, Math.min(100, pct));
  const v = base * (1 - clamped / 100);
  return Math.max(0, v);
};

export default function WishlistPage() {
  const router = useRouter();
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = async () => {
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      const r = await http.get<{ items: WishlistItem[] }>("/wishlist");
      setItems(Array.isArray(r.data?.items) ? r.data.items : []);
    } catch (e: any) {
      setError(e?.message || "Gagal memuat wishlist");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.push("/auth/login");
      return;
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggle = async (productId: number) => {
    setError(null);
    setMessage(null);
    try {
      await http.post("/wishlist/toggle", { productId });
      setItems((prev) => prev.filter((x) => x.productId !== productId));
      setMessage("Dihapus dari wishlist");
    } catch (e: any) {
      setError(e?.message || "Gagal update wishlist");
    }
  };

  if (loading) return <div className="p-4">Loading...</div>;

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-lg font-bold text-gray-900">Wishlist</div>
          <div className="text-sm text-gray-600">Produk yang kamu simpan</div>
        </div>
      </div>

      {error ? (
        <div className="text-sm text-red-600 border border-red-200 bg-red-50 p-3 rounded-xl">{error}</div>
      ) : null}

      {message ? (
        <div className="text-sm text-green-700 border border-green-200 bg-green-50 p-3 rounded-xl">{message}</div>
      ) : null}

      {items.length === 0 ? (
        <div className="border border-gray-200 rounded-2xl bg-gray-50 p-6 text-gray-700">
          Wishlist kamu masih kosong.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {items.map((it) => (
            <div
              key={it.id}
              className="border border-gray-200 rounded-2xl bg-white shadow-sm overflow-hidden hover:shadow-lg transition-all hover:-translate-y-1 group"
            >
              <div
                className="cursor-pointer"
                onClick={() => router.push(`/user/product/${it.product.id}`)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === "Enter" && router.push(`/user/product/${it.product.id}`)}
              >
                <div className="w-full aspect-square overflow-hidden bg-gray-50">
                  {it.product.image ? (
                    <img
                      src={it.product.image}
                      alt={it.product.name}
                      className="w-full h-full object-fill group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400">No Image</div>
                  )}
                </div>

                <div className="p-3 space-y-2">
                  <div className="font-semibold text-sm text-gray-900 line-clamp-2 min-h-10">{it.product.name}</div>

                  <div className="text-base font-bold text-orange-600">
                    {Number((it.product as any).discountPercent ?? 0) > 0 ? (
                      <div className="space-y-0.5">
                        <div className="text-base font-bold text-orange-600">Rp {getDiscountedPrice(it.product).toLocaleString()}</div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-gray-500 line-through">Rp {it.product.price.toLocaleString()}</span>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-100 text-red-700 border border-red-200">
                            -{Number((it.product as any).discountPercent ?? 0)}%
                          </span>
                        </div>
                      </div>
                    ) : (
                      <>Rp {it.product.price.toLocaleString()}</>
                    )}
                  </div>

                  <div className="text-xs text-gray-700 flex items-center justify-between gap-2">
                    <span>Stok: {it.product.stock}</span>
                    {it.product.stock <= 0 ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-100 text-red-700 border border-red-200">
                        Habis
                      </span>
                    ) : null}
                  </div>

                  <div className="text-xs text-gray-700 flex items-center justify-between gap-2">
                    <span>⭐ {Number((it.product as any).avgRating ?? 0).toFixed(1)}</span>
                    <span className="text-gray-500">({Number((it.product as any).reviewCount ?? 0)})</span>
                  </div>
                </div>
              </div>

              <div className="p-3 pt-0">
                <button
                  type="button"
                  onClick={() => toggle(it.product.id)}
                  className="w-full px-3 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 text-sm font-semibold hover:bg-red-100"
                >
                  Hapus dari wishlist
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
