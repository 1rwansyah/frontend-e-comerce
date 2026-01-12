"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { getToken, http } from "../../../lib/http";

type Product = {
  id: number;
  name: string;
  price: number;
  discountPercent?: number;
  stock: number;
  image?: string | null;
  createdBy: string;
  createdAt: string;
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

type CartItem = {
  id: number;
  userId: string;
  productId: number;
  qty: number;
  product: Product;
};

export default function CartPage() {
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pendingIds, setPendingIds] = useState<Set<number>>(new Set());

  const total = useMemo(() => {
    return items.reduce((sum, it) => sum + getDiscountedPrice(it.product) * it.qty, 0);
  }, [items]);

  const load = async () => {
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      const res = await http.get<CartItem[]>("/cart");
      setItems(res.data);
    } catch (e: any) {
      setError(e?.message || "Failed to load cart");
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

  const updateQty = async (productId: number, newQty: number) => {
    setError(null);
    setMessage(null);
    const prev = items;
    // Optimistic update
    setItems((curr) =>
      curr
        .map((it) => (it.productId === productId ? { ...it, qty: newQty } : it))
        .filter((it) => it.qty > 0)
    );
    setPendingIds((s) => new Set(s).add(productId));
    try {
      await http.post("/cart", { productId, qty: newQty });
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("cart-updated"));
      }
    } catch (e: any) {
      // revert on error
      setItems(prev);
      setError(e?.message || "Failed to update qty");
    } finally {
      setPendingIds((s) => {
        const cp = new Set(s);
        cp.delete(productId);
        return cp;
      });
    }
  };

  const removeItem = async (productId: number) => {
    setError(null);
    setMessage(null);
    const prev = items;
    // Optimistic remove
    setItems((curr) => curr.filter((it) => it.productId !== productId));
    try {
      await http.delete(`/cart/${productId}`);
      setMessage("Item removed");
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("cart-updated"));
      }
    } catch (e: any) {
      setItems(prev);
      setError(e?.message || "Failed to remove item");
    }
  };

  const clearAll = async () => {
    setError(null);
    setMessage(null);
    const prev = items;
    setItems([]);
    try {
      await http.delete("/cart");
      setMessage("Cart cleared");
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("cart-updated"));
      }
    } catch (e: any) {
      setItems(prev);
      setError(e?.message || "Failed to clear cart");
    }
  };

  const buy = async () => {
    setError(null);
    setMessage(null);
    try {
      const invalid = items.find((it) => (it.product?.stock ?? 0) <= 0 || it.qty > (it.product?.stock ?? 0));
      if (invalid) {
        setError(`Stok tidak cukup untuk ${invalid.product?.name || "produk"}`);
        return;
      }
      await http.post("/orders");
      setMessage("Order dibuat. Silakan isi alamat pengiriman sebelum bayar.");
      await load();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("cart-updated"));
      }
      router.push("/user/orders");
    } catch (e: any) {
      setError(e?.message || "Checkout gagal");
    }
  };

  if (loading) return <div className="p-4">Loading...</div>;

  const canCheckout =
    items.length > 0 &&
    !items.some((it) => (it.product?.stock ?? 0) <= 0 || it.qty > (it.product?.stock ?? 0));

  return (
    <div className="space-y-4">
      {error && (
        <div className="text-sm text-red-600 border border-red-200 bg-red-50 p-2 rounded">
          {error}
        </div>
      )}

      {message && (
        <div className="text-sm text-green-700 border border-green-200 bg-green-50 p-2 rounded">
          {message}
        </div>
      )}

      {items.length === 0 ? (
        <div className="border rounded-2xl p-4 bg-white shadow-sm text-gray-900">
          Cart is empty
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((it) => (
            <div
              key={it.id}
              className="border rounded-2xl p-4 bg-white shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex gap-3">
                  {it.product.image ? (
                    <img
                      src={it.product.image}
                      alt={it.product.name}
                      className="w-20 h-20 rounded object-cover border"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded bg-gray-100 border" />
                  )}
                  <div>
                  <div className="text-base md:text-lg font-semibold text-gray-900">
                    {it.product.name}
                  </div>

                  <div className="text-sm md:text-base text-gray-900 font-medium">
                    {Number((it.product as any).discountPercent ?? 0) > 0 ? (
                      <div className="space-y-0.5">
                        <div>
                          Harga: Rp {getDiscountedPrice(it.product).toLocaleString()}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-gray-500 line-through">
                            Rp {it.product.price.toLocaleString()}
                          </span>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-100 text-red-700 border border-red-200">
                            -{Number((it.product as any).discountPercent ?? 0)}%
                          </span>
                        </div>
                      </div>
                    ) : (
                      <>Harga: Rp {it.product.price.toLocaleString()}</>
                    )}
                  </div>

                  {/* QTY CONTROLLER */}
                  <div className="flex items-center gap-2 mt-2">
                    <button
                      disabled={it.qty <= 1 || pendingIds.has(it.productId)}
                      onClick={() => updateQty(it.productId, it.qty - 1)}
                      className="w-8 h-8 rounded border border-gray-300 bg-white text-gray-900 hover:bg-gray-50 disabled:opacity-50"
                    >
                      −
                    </button>

                    <span className="min-w-[28px] text-center font-semibold text-gray-900">
                      {it.qty}
                    </span>

                    <button
                      disabled={it.qty >= it.product.stock || pendingIds.has(it.productId)}
                      onClick={() => updateQty(it.productId, it.qty + 1)}
                      className="w-8 h-8 rounded border border-gray-300 bg-white text-gray-900 hover:bg-gray-50 disabled:opacity-50"
                    >
                      +
                    </button>
                  </div>

                  <div className="text-xs md:text-sm text-gray-800 mt-1">
                    Stock: <span className="font-medium text-gray-900">{it.product.stock}</span>
                  </div>
                  </div>
                </div>

                <div className="text-base font-bold text-gray-900">
                  Subtotal: Rp {(getDiscountedPrice(it.product) * it.qty).toLocaleString()}
                </div>
              </div>

              <div className="flex items-center gap-2 mt-3">
                <button
                  className="ml-auto px-3 py-1 rounded bg-red-600 text-white hover:bg-red-700"
                  onClick={() => removeItem(it.productId)}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}

          {/* TOTAL */}
          <div className="border rounded-2xl p-4 flex items-center justify-between bg-white shadow-sm">
            <div>
              <div className="text-sm text-gray-800">Total</div>
              <div className="text-lg font-bold text-green-700">Rp {total.toLocaleString()}</div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                className="px-4 py-2 bg-gray-100 text-gray-900 rounded-lg hover:bg-gray-200 transition border"
                onClick={clearAll}
              >
                Clear Cart
              </button>
              <button
                type="button"
                disabled={!canCheckout}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={buy}
              >
                Buy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
