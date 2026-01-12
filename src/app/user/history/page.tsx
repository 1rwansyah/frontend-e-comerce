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
  status: "pending" | "paid" | "expired" | "cancelled" | string;
  createdAt: string;
  items: OrderItem[];
};

const formatIDR = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(
    Math.round(n || 0)
  );

export default function HistoryBelanjaPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await http.get<Order[]>("/orders");
      setOrders(res.data);
    } catch (e: any) {
      setError(e?.message || "Failed to load history");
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

  const historyOrders = useMemo(() => {
    const now = new Date();
    return (orders || []).filter((o) => {
      const created = new Date(o.createdAt);
      const deadline = new Date(created.getTime() + 15 * 60 * 1000);
      const statusLower = String(o.status).toLowerCase();
      const isPaid = statusLower === "paid" || statusLower === "success" || statusLower === "settlement" || statusLower === "capture";
      const isExpired = statusLower === "expired" || (statusLower === "pending" && now > deadline);
      const isCancelled = statusLower === "cancelled";
      return isPaid || isExpired || isCancelled;
    });
  }, [orders]);

  if (loading) return <div className="p-4">Loading...</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-gray-900">History Belanja</h1>
      </div>

      {error ? (
        <div className="text-sm text-red-600 border border-red-200 bg-red-50 p-2 rounded">{error}</div>
      ) : null}

      {historyOrders.length === 0 ? (
        <div className="border rounded-2xl p-4 bg-white shadow-sm text-gray-900">Belum ada history belanja</div>
      ) : (
        <div className="space-y-3">
          {/* Desktop table */}
          <div className="hidden md:block border rounded-2xl bg-white shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold text-gray-700">Order</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-700">Tanggal</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-700">Status</th>
                  <th className="text-right px-4 py-3 font-semibold text-gray-700">Total</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-700">Item</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {historyOrders.map((o) => {
                  const created = new Date(o.createdAt);
                  const deadline = new Date(created.getTime() + 15 * 60 * 1000);
                  const statusLower = String(o.status).toLowerCase();
                  const now = new Date();
                  const isPaid = statusLower === "paid" || statusLower === "success" || statusLower === "settlement" || statusLower === "capture";
                  const isExpired = statusLower === "expired" || (statusLower === "pending" && now > deadline);
                  const isCancelled = statusLower === "cancelled";

                  const badge = isPaid
                    ? { text: "Sukses", cls: "bg-green-100 text-green-800" }
                    : isExpired
                      ? { text: "Kadaluarsa", cls: "bg-orange-100 text-orange-800" }
                      : isCancelled
                        ? { text: "Dibatalkan", cls: "bg-gray-100 text-gray-800" }
                        : { text: o.status, cls: "bg-gray-100 text-gray-800" };

                  const firstItem = o.items?.[0];
                  const moreCount = Math.max(0, (o.items?.length || 0) - 1);

                  return (
                    <tr key={o.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-semibold text-gray-900">#{o.id}</td>
                      <td className="px-4 py-3 text-gray-700">{created.toLocaleString()}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${badge.cls}`}>
                          {badge.text}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-gray-900">{formatIDR(o.total)}</td>
                      <td className="px-4 py-3 text-gray-800">
                        {firstItem ? (
                          <div className="space-y-0.5">
                            <div className="font-medium">{firstItem.product?.name}</div>
                            <div className="text-xs text-gray-600">
                              {firstItem.qty} x {formatIDR(firstItem.price)}
                              {moreCount > 0 ? ` · +${moreCount} item` : ""}
                            </div>
                          </div>
                        ) : (
                          "-"
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden space-y-3">
            {historyOrders.map((o) => {
              const created = new Date(o.createdAt);
              const deadline = new Date(created.getTime() + 15 * 60 * 1000);
              const statusLower = String(o.status).toLowerCase();
              const now = new Date();
              const isPaid = statusLower === "paid" || statusLower === "success" || statusLower === "settlement" || statusLower === "capture";
              const isExpired = statusLower === "expired" || (statusLower === "pending" && now > deadline);
              const isCancelled = statusLower === "cancelled";

              const badge = isPaid
                ? { text: "Sukses", cls: "bg-green-100 text-green-800" }
                : isExpired
                  ? { text: "Kadaluarsa", cls: "bg-orange-100 text-orange-800" }
                  : isCancelled
                    ? { text: "Dibatalkan", cls: "bg-gray-100 text-gray-800" }
                    : { text: o.status, cls: "bg-gray-100 text-gray-800" };

              return (
                <div key={o.id} className="border rounded-2xl p-4 space-y-2 bg-white shadow-sm">
                  <div className="flex items-center justify-between">
                    <div className="font-semibold text-gray-900">Order #{o.id}</div>
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${badge.cls}`}>
                      {badge.text}
                    </span>
                  </div>

                  <div className="text-xs text-gray-700">{created.toLocaleString()}</div>
                  <div className="text-sm text-gray-900 font-semibold">{formatIDR(o.total)}</div>

                  <div className="space-y-1">
                    {(o.items || []).slice(0, 2).map((it) => (
                      <div key={it.id} className="text-sm text-gray-900 flex items-start justify-between gap-3">
                        <div className="font-medium">{it.product?.name}</div>
                        <div className="text-right text-xs text-gray-700">
                          {it.qty} x {formatIDR(it.price)}
                        </div>
                      </div>
                    ))}
                    {(o.items?.length || 0) > 2 ? (
                      <div className="text-xs text-gray-600">+{(o.items?.length || 0) - 2} item lainnya</div>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
