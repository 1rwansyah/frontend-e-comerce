/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getToken, http } from "../../../lib/http";
import { 
  Plus, 
  Edit, 
  Trash2, 
  Package, 
  DollarSign, 
  TrendingUp,
  RefreshCw
} from "lucide-react";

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

type ReviewUser = { id: string; email: string; role?: string };
type Review = { 
  id: number; 
  content: string; 
  rating: number; 
  image?: string | null; 
  createdAt: string; 
  user: ReviewUser 
  replies?: Review[];
};

export default function AdminProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [me, setMe] = useState<{ id: string } | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const [formData, setFormData] = useState<{
    name: string;
    description: string;
    price: number | "";
    discountPercent: number | "";
    stock: number | "";
  }>({
    name: "",
    description: "",
    price: 0,
    discountPercent: 0,
    stock: 0,
  });

  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewProduct, setReviewProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewText, setReviewText] = useState<string>("");
  const [reviewImage, setReviewImage] = useState<File | null>(null);
  const [reviewImagePreview, setReviewImagePreview] = useState<string | null>(null);
  const [reviewLoading, setReviewLoading] = useState<boolean>(false);
  const [replyToId, setReplyToId] = useState<number | null>(null);
  const [replyText, setReplyText] = useState<string>("");

  useEffect(() => {
    if (!reviewImage) {
      setReviewImagePreview(null);
      return;
    }
    const url = URL.createObjectURL(reviewImage);
    setReviewImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [reviewImage]);

  const loadProducts = async () => {
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      const res = await http.get<Product[]>("/products");
      setProducts(res.data);
    } catch (e: any) {
      setError(e?.message || "Failed to load products");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = getToken();
    const role = typeof window === "undefined" ? null : window.localStorage.getItem("role");

    try {
      const raw = typeof window === "undefined" ? null : window.localStorage.getItem("user");
      if (raw) {
        const u = JSON.parse(raw);
        if (u?.id) setMe({ id: String(u.id) });
      }
    } catch {}

    if (!token) {
      router.push("/auth/login");
      return;
    }

    if (role !== "admin") {
      router.push("/user/product");
      return;
    }

    loadProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: name === "name" ? value : value === "" ? "" : Number(value),
    });
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const priceNum = formData.price === "" ? 0 : Number(formData.price);
    if (!formData.name || !Number.isFinite(priceNum) || priceNum <= 0) {
      setError("Please fill all required fields correctly");
      return;
    }

    try {
      const payload: any = {
        name: formData.name,
        description: (formData as any).description,
        price: priceNum,
        stock: formData.stock === "" ? 0 : Number(formData.stock),
        discountPercent: formData.discountPercent === "" ? 0 : Number(formData.discountPercent),
      };
      const created = await http.post<Product>("/products", payload);

      if (imageFile && created.data?.id) {
        const fd = new FormData();
        fd.append("image", imageFile);
        await http.post(`/products/${created.data.id}/image`, fd, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }

      setMessage("Product created successfully!");
      setFormData({ name: "", description: "", price: 0, discountPercent: 0, stock: 0 });
      setImageFile(null);
      setIsCreating(false);
      await loadProducts();
    } catch (e: any) {
      setError(e?.message || "Failed to create product");
    }
  };

  const handleUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    setError(null);
    setMessage(null);

    try {
      const payload: any = {
        name: formData.name,
        description: (formData as any).description,
      };
      if (formData.price !== "") payload.price = Number(formData.price);
      if (formData.stock !== "") payload.stock = Number(formData.stock);
      if (formData.discountPercent !== "") payload.discountPercent = Number(formData.discountPercent);

      await http.put(`/products/${editingProduct.id}`, payload);

      if (imageFile) {
        const fd = new FormData();
        fd.append("image", imageFile);
        await http.post(`/products/${editingProduct.id}/image`, fd, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }

      setMessage("Product updated successfully!");
      setEditingProduct(null);
      setFormData({ name: "", description: "", price: 0, discountPercent: 0, stock: 0 });
      setImageFile(null);
      await loadProducts();
    } catch (e: any) {
      setError(e?.message || "Failed to update product");
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this product?")) return;

    setError(null);
    setMessage(null);
    try {
      await http.delete(`/products/${id}`);
      setMessage("Product deleted successfully!");
      await loadProducts();
    } catch (e: any) {
      setError(e?.message || "Failed to delete product");
    }
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      description: (product as any).description || "",
      price: product.price,
      discountPercent: Number((product as any).discountPercent ?? 0),
      stock: product.stock,
    });
    setImageFile(null);
    setImagePreview(product.image || null);
    setIsCreating(false);
  };

  const openReviewModal = async (product: Product) => {
    setError(null);
    setMessage(null);
    setReviewProduct(product);
    setReviewOpen(true);
    setReviewLoading(true);
    try {
      const r = await http.get<{ reviews: Review[] }>(`/reviews/${product.id}`);
      setReviews(Array.isArray(r.data?.reviews) ? r.data.reviews : []);
    } catch (e: any) {
      setError(e?.message || "Failed to load comments");
    } finally {
      setReviewLoading(false);
    }
  };

  const submitAdminComment = async () => {
    if (!reviewProduct) return;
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
      if (reviewImage) fd.append("image", reviewImage);

      const created = await http.post<Review>(`/reviews/${reviewProduct.id}`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setReviews((prev) => [created.data, ...prev]);
      setReviewText("");
      setReviewImage(null);
    } catch (e: any) {
      setError(e?.message || "Failed to submit comment");
    } finally {
      setReviewLoading(false);
    }
  };

  const deleteOwnComment = async (reviewId: number, ownerId?: string) => {
    if (!me?.id || !ownerId || ownerId !== me.id) return;
    if (!confirm("Hapus komentar ini?")) return;
    setError(null);
    try {
      await http.delete(`/reviews/${reviewId}`);
      if (reviewProduct) {
        const r = await http.get<{ reviews: Review[] }>(`/reviews/${reviewProduct.id}`);
        setReviews(Array.isArray(r.data?.reviews) ? r.data.reviews : []);
      }
    } catch (e: any) {
      setError(e?.message || "Failed to delete comment");
    }
  };

  const submitReply = async (parentId: number) => {
    if (!reviewProduct) return;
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
      const created = await http.post<Review>(`/reviews/${reviewProduct.id}`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setReviews((prev) =>
        prev.map((r) =>
          r.id === parentId ? { ...r, replies: [...(r.replies || []), created.data] } : r
        )
      );

      setReplyToId(null);
      setReplyText("");
    } catch (e: any) {
      setError(e?.message || "Failed to submit reply");
    } finally {
      setReviewLoading(false);
    }
  };

  const totalValue = products.reduce((sum, p) => sum + (p.price * p.stock), 0);
  const totalStock = products.reduce((sum, p) => sum + p.stock, 0);
  const averagePrice = products.length > 0 
    ? products.reduce((sum, p) => sum + p.price, 0) / products.length 
    : 0;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-gray-600">Loading products...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs text-gray-500">Ringkasan</div>
          <div className="text-lg font-bold text-gray-900">Produk & Stok</div>
        </div>
        <button
          onClick={() => loadProducts()}
          className="flex items-center gap-2 px-4 py-2 text-sm bg-white border border-gray-300 text-gray-900 rounded-lg hover:bg-gray-50 transition-colors"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Products</p>
              <p className="text-2xl font-bold mt-1 text-gray-900">{products.length}</p>
            </div>
            <div className="p-3 bg-blue-50 rounded-lg">
              <Package className="text-blue-600" size={24} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Stock Value</p>
              <p className="text-2xl font-bold mt-1 text-gray-900">${totalValue.toLocaleString()}</p>
            </div>
            <div className="p-3 bg-green-50 rounded-lg">
              <DollarSign className="text-green-600" size={24} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Average Price</p>
              <p className="text-2xl font-bold mt-1 text-gray-900">${averagePrice.toFixed(2)}</p>
            </div>
            <div className="p-3 bg-purple-50 rounded-lg">
              <TrendingUp className="text-purple-600" size={24} />
            </div>
          </div>
        </div>
      </div>

      {/* Error & Message Alerts */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl">
          <div className="flex items-center justify-between">
            <p className="text-red-600">{error}</p>
            <button onClick={() => setError(null)} className="text-red-400 hover:text-red-600">
              ×
            </button>
          </div>
        </div>
      )}

      {message && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl">
          <div className="flex items-center justify-between">
            <p className="text-green-600">{message}</p>
            <button onClick={() => setMessage(null)} className="text-green-400 hover:text-green-600">
              ×
            </button>
          </div>
        </div>
      )}

      {/* Create/Edit Form */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900">
            {editingProduct ? "Edit Product" : "Create New Product"}
          </h2>

          {!isCreating && !editingProduct && (
            <button
              onClick={() => {
                setIsCreating(true);
                setEditingProduct(null);
                setFormData({ name: "", description: "", price: 0, discountPercent: 0, stock: 0 });
                setImageFile(null);
                setImagePreview(null);
              }}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:opacity-90 transition-opacity"
            >
              <Plus size={20} />
              Add Product
            </button>
          )}
        </div>

        {(isCreating || editingProduct) && (
          <form onSubmit={editingProduct ? handleUpdate : handleCreate} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nama Produk *
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 placeholder:text-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Masukkan nama produk"
                  required
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Deskripsi (Opsional)
                </label>
                <textarea
                  name="description"
                  value={(formData as any).description}
                  onChange={(e) => setFormData({ ...(formData as any), description: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 placeholder:text-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent min-h-28"
                  placeholder="Contoh: Smartphone 8/256GB, layar AMOLED, baterai 5000mAh..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Harga *
                </label>
                <input
                  type="number"
                  name="price"
                  value={formData.price}
                  onChange={handleInputChange}
                  min="0"
                  step="0.01"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 placeholder:text-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="0"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Diskon (%)
                </label>
                <input
                  type="number"
                  name="discountPercent"
                  value={(formData as any).discountPercent}
                  onChange={handleInputChange}
                  min="0"
                  max="100"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 placeholder:text-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="0"
                />
                <div className="text-xs text-gray-500 mt-1">0 - 100</div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Stok
                </label>
                <input
                  type="number"
                  name="stock"
                  value={formData.stock}
                  onChange={handleInputChange}
                  min="0"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 placeholder:text-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="0"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Gambar Produk (Opsional)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  className="w-full text-sm text-gray-900"
                  onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                />

                <p className="text-xs text-gray-500 mt-2">Maks 5MB. Format: JPG/PNG/WebP</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Preview</label>
                <div className="w-full h-48 rounded-lg border border-gray-200 bg-gray-50 overflow-hidden flex items-center justify-center">
                  {imagePreview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={imagePreview} alt="preview" className="w-full h-full object-contain" />
                  ) : (
                    <span className="text-xs text-gray-400">Belum ada gambar</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-medium rounded-lg hover:opacity-90 transition-opacity"
              >
                {editingProduct ? "Update Product" : "Create Product"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsCreating(false);
                  setEditingProduct(null);
                  setFormData({ name: "", description: "", price: 0, discountPercent: 0, stock: 0 });
                  setImageFile(null);
                  setImagePreview(null);
                }}
                className="px-6 py-3 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Products Grid */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900">Products ({products.length})</h2>
        </div>

        {products.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-gray-200">
            <Package size={48} className="text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No products yet</h3>
            <p className="text-gray-600 mb-4">Get started by creating your first product</p>
            <button
              onClick={() => {
                setIsCreating(true);
                setEditingProduct(null);
                setFormData({ name: "", description: "", price: 0, discountPercent: 0, stock: 0 });
                setImageFile(null);
                setImagePreview(null);
              }}
              className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:opacity-90 transition-opacity"
            >
              <Plus size={20} />
              Create Product
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => (
              <div 
                key={product.id} 
                className="bg-white rounded-2xl border border-gray-200 p-6 hover:shadow-md transition-shadow"
              >
                <div className="space-y-4">
                  {product.image ? (
                    <div className="w-full h-40 rounded-xl overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={product.image} alt={product.name} className="block w-full h-full object-cover" />
                    </div>
                  ) : null}
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-lg text-gray-900">{product.name}</h3>
                      <p className="text-sm text-gray-500 mt-1">
                        Created by {product.createdBy}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openReviewModal(product)}
                        className="px-3 py-2 text-gray-900 border border-gray-300 hover:bg-gray-50 rounded-lg transition-colors text-sm"
                        title="Komentar"
                      >
                        Komentar
                      </button>
                      <button
                        onClick={() => handleEdit(product)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Edit"
                      >
                        <Edit size={18} />
                      </button>
                      <button
                        onClick={() => handleDelete(product.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <p className="text-sm text-gray-500">Price</p>
                      <p className="text-2xl font-bold text-green-600">
                        ${product.price.toLocaleString()}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm text-gray-500">Stock</p>
                      <p className={`text-2xl font-bold ${
                        product.stock > 10 ? 'text-blue-600' : 
                        product.stock > 0 ? 'text-yellow-600' : 'text-red-600'
                      }`}>
                        {product.stock}
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-gray-100">
                    <div className="flex justify-between text-sm text-gray-500">
                      <span>Stock Value</span>
                      <span className="font-medium text-gray-900">
                        ${(product.price * product.stock).toLocaleString()}
                      </span>
                    </div>
                    <div className="text-xs text-gray-400 mt-2">
                      Created: {new Date(product.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {reviewOpen ? (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white rounded-2xl border border-gray-200 shadow-xl">
            <div className="p-4 border-b border-gray-200 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs text-gray-500">Komentar Produk</div>
                <div className="text-lg font-bold text-gray-900">{reviewProduct?.name}</div>
              </div>
              <button
                type="button"
                className="px-3 py-2 rounded-lg border border-gray-300 bg-white text-gray-900 hover:bg-gray-50"
                onClick={() => {
                  setReviewOpen(false);
                  setReviewProduct(null);
                  setReviews([]);
                  setReviewText("");
                  setReviewImage(null);
                }}
              >
                Tutup
              </button>
            </div>

            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-700">
                  {reviews.length > 0 ? (
                    <>
                      <span className="font-semibold text-gray-900">{reviews.length}</span> komentar
                    </>
                  ) : (
                    <span className="text-gray-700">Belum ada komentar</span>
                  )}
                </div>
              </div>

              <div className="space-y-2 border border-gray-200 rounded-xl p-3 bg-gray-50">
                <div className="text-sm font-semibold text-gray-900">Komentar Admin</div>
                <textarea
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  rows={3}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Tulis komentar sebagai admin..."
                />
                <div className="space-y-2">
                  <input
                    type="file"
                    accept="image/*"
                    className="w-full text-sm text-gray-900"
                    onChange={(e) => setReviewImage(e.target.files?.[0] || null)}
                  />
                  {reviewImagePreview ? (
                    <div className="w-full max-w-xs aspect-square overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={reviewImagePreview} alt="preview" className="block w-full h-full object-cover" />
                    </div>
                  ) : null}
                </div>
                <button
                  type="button"
                  disabled={reviewLoading}
                  onClick={submitAdminComment}
                  className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-50"
                >
                  Kirim
                </button>
              </div>

              {/* Admin tidak memberi rating & tidak membuat komentar utama. Admin hanya membalas komentar user. */}
              {reviews.length > 0 && (
                <div className="space-y-3 max-h-[50vh] overflow-auto pr-1">
                  {reviews.map((rv) => {
                    const role = String(rv.user?.role || "").toLowerCase();
                    const isAdmin = role === "admin";
                    const canDelete = Boolean(me?.id) && String(rv.user?.id || "") === String(me?.id);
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
                                onClick={() => deleteOwnComment(rv.id, rv.user?.id)}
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
                          </div>
                        </div>

                        <div className="mt-1 flex items-center gap-1">
                          {/* <div className="text-xs text-gray-500">Rating: {rv.rating}</div> */}
                        </div>
                        <div className="mt-2 text-sm text-gray-900 whitespace-pre-wrap">{rv.content}</div>
                        {rv.image ? (
                          <div className="mt-3 w-full max-w-xs aspect-square overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={rv.image} alt="review" className="block w-full h-full object-cover" />
                          </div>
                        ) : null}

                        {Array.isArray(rv.replies) && rv.replies.length > 0 ? (
                          <div className="mt-3 space-y-2 pl-4 border-l border-gray-200">
                            {(rv.replies || []).map((rep) => {
                              const repRole = String(rep.user?.role || "").toLowerCase();
                              const repIsAdmin = repRole === "admin";
                              const canDeleteReply = Boolean(me?.id) && String(rep.user?.id || "") === String(me?.id);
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
                                          onClick={() => deleteOwnComment(rep.id, rep.user?.id)}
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

                        {replyToId === rv.id ? (
                          <div className="mt-3 border border-gray-200 rounded-xl p-3 bg-gray-50 space-y-2">
                            <textarea
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              rows={2}
                              className="w-full border border-gray-300 rounded-xl px-3 py-2 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                              placeholder="Tulis balasan..."
                            />
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={reviewLoading}
                                onClick={() => submitReply(rv.id)}
                                className="px-3 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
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
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}

      <div className="bg-white border border-gray-200 rounded-2xl p-4 text-sm text-gray-700">
        <div className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
          <div>
            Total nilai stok: <span className="font-semibold text-gray-900">${totalValue.toLocaleString()}</span>
          </div>
          <div>
            Total stok: <span className="font-semibold text-gray-900">{totalStock}</span> item
          </div>
        </div>
      </div>
    </div>
  );
}