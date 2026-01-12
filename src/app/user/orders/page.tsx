"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { getToken, http } from "../../../lib/http";

const formatTimeLocal = (d: Date) => {
  const pad = (n: number) => String(n).padStart(2, "0");
  const hh = pad(d.getHours());
  const mm = pad(d.getMinutes());
  return `${hh}:${mm}`;
};

const formatIDR = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(
    Math.round(n || 0)
  );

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

type OrderItem = {
  id: number;
  orderId: number;
  productId: number;
  qty: number;
  price: number;
  product: Product;
};

type Order = {
  id: number;
  userId: string;
  total: number;
  status: "pending" | "paid" | "cancelled" | string;
  createdAt: string;
  items: OrderItem[];
  recipientName?: string | null;
  phone?: string | null;
  address?: string | null;
  postalCode?: string | null;
};

type ShippingDraft = {
  recipientName: string;
  phone: string;
  address: string;
  postalCode: string;
};

export default function OrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [justPaid, setJustPaid] = useState<Set<number>>(new Set());
  const [defaultsLoaded, setDefaultsLoaded] = useState(false);
  const [defaultDraft, setDefaultDraft] = useState<ShippingDraft>({
    recipientName: "",
    phone: "",
    address: "",
    postalCode: "",
  });
  const [shippingDrafts, setShippingDrafts] = useState<Record<number, ShippingDraft>>({});
  const [savingOrderShipping, setSavingOrderShipping] = useState<Set<number>>(new Set());
  const [savingDefault, setSavingDefault] = useState(false);

  const payableOrders = useMemo(() => {
    const now = new Date();
    return (orders || []).filter((o) => {
      const created = new Date(o.createdAt);
      const deadline = new Date(created.getTime() + 15 * 60 * 1000);
      const statusLower = String(o.status).toLowerCase();
      return statusLower === "pending" && now <= deadline;
    });
  }, [orders]);

  const STORAGE_KEY = "paid_orders";
  const savePaidLocal = (ids: Set<number>) => {
    try {
      const arr = Array.from(ids);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
    } catch {}
  };
  const loadPaidLocal = (): Set<number> => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return new Set();
      const arr = JSON.parse(raw) as number[];
      return new Set(arr);
    } catch {
      return new Set();
    }
  };

  const load = async () => {
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      const res = await http.get<Order[]>("/orders");
      setOrders(res.data);
      setShippingDrafts((prev) => {
        const next: Record<number, ShippingDraft> = { ...prev };
        for (const o of res.data || []) {
          if (next[o.id]) continue;
          next[o.id] = {
            recipientName: String(o.recipientName || ""),
            phone: String(o.phone || ""),
            address: String(o.address || ""),
            postalCode: String(o.postalCode || ""),
          };
        }
        return next;
      });
    } catch (e: any) {
      setError(e?.message || "Failed to load orders");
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
    setJustPaid(loadPaidLocal());
    (async () => {
      try {
        const r = await http.get<any>("/profile/me");
        const d: ShippingDraft = {
          recipientName: String(r.data?.defaultRecipientName || ""),
          phone: String(r.data?.defaultPhone || ""),
          address: String(r.data?.defaultAddress || ""),
          postalCode: String(r.data?.defaultPostalCode || ""),
        };
        setDefaultDraft(d);
        setDefaultsLoaded(true);
      } catch {
        setDefaultsLoaded(true);
      }
      await load();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateDraft = (orderId: number, patch: Partial<ShippingDraft>) => {
    setShippingDrafts((prev) => {
      const curr = prev[orderId] || { ...defaultDraft };
      return { ...prev, [orderId]: { ...curr, ...patch } };
    });
  };

  const isDraftComplete = (d: ShippingDraft | undefined) => {
    if (!d) return false;
    return Boolean(d.recipientName.trim()) && Boolean(d.phone.trim()) && Boolean(d.address.trim()) && Boolean(d.postalCode.trim());
  };

  const saveShippingToOrder = async (orderId: number) => {
    setError(null);
    setMessage(null);
    const d = shippingDrafts[orderId] || defaultDraft;
    if (!isDraftComplete(d)) {
      setError("Alamat wajib lengkap (Nama penerima, No HP, Alamat, Kode Pos)");
      return;
    }
    setSavingOrderShipping((prev) => {
      const s = new Set(prev);
      s.add(orderId);
      return s;
    });
    try {
      const resp = await http.put<any>(`/orders/${orderId}/shipping`, {
        recipientName: d.recipientName.trim(),
        phone: d.phone.trim(),
        address: d.address.trim(),
        postalCode: d.postalCode.trim(),
      });
      const updated: Order | undefined = resp.data?.order;
      if (updated?.id) {
        setOrders((prev) => prev.map((x) => (x.id === updated.id ? { ...x, ...updated } : x)));
      } else {
        await load();
      }
      setMessage("Alamat pengiriman tersimpan untuk pesanan ini");
    } catch (e: any) {
      const msg = e?.response?.data?.message || e?.message || "Gagal menyimpan alamat";
      setError(msg);
      await load();
    } finally {
      setSavingOrderShipping((prev) => {
        const s = new Set(prev);
        s.delete(orderId);
        return s;
      });
    }
  };

  const saveAsDefault = async (orderId: number) => {
    setError(null);
    setMessage(null);
    const d = shippingDrafts[orderId] || defaultDraft;
    if (!isDraftComplete(d)) {
      setError("Alamat default wajib lengkap (Nama penerima, No HP, Alamat, Kode Pos)");
      return;
    }
    setSavingDefault(true);
    try {
      await http.put("/profile/me", {
        defaultRecipientName: d.recipientName.trim(),
        defaultPhone: d.phone.trim(),
        defaultAddress: d.address.trim(),
        defaultPostalCode: d.postalCode.trim(),
      });
      setDefaultDraft({
        recipientName: d.recipientName.trim(),
        phone: d.phone.trim(),
        address: d.address.trim(),
        postalCode: d.postalCode.trim(),
      });
      setMessage("Alamat default berhasil disimpan");
    } catch (e: any) {
      const msg = e?.response?.data?.message || e?.message || "Gagal menyimpan alamat default";
      setError(msg);
    } finally {
      setSavingDefault(false);
    }
  };

  const pay = async (orderId: number) => {
    setError(null);
    setMessage(null);
    try {
      const resp = await http.post<{ token: string }>("/payment/pay", { orderId });
      const token = resp.data?.token;
      let snap = (window as any)?.snap;
      if (!token) {
        setError("Failed to get payment token");
        return;
      }
      if (!snap) {
        const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY as string | undefined;
        if (!clientKey) {
          setError("Payment SDK not configured. Missing NEXT_PUBLIC_MIDTRANS_CLIENT_KEY");
          return;
        }
        // try to load snap script dynamically
        await new Promise<void>((resolve, reject) => {
          if (document.getElementById("midtrans-snap-script")) {
            const check = () => {
              if ((window as any)?.snap) resolve(); else setTimeout(check, 50);
            };
            check();
            return;
          }
          const s = document.createElement("script");
          s.src = "https://app.sandbox.midtrans.com/snap/snap.js";
          s.id = "midtrans-snap-script";
          s.setAttribute("data-client-key", clientKey);
          s.onload = () => resolve();
          s.onerror = () => reject(new Error("Failed to load payment SDK"));
          document.body.appendChild(s);
        });
        snap = (window as any)?.snap;
        if (!snap) {
          setError("Payment SDK not loaded. Please try again.");
          return;
        }
      }
      snap.pay(token, {
        onSuccess: async () => {
          setMessage("Payment success");
          setJustPaid((prev) => {
            const s = new Set(prev);
            s.add(orderId);
            savePaidLocal(s);
            return s;
          });
          setOrders((prev) => prev.map((x) => (x.id === orderId ? { ...x, status: "paid" } : x)));
          if (typeof window !== "undefined") {
            window.dispatchEvent(new Event("stock-updated"));
          }
          await load();
          router.push("/user/history");
        },
        onPending: async () => {
          setMessage("Payment pending");
          await load();
        },
        onError: async () => {
          setError("Payment failed");
          await load();
        },
        onClose: async () => {
          await load();
        },
      });
    } catch (e: any) {
      const msg = e?.response?.data?.message || e?.message || "Payment failed";
      setError(msg);
      await load();
    }
  };

  if (loading) return <div className="p-4">Loading...</div>;

  return (
    <div className="space-y-4">

      {error ? (
        <div className="text-sm text-red-600 border border-red-200 bg-red-50 p-2 rounded">
          {error}
        </div>
      ) : null}

      {message ? (
        <div className="text-sm text-green-700 border border-green-200 bg-green-50 p-2 rounded">
          {message}
        </div>
      ) : null}

      {payableOrders.length === 0 ? (
        <div className="border rounded-2xl p-4 bg-white shadow-sm text-gray-900">
          Tidak ada pesanan yang perlu dibayar.
          <div className="text-sm text-gray-700 mt-1">
            Cek <a className="underline" href="/user/history">History</a> untuk pesanan sukses/kadaluarsa.
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {payableOrders.map((o) => (
            <div key={o.id} className="border rounded-2xl p-4 space-y-2 bg-white shadow-sm">
              {(() => {
                const created = new Date(o.createdAt);
                const deadline = new Date(created.getTime() + 15 * 60 * 1000);
                const statusLower = String(o.status).toLowerCase();
                const now = new Date();
                const isPaidUI = justPaid.has(o.id) || statusLower === "paid" || statusLower === "success" || statusLower === "settlement" || statusLower === "capture";
                const isExpiredUI = statusLower === "expired" || (statusLower === "pending" && now > deadline);
                const draft = shippingDrafts[o.id] || (defaultsLoaded ? defaultDraft : { recipientName: "", phone: "", address: "", postalCode: "" });
                const draftComplete = isDraftComplete(draft);
                const savedComplete = Boolean(String(o.recipientName || "").trim()) && Boolean(String(o.phone || "").trim()) && Boolean(String(o.address || "").trim()) && Boolean(String(o.postalCode || "").trim());
                const disablePay = !draftComplete || !savedComplete;
                const isSavingThisOrder = savingOrderShipping.has(o.id);
                return (
                  <>
                    <div className="flex items-center justify-between">
                      <div className="font-semibold text-gray-900">Order #{o.id}</div>
                      <div className="text-sm text-gray-900">Status: pending</div>
                    </div>

                    <div className="text-sm text-gray-900">Total: {formatIDR(o.total)}</div>
                    <div className="text-xs text-gray-700">Checkout: {o.createdAt}</div>
                    <div className="text-xs text-gray-700">Kadaluarsa: {formatTimeLocal(deadline)}</div>

                    <div className="space-y-1">
                      {o.items?.map((it) => (
                        <div key={it.id} className="text-sm text-gray-900">
                          <div className="flex items-start justify-between gap-3">
                            <div className="font-medium">{it.product?.name}</div>
                            <div className="text-right">
                              <div>
                                {it.qty} x {formatIDR(it.price)}
                              </div>
                              {Number((it.product as any)?.discountPercent ?? 0) > 0 ? (
                                <div className="flex items-center justify-end gap-2">
                                  <span className="text-xs text-gray-500 line-through">{formatIDR((it.product as any).price)}</span>
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-100 text-red-700 border border-red-200">
                                    -{Number((it.product as any)?.discountPercent ?? 0)}%
                                  </span>
                                </div>
                              ) : null}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="border rounded-xl p-3 bg-gray-50 space-y-2">
                      <div className="text-sm font-semibold text-gray-900">Alamat Pengiriman</div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <div className="text-xs font-semibold text-gray-800">Nama Penerima</div>
                          <input
                            value={draft.recipientName}
                            onChange={(e) => updateDraft(o.id, { recipientName: e.target.value })}
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500"
                            placeholder="Contoh: Budi"
                          />
                        </div>
                        <div className="space-y-1">
                          <div className="text-xs font-semibold text-gray-800">No. HP</div>
                          <input
                            value={draft.phone}
                            onChange={(e) => updateDraft(o.id, { phone: e.target.value })}
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500"
                            placeholder="Contoh: 08xxxxxxxxxx"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <div className="space-y-1 md:col-span-1">
                          <div className="text-xs font-semibold text-gray-800">Kode Pos</div>
                          <input
                            value={draft.postalCode}
                            onChange={(e) => updateDraft(o.id, { postalCode: e.target.value })}
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500"
                            placeholder="Contoh: 12345"
                          />
                        </div>
                        <div className="space-y-1 md:col-span-1">
                          <div className="text-xs font-semibold text-gray-800">Alamat Lengkap</div>
                          <textarea
                            value={draft.address}
                            onChange={(e) => updateDraft(o.id, { address: e.target.value })}
                            rows={2}
                            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500"
                            placeholder="Jalan, nomor rumah, RT/RW, kecamatan, kota, provinsi"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          className="border border-green-600 text-green-700 rounded px-3 py-2 hover:bg-green-50 disabled:opacity-50"
                          disabled={!draftComplete || isSavingThisOrder || isExpiredUI || isPaidUI}
                          onClick={() => saveShippingToOrder(o.id)}
                        >
                          Simpan alamat
                        </button>
                        <button
                          className="border border-gray-300 bg-white text-gray-900 rounded px-3 py-2 hover:bg-gray-50 disabled:opacity-50"
                          disabled={!draftComplete || savingDefault || isExpiredUI || isPaidUI}
                          onClick={() => saveAsDefault(o.id)}
                        >
                          Simpan sebagai default
                        </button>
                        {!savedComplete ? (
                          <div className="text-xs text-red-600">
                            Simpan alamat dulu sebelum bayar.
                          </div>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2">
                      <button
                        className="border border-green-600 text-green-700 rounded px-3 py-2 hover:bg-green-50 disabled:opacity-50"
                        disabled={disablePay || isExpiredUI || isPaidUI}
                        onClick={() => pay(o.id)}
                      >
                        Bayar
                      </button>
                    </div>
                  </>
                );
              })()}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
