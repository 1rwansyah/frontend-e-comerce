"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { getToken, http } from "../../../../lib/http";

type ReviewUser = { id: string; email: string; role?: string };
type Review = {
  id: number;
  content: string;
  rating: number;
  image?: string | null;
  createdAt: string;
  user: ReviewUser;
  replies?: Review[];
};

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

export default function UserProductDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [me, setMe] = useState<{ id: string; role?: string } | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [ratingFilter, setRatingFilter] = useState<"all" | 1 | 2 | 3 | 4 | 5>("all");
  const [reviewText, setReviewText] = useState<string>("");
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewImage, setReviewImage] = useState<File | null>(null);
  const [reviewImagePreview, setReviewImagePreview] = useState<string | null>(null);
  const [editingReviewId, setEditingReviewId] = useState<number | null>(null);
  const [editingReviewImageUrl, setEditingReviewImageUrl] = useState<string | null>(null);
  const [removeExistingReviewImage, setRemoveExistingReviewImage] = useState<boolean>(false);
  const [reviewFormTouched, setReviewFormTouched] = useState<boolean>(false);
  const [reviewEditMode, setReviewEditMode] = useState<boolean>(false);
  const [reviewLoading, setReviewLoading] = useState<boolean>(false);
  const [replyToId, setReplyToId] = useState<number | null>(null);
  const [replyText, setReplyText] = useState<string>("");

  const productId = Number(params?.id);

  const load = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await http.get<Product>(`/products/${productId}`);
      setProduct(res.data);

      const r = await http.get<{ reviews: Review[] }>(`/reviews/${productId}`);
      setReviews(Array.isArray(r.data?.reviews) ? r.data.reviews : []);
    } catch (e: any) {
      setError(e?.message || "Gagal memuat detail produk");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!me?.id) return;
    const mine = (reviews || []).find((rv) => rv.user?.id === me.id);
    if (!mine) {
      setEditingReviewId(null);
      setEditingReviewImageUrl(null);
      setRemoveExistingReviewImage(false);
      setReviewFormTouched(false);
      setReviewEditMode(false);
      return;
    }

    // only sync server -> form when switching to a different review id,
    // or when user hasn't started editing (prevents draft from being overwritten)
    const switching = editingReviewId !== mine.id;
    if (switching || !reviewFormTouched) {
      setEditingReviewId(mine.id);
      setReviewText(mine.content || "");
      setReviewRating(Number(mine.rating || 5));
      setEditingReviewImageUrl((mine.image as any) || null);
      setRemoveExistingReviewImage(false);
      setReviewImage(null);
      setReviewFormTouched(false);
      setReviewEditMode(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me?.id, reviews]);

  const submitReply = async (parentId: number) => {
    if (!productId || Number.isNaN(productId)) return;
    const content = replyText.trim();
    if (!content) {
      setError("Balasan tidak boleh kosong");
      return;
    }
    setError(null);
    setReviewLoading(true);
    try {
      const fd = new FormData();
      fd.append("content", content);
      fd.append("parentId", String(parentId));
      const created = await http.post<Review>(`/reviews/${productId}`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setReviews((prev) =>
        prev.map((r) =>
          r.id === parentId
            ? { ...r, replies: [...(r.replies || []), created.data] }
            : r
        )
      );

      setReplyToId(null);
      setReplyText("");
    } catch (e: any) {
      setError(e?.message || "Gagal mengirim balasan");
    } finally {
      setReviewLoading(false);
    }
  };

  const deleteReview = async (reviewId: number) => {
    if (!confirm("Hapus komentar ini?")) return;
    setError(null);
    try {
      await http.delete(`/reviews/${reviewId}`);
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
    } catch (e: any) {
      setError(e?.message || "Gagal menghapus komentar");
    }
  };

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.push("/auth/login");
      return;
    }

    try {
      const raw = typeof window === "undefined" ? null : window.localStorage.getItem("user");
      if (raw) {
        const u = JSON.parse(raw);
        if (u?.id) setMe({ id: String(u.id), role: u?.role });
      }
    } catch {
      // ignore
    }

    if (!productId || Number.isNaN(productId)) {
      setError("Produk tidak ditemukan");
      setLoading(false);
      return;
    }

    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  useEffect(() => {
    const handler = () => {
      load();
    };
    if (typeof window !== "undefined") {
      window.addEventListener("stock-updated", handler);
    }
    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("stock-updated", handler);
      }
    };
  }, []);

  useEffect(() => {
    if (!reviewImage) {
      setReviewImagePreview(null);
      return;
    }
    const url = URL.createObjectURL(reviewImage);
    setReviewImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [reviewImage]);

  const addToCart = async () => {
    if (!product) return;
    if ((product.stock ?? 0) <= 0) {
      setError("Stok habis");
      return;
    }
    setError(null);
    setMessage(null);
    try {
      await http.post("/cart", { productId: product.id, qty: 1 });
      setMessage("Ditambahkan ke keranjang");
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("cart-updated"));
      }
    } catch (e: any) {
      setError(e?.message || "Gagal menambahkan ke keranjang");
    }
  };

  const buyNow = async () => {
    if (!product) return;
    if ((product.stock ?? 0) <= 0) {
      setError("Stok habis");
      return;
    }
    setError(null);
    setMessage(null);
    try {
      await http.post("/cart", { productId: product.id, qty: 1 });
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("cart-updated"));
      }
      await http.post("/orders");
      setMessage("Order dibuat");
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("cart-updated"));
      }
      router.push("/user/orders");
    } catch (e: any) {
      setError(e?.message || "Gagal membuat order");
    }
  };

  const submitReview = async () => {
    if (!productId || Number.isNaN(productId)) return;
    const content = reviewText.trim();
    if (!content) {
      setError("Komentar tidak boleh kosong");
      return;
    }
    setError(null);
    setReviewLoading(true);
    try {
      const fd = new FormData();
      fd.append("content", content);
      fd.append("rating", String(reviewRating));
      if (reviewImage) fd.append("image", reviewImage);

      if (editingReviewId) {
        if (removeExistingReviewImage && !reviewImage) {
          fd.append("removeImage", "true");
        }
        const updated = await http.put<Review>(`/reviews/${editingReviewId}`, fd, {
          headers: { "Content-Type": "multipart/form-data" },
        });

        setReviews((prev) => prev.map((r) => (r.id === editingReviewId ? { ...r, ...updated.data } : r)));
        setMessage("Komentar berhasil diubah");
        setReviewImage(null);
        setRemoveExistingReviewImage(false);
        setEditingReviewImageUrl((updated.data as any)?.image || null);
        setReviewFormTouched(false);
        setReviewEditMode(false);
        return;
      }

      const created = await http.post<Review>(`/reviews/${productId}`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setReviews((prev) => [created.data, ...prev]);
      setReviewText("");
      setReviewRating(5);
      setReviewImage(null);
      setReviewFormTouched(false);
    } catch (e: any) {
      setError(e?.message || "Gagal mengirim komentar");
    } finally {
      setReviewLoading(false);
    }
  };

  if (loading) return <div className="p-4 text-gray-900">Loading...</div>;

  if (error) {
    return (
      <div className="space-y-3">
        <button
          type="button"
          className="text-sm font-medium text-gray-900 hover:text-green-700"
          onClick={() => router.push("/user/product")}
        >
          ← Kembali
        </button>
        <div className="border border-red-200 bg-red-50 text-red-700 rounded-2xl p-4">{error}</div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="space-y-3">
        <button
          type="button"
          className="text-sm font-medium text-gray-900 hover:text-green-700"
          onClick={() => router.push("/user/product")}
        >
          ← Kembali
        </button>
        <div className="border rounded-2xl p-4 bg-white text-gray-900">Produk tidak ditemukan</div>
      </div>
    );
  }

  const reviewLocked = Boolean(editingReviewId) && !reviewEditMode;
  const userReviews = (reviews || []).filter((r) => String(r.user?.role || "").toLowerCase() !== "admin");

  return (
    <div className="space-y-4">
      <button
        type="button"
        className="text-sm font-medium text-gray-900 hover:text-green-700"
        onClick={() => router.push("/user/product")}
      >
        ← Kembali
      </button>

      {message ? (
        <div className="text-sm text-green-700 border border-green-200 bg-green-50 p-2 rounded">
          {message}
        </div>
      ) : null}

      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            {product.image ? (
              <div className="w-full aspect-square overflow-hidden rounded-2xl bg-gray-50 border border-gray-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={product.image} alt={product.name} className="block w-full h-full object-cover" />
              </div>
            ) : (
              <div className="w-full aspect-square rounded-2xl bg-gray-50 border border-gray-100" />
            )}
          </div>

          <div className="space-y-3">
            <div className="text-lg font-bold text-gray-900">{product.name}</div>
            {Number((product as any).discountPercent ?? 0) > 0 ? (
              <div className="space-y-1">
                <div className="text-3xl font-extrabold text-gray-900">
                  Rp {getDiscountedPrice(product).toLocaleString()}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-500 line-through">Rp {product.price.toLocaleString()}</span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700 border border-red-200">
                    -{Number((product as any).discountPercent ?? 0)}%
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-3xl font-extrabold text-gray-900">Rp {product.price.toLocaleString()}</div>
            )}
            <div className="text-sm text-gray-700">
              Stok: <span className="font-semibold text-gray-900">{product.stock}</span>
              {(product.stock ?? 0) <= 0 ? (
                <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700 border border-red-200">
                  Stok habis
                </span>
              ) : null}
            </div>

            {product.description ? (
              <div className="pt-2">
                <div className="text-sm font-semibold text-gray-900">Deskripsi</div>
                <div className="mt-2 text-sm text-gray-800 leading-relaxed whitespace-pre-wrap">
                  {product.description}
                </div>
              </div>
            ) : null}

            <div className="border border-gray-200 rounded-2xl p-4 space-y-3">
              <button
                disabled={(product.stock ?? 0) <= 0}
                className="w-full bg-green-600 text-white rounded-xl px-4 py-3 font-semibold hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={buyNow}
              >
                Buy
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={(product.stock ?? 0) <= 0}
                  className="w-full border border-green-600 bg-white text-green-700 rounded-xl px-4 py-3 font-semibold hover:bg-green-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={addToCart}
                >
                  + Keranjang
                </button>
                <button
                  type="button"
                  className="w-full border border-gray-300 bg-white text-gray-900 rounded-xl px-4 py-3 font-semibold hover:bg-gray-50"
                  onClick={() => router.push("/user/cart")}
                >
                  Lihat Keranjang
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-4 space-y-3">
        <div className="text-base font-bold text-gray-900">Komentar</div>

        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-700">
            {userReviews.length > 0 ? (
              <>
                <span className="font-semibold text-gray-900">
                  ⭐ {(userReviews.reduce((s, r) => s + Number(r.rating || 0), 0) / userReviews.length).toFixed(1)}
                </span>{" "}
                <span className="text-gray-700">({userReviews.length} ulasan)</span>
              </>
            ) : (
              <span className="text-gray-700">Belum ada ulasan</span>
            )}
          </div>
        </div>

        <div className="space-y-2">
          {editingReviewId && !reviewEditMode ? (
            <div className="text-xs text-gray-800 border border-gray-200 bg-gray-50 p-2 rounded-xl flex items-center justify-between gap-2">
              <div>
                <span className="font-semibold">Anda sudah memberikan komentar.</span> Untuk mengubah, klik Edit.
              </div>
              <button
                type="button"
                className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700"
                onClick={() => {
                  setReviewEditMode(true);
                  setReviewFormTouched(false);
                }}
              >
                Edit
              </button>
            </div>
          ) : null}

          {editingReviewId && reviewEditMode ? (
            <div className="text-xs text-blue-700 border border-blue-200 bg-blue-50 p-2 rounded-xl">
              Mode edit aktif. Ubah rating/komentar/gambar lalu simpan.
            </div>
          ) : null}

          <div className="flex items-center gap-2">
            <div className="text-sm font-semibold text-gray-900">Rating:</div>
            <div className="flex items-center">
              {Array.from({ length: 5 }).map((_, i) => {
                const v = i + 1;
                const active = v <= reviewRating;
                return (
                  <button
                    key={v}
                    type="button"
                    disabled={reviewLocked}
                    onClick={() => {
                      setReviewRating(v);
                      setReviewFormTouched(true);
                    }}
                    className={`text-xl leading-none px-1 ${active ? "text-yellow-500" : "text-gray-300"} ${reviewLocked ? "opacity-50 cursor-not-allowed" : ""}`}
                    aria-label={`Set rating ${v}`}
                  >
                    ★
                  </button>
                );
              })}
            </div>
          </div>

          <textarea
            value={reviewText}
            onChange={(e) => {
              setReviewText(e.target.value);
              setReviewFormTouched(true);
            }}
            rows={3}
            disabled={reviewLocked}
            className={`w-full border border-gray-300 rounded-xl px-3 py-2 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 ${
              reviewLocked ? "bg-gray-50 opacity-75 cursor-not-allowed" : ""
            }`}
            placeholder="Tulis komentar tentang produk ini..."
          />

          <div className="space-y-2">
            <input
              type="file"
              accept="image/*"
              className="w-full text-sm text-gray-900"
              disabled={reviewLocked}
              onChange={(e) => {
                setReviewImage(e.target.files?.[0] || null);
                setReviewFormTouched(true);
                setRemoveExistingReviewImage(false);
              }}
            />

            {editingReviewImageUrl && !reviewImagePreview ? (
              <div className="space-y-2">
                <div className="w-full max-w-xs aspect-square overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={editingReviewImageUrl} alt="review" className="block w-full h-full object-cover" />
                </div>
                <label className="flex items-center gap-2 text-sm text-gray-800">
                  <input
                    type="checkbox"
                    checked={removeExistingReviewImage}
                    disabled={reviewLocked}
                    onChange={(e) => {
                      setRemoveExistingReviewImage(e.target.checked);
                      setReviewFormTouched(true);
                    }}
                  />
                  Hapus gambar lama
                </label>
              </div>
            ) : null}

            {reviewImagePreview ? (
              <div className="w-full max-w-xs aspect-square overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={reviewImagePreview} alt="preview" className="block w-full h-full object-cover" />
              </div>
            ) : null}
          </div>

          <button
            type="button"
            disabled={reviewLoading || reviewLocked}
            onClick={submitReview}
            className="px-4 py-2 rounded-xl bg-green-600 text-white font-semibold hover:bg-green-700 disabled:opacity-50"
          >
            {editingReviewId ? "Simpan Perubahan" : "Kirim"}
          </button>
        </div>

        {reviews.length === 0 ? (
          <div className="text-sm text-gray-700">Belum ada komentar</div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setRatingFilter("all")}
                className={`px-3 py-1.5 rounded-xl border text-sm font-semibold ${
                  ratingFilter === "all"
                    ? "bg-gray-900 text-white border-gray-900"
                    : "bg-white text-gray-900 border-gray-200 hover:bg-gray-50"
                }`}
              >
                All
              </button>
              {([1, 2, 3, 4, 5] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setRatingFilter(v)}
                  className={`px-3 py-1.5 rounded-xl border text-sm font-semibold ${
                    ratingFilter === v
                      ? "bg-yellow-500 text-white border-yellow-500"
                      : "bg-white text-gray-900 border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  {v} ★
                </button>
              ))}
            </div>

            {reviews
              .filter((rv) => {
                const role = String(rv.user?.role || "").toLowerCase();
                const isAdmin = role === "admin";
                if (ratingFilter === "all") return true;
                if (isAdmin) return false;
                return Number(rv.rating || 0) === ratingFilter;
              })
              .map((rv) => {
              const role = String(rv.user?.role || "").toLowerCase();
              const isAdmin = role === "admin";
              const canDelete = me && rv.user?.id === me.id;
              return (
                <div key={rv.id} className="border border-gray-200 rounded-xl p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="text-sm font-semibold text-gray-900 break-all">{rv.user?.email || "-"}</div>
                      {isAdmin ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-gray-900 text-white">
                          Admin
                        </span>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-2">
                      {canDelete ? (
                        <button
                          type="button"
                          onClick={() => deleteReview(rv.id)}
                          className="text-xs text-red-600 hover:text-red-700 font-semibold"
                        >
                          Hapus
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => {
                          setReplyToId(rv.id);
                          setReplyText("");
                        }}
                        className="text-xs text-blue-700 hover:text-blue-800 font-semibold"
                      >
                        Balas
                      </button>
                      <div className="text-xs text-gray-600">{new Date(rv.createdAt).toLocaleString()}</div>
                    </div>
                  </div>
                  {!isAdmin ? (
                    <div className="mt-1 flex items-center gap-1">
                      {Array.from({ length: 5 }).map((_, i) => {
                        const v = i + 1;
                        return (
                          <span key={v} className={v <= Number(rv.rating || 0) ? "text-yellow-500" : "text-gray-300"}>
                            ★
                          </span>
                        );
                      })}
                    </div>
                  ) : null}
                  <div className="mt-2 text-sm text-gray-900 whitespace-pre-wrap">{rv.content}</div>
                  {rv.image ? (
                    <div className="mt-3 w-full max-w-xs aspect-square overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={rv.image} alt="review" className="block w-full h-full object-cover" />
                    </div>
                  ) : null}

                  {replyToId === rv.id ? (
                    <div className="mt-3 border border-gray-200 rounded-xl p-3 bg-gray-50 space-y-2">
                      <textarea
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        rows={2}
                        className="w-full border border-gray-300 rounded-xl px-3 py-2 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500"
                        placeholder="Tulis balasan..."
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={reviewLoading}
                          onClick={() => submitReply(rv.id)}
                          className="px-3 py-2 rounded-xl bg-green-600 text-white text-sm font-semibold hover:bg-green-700 disabled:opacity-50"
                        >
                          Kirim balasan
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setReplyToId(null);
                            setReplyText("");
                          }}
                          className="px-3 py-2 rounded-xl border border-gray-300 bg-white text-gray-900 text-sm font-semibold hover:bg-gray-50"
                        >
                          Batal
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {Array.isArray(rv.replies) && rv.replies.length > 0 ? (
                    <div className="mt-3 space-y-2 pl-4 border-l border-gray-200">
                      {(rv.replies || []).map((rep) => {
                        const repRole = String(rep.user?.role || "").toLowerCase();
                        const repIsAdmin = repRole === "admin";
                        const canDeleteReply = me && rep.user?.id === me.id;
                        return (
                          <div key={rep.id} className="border border-gray-200 rounded-xl p-3 bg-white">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <div className="text-sm font-semibold text-gray-900 break-all">{rep.user?.email || "-"}</div>
                                {repIsAdmin ? (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-gray-900 text-white">
                                    Admin
                                  </span>
                                ) : null}
                              </div>
                              <div className="flex items-center gap-2">
                                {canDeleteReply ? (
                                  <button
                                    type="button"
                                    onClick={() => deleteReview(rep.id)}
                                    className="text-xs text-red-600 hover:text-red-700 font-semibold"
                                  >
                                    Hapus
                                  </button>
                                ) : null}
                                <div className="text-xs text-gray-600">{new Date(rep.createdAt).toLocaleString()}</div>
                              </div>
                            </div>
                            <div className="mt-2 text-sm text-gray-900 whitespace-pre-wrap">{rep.content}</div>
                          </div>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
