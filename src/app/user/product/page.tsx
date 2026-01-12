"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSearchParams } from "next/navigation";
import { getToken } from "../../../lib/http";
import { http } from "../../../lib/http";

type Product = {
  id: number;
  name: string;
  price: number;
  discountPercent?: number;
  stock: number;
  image?: string | null;
  createdBy: string;
  createdAt: string;
  description?: string;
  avgRating?: number;
  reviewCount?: number;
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

export default function ProductsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wishedIds, setWishedIds] = useState<Set<number>>(new Set());
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [sort, setSort] = useState<"" | "price_asc" | "price_desc">("");

  const handleReset = () => {
    router.push("/user/product");
  };

  const load = async (opts?: { search?: string; sort?: string; maxPrice?: string }) => {
    setError(null);
    setLoading(true);
    try {
      const params = new URLSearchParams();

      if (opts?.search) params.set("search", opts.search);
      if (opts?.sort) params.set("sort", opts.sort);
      const url = params.toString() ? `/products?${params.toString()}` : "/products";
      const r = await http.get<Product[]>(url);
      setAllProducts(r.data);
      setFilteredProducts(r.data);
    } catch (e: any) {
      setError(e?.message || "Failed to load products");
    } finally {
      setLoading(false);
    }
  };

  const loadWishlist = async () => {
    try {
      const r = await http.get<{ items: { productId: number }[] }>("/wishlist");
      const ids = new Set<number>();
      if (Array.isArray(r.data?.items)) {
        for (const it of r.data.items) {
          const pid = Number((it as any).productId);
          if (!Number.isNaN(pid)) ids.add(pid);
        }
      }
      setWishedIds(ids);
    } catch {
      setWishedIds(new Set());
    }
  };

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.push("/auth/login");
      return;
    }
    loadWishlist();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const q = (searchParams.get("search") || "").trim();
    const sortParam = (searchParams.get("sort") || "").trim();

    setSort(sortParam === "price_asc" || sortParam === "price_desc" ? (sortParam as any) : "");

    load({
      search: q || undefined,
      sort: sortParam || undefined,
    });
    setCarouselIndex(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const toggleWishlist = async (productId: number) => {
    try {
      const r = await http.post<{ wished: boolean }>("/wishlist/toggle", { productId });
      const wished = Boolean(r.data?.wished);
      setWishedIds((prev) => {
        const next = new Set(prev);
        if (wished) next.add(productId);
        else next.delete(productId);
        return next;
      });
    } catch (e: any) {
      setError(e?.message || "Gagal update wishlist");
    }
  };

  const carouselItems = filteredProducts
    .filter((p) => Boolean(p.image))
    .slice(0, 5);

  if (loading) return <div className="p-4">Loading...</div>;

  return (
    <div className="w-full space-y-6">
      {/* Error Message */}
      {error && (
        <div className="text-sm text-red-600 border border-red-200 bg-red-50 p-4 rounded-xl">
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {error}
          </div>
        </div>
      )}

      {/* Carousel Section dengan Gambar Produk di Kanan */}
      {carouselItems.length > 0 ? (
        <div className="bg-white border border-gray-200 rounded-2xl p-3 shadow-sm w-full overflow-hidden">
          <div className="relative overflow-hidden rounded-xl h-[500px]">
            <div
              className="flex transition-transform duration-700 h-full"
              style={{ transform: `translateX(-${carouselIndex * 100}%)` }}
            >
              {carouselItems.map((p) => (
                <div
                  key={p.id}
                  className="w-full flex-shrink-0 relative group"
                >
                  {/* Latar Belakang Gradient */}
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-50 via-white to-gray-50"></div>
                  
                  {/* Konten Utama */}
                  <div className="relative z-10 h-full flex items-center">
                    {/* Bagian Kiri: Deskripsi */}
                    <div className="w-1/2 h-full flex flex-col justify-center px-8 md:px-12 lg:px-16 py-12">
                      <div className="max-w-2xl">
                        <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 mb-6 leading-tight">
                          {p.name}
                        </h2>
                        
                        {/* Deskripsi */}
                        <div className="text-gray-700 mb-8 text-lg leading-relaxed">
                          {p.description ? (
                            <p className="line-clamp-4">{p.description}</p>
                          ) : (
                            <p className="italic text-gray-600">Produk berkualitas dengan harga terbaik</p>
                          )}
                        </div>
                        
                        {/* Harga dan Stok */}
                        <div className="flex flex-wrap items-center gap-6 mb-8">
                          <div className="flex items-center gap-3">
                            {Number((p as any).discountPercent ?? 0) > 0 ? (
                              <div className="flex items-center gap-3">
                                <span className="text-3xl md:text-4xl font-bold text-orange-600">
                                  Rp {getDiscountedPrice(p).toLocaleString()}
                                </span>
                                <span className="text-lg text-gray-500 line-through">
                                  Rp {p.price.toLocaleString()}
                                </span>
                                <span className="px-3 py-1 bg-red-100 text-red-700 text-sm rounded-full border border-red-200 font-semibold">
                                  -{Number((p as any).discountPercent ?? 0)}%
                                </span>
                              </div>
                            ) : (
                              <span className="text-3xl md:text-4xl font-bold text-orange-600">
                                Rp {p.price.toLocaleString()}
                              </span>
                            )}
                            <span className="px-3 py-1 bg-green-100 text-green-800 text-sm rounded-full border border-green-200">
                              Stok: {p.stock}
                            </span>
                            {p.stock <= 0 ? (
                              <span className="px-3 py-1 bg-red-100 text-red-700 text-sm rounded-full border border-red-200 font-semibold">
                                Stok habis
                              </span>
                            ) : null}

                            <span className="px-3 py-1 bg-yellow-50 text-yellow-800 text-sm rounded-full border border-yellow-200">
                              ⭐ {Number((p as any).avgRating ?? 0).toFixed(1)} ({Number((p as any).reviewCount ?? 0)})
                            </span>
                          </div>
                        </div>
                        
                        {/* Tombol Aksi */}
                        <div className="flex flex-wrap gap-4">
                          <button
                            type="button"
                            className="px-8 py-3 bg-green-600 text-white font-semibold rounded-xl hover:bg-green-700 transition-all duration-300 shadow-lg hover:shadow-xl"
                            onClick={() => router.push(`/user/product/${p.id}`)}
                          >
                            <div className="flex items-center gap-2">
                              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                              </svg>
                              Beli Sekarang
                            </div>
                          </button>
                          <button
                            type="button"
                            className="px-8 py-3 bg-white text-gray-800 font-semibold rounded-xl hover:bg-gray-50 transition-all duration-300 border border-gray-300 hover:border-gray-400 shadow-sm"
                            onClick={() => router.push(`/user/product/${p.id}`)}
                          >
                            <div className="flex items-center gap-2">
                              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              Lihat Detail
                            </div>
                          </button>
                          <button
                            type="button"
                            aria-label={wishedIds.has(p.id) ? "Hapus dari wishlist" : "Simpan ke wishlist"}
                            className={`w-12 h-12 flex items-center justify-center font-bold rounded-xl transition-all duration-300 border shadow-sm ${
                              wishedIds.has(p.id)
                                ? "bg-red-50 text-red-600 border-red-200 hover:bg-red-100"
                                : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
                            }`}
                            onClick={() => toggleWishlist(p.id)}
                          >
                            {wishedIds.has(p.id) ? "♥" : "♡"}
                          </button>
                        </div>
                      </div>
                    </div>
                    
                    {/* Bagian Kanan: Gambar Produk dengan object-fill */}
                    <div className="w-1/2 h-full relative overflow-hidden">
                      <div className="absolute inset-0 flex items-center justify-center p-8">
                        <div className="relative w-full h-4/5 overflow-hidden rounded-2xl shadow-2xl">
                          {/* Gambar Produk dengan object-fill */}
                          <img 
                            src={p.image as string} 
                            alt={p.name}
                            className="w-full h-full object-fill"
                            loading="lazy"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.src = `https://placehold.co/800x600/3b82f6/ffffff?text=${encodeURIComponent(p.name)}`;
                            }}
                          />
                          {/* Efek Overlay Ringan */}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/10 via-transparent to-transparent"></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Navigation */}
            {carouselItems.length > 1 && (
              <>
                {/* Indikator dots */}
                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-3">
                  {carouselItems.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={`w-3 h-3 rounded-full transition-all duration-300 ${
                        idx === carouselIndex 
                          ? "bg-green-600 scale-125 shadow-lg" 
                          : "bg-gray-400 hover:bg-gray-600 hover:scale-110"
                      }`}
                      onClick={() => setCarouselIndex(idx)}
                      aria-label={`Go to slide ${idx + 1}`}
                    />
                  ))}
                </div>

                {/* Navigation buttons */}
                <button
                  type="button"
                  className="absolute left-6 top-1/2 -translate-y-1/2 bg-white/90 border border-gray-300 text-gray-800 rounded-full w-12 h-12 flex items-center justify-center hover:bg-white hover:scale-110 transition-all duration-300 shadow-lg"
                  onClick={() => setCarouselIndex((i) => 
                    (i - 1 + carouselItems.length) % carouselItems.length
                  )}
                  aria-label="Previous"
                >
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="absolute right-6 top-1/2 -translate-y-1/2 bg-white/90 border border-gray-300 text-gray-800 rounded-full w-12 h-12 flex items-center justify-center hover:bg-white hover:scale-110 transition-all duration-300 shadow-lg"
                  onClick={() => setCarouselIndex((i) => 
                    (i + 1) % carouselItems.length
                  )}
                  aria-label="Next"
                >
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-12 text-center">
          <div className="max-w-md mx-auto">
            <div className="w-24 h-24 mx-auto mb-6 bg-gray-200 rounded-full flex items-center justify-center">
              <svg className="w-12 h-12 text-gray-400" fill="currentColor" viewBox="0 0 24 24">
                <path d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <p className="text-gray-600 mb-2">Tidak ada produk dengan gambar untuk ditampilkan</p>
            <p className="text-sm text-gray-500">Coba gunakan filter yang berbeda</p>
          </div>
        </div>
      )}

      {/* Info hasil filter */}
      <div className="flex items-center justify-between px-2">
        <div className="text-sm text-gray-600">
          Menampilkan <span className="font-semibold">{filteredProducts.length}</span> produk dari <span className="font-semibold">{allProducts.length}</span> total produk
        </div>
        {filteredProducts.length > 0 && (
          <div className="text-xs text-gray-500">
            Klik produk untuk melihat detail
          </div>
        )}
      </div>

      {/* Products Grid */}
      {filteredProducts.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredProducts.map((p) => (
            <div
              key={p.id}
              className="border border-gray-200 rounded-2xl bg-white shadow-sm overflow-hidden cursor-pointer hover:shadow-lg transition-all hover:-translate-y-1 group"
              onClick={() => router.push(`/user/product/${p.id}`)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && router.push(`/user/product/${p.id}`)}
            >
              {/* Gambar Produk */}
              <div className="w-full aspect-square overflow-hidden bg-gray-50 relative">
                {p.image ? (
                  <img 
                    src={p.image} 
                    alt={p.name} 
                    className="w-full h-full object-fill group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <svg className="w-12 h-12 text-gray-400" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                )}
                
                {/* Overlay Habis ketika stock = 0 */}
                {p.stock <= 0 && (
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                    <div className="text-white font-bold text-xl px-4 py-2 bg-red-600 rounded-lg">
                      Habis
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    toggleWishlist(p.id);
                  }}
                  aria-label={wishedIds.has(p.id) ? "Hapus dari wishlist" : "Simpan ke wishlist"}
                  className={`absolute top-2 right-2 w-9 h-9 rounded-full text-lg leading-none font-bold border shadow-sm flex items-center justify-center ${
                    wishedIds.has(p.id)
                      ? "bg-red-50 text-red-600 border-red-200"
                      : "bg-white/90 text-gray-700 border-gray-300"
                  }`}
                >
                  {wishedIds.has(p.id) ? "♥" : "♡"}
                </button>
              </div>
              
              {/* Info Produk */}
              <div className="p-3 space-y-2">
                <div className="font-semibold text-sm text-gray-900 line-clamp-2 min-h-10">
                  {p.name}
                </div>
                <div className="text-base font-bold text-orange-600">
                  {Number((p as any).discountPercent ?? 0) > 0 ? (
                    <div className="space-y-0.5">
                      <div className="text-base font-bold text-orange-600">
                        Rp {getDiscountedPrice(p).toLocaleString()}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-500 line-through">
                          Rp {p.price.toLocaleString()}
                        </span>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-100 text-red-700 border border-red-200">
                          -{Number((p as any).discountPercent ?? 0)}%
                        </span>
                      </div>
                    </div>
                  ) : (
                    <>Rp {p.price.toLocaleString()}</>
                  )}
                </div>

                <div className="text-xs text-gray-700 flex items-center justify-between gap-2">
                  <span>Stok: {p.stock}</span>
                  {p.stock <= 0 ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-100 text-red-700 border border-red-200">
                      Habis
                    </span>
                  ) : null}
                </div>

                <div className="text-xs text-gray-700 flex items-center justify-between gap-2">
                  <span>
                    ⭐ {Number((p as any).avgRating ?? 0).toFixed(1)}
                  </span>
                  <span className="text-gray-500">({Number((p as any).reviewCount ?? 0)})</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 border border-gray-200 rounded-2xl bg-gray-50">
          <p className="text-gray-500">Tidak ada produk yang ditemukan</p>
          <button
            className="mt-4 px-4 py-2 text-green-600 hover:text-green-700"
            onClick={handleReset}
          >
            Reset filter
          </button>
        </div>
      )}
    </div>
  );
}