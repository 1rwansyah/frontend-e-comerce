"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getToken, http } from "../../../lib/http";

type Summary = {
  week: { total: number; from: string; to: string };
  month: { total: number; from: string; to: string };
  year: { total: number; from: string; to: string };
};

const formatIDR = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(
    Math.round(n || 0)
  );

type TxItem = { productId: number; name?: string | null; qty: number; price: number; subtotal: number };
type Tx = { orderId: number; createdAt: string; user: { id: string; email: string }; total: number; items: TxItem[] };

export default function AdminRevenuePage() {
  const router = useRouter();
  const [data, setData] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [range, setRange] = useState<"all" | "week" | "month" | "year">("month");
  const [txs, setTxs] = useState<Tx[]>([]);
  const [scope, setScope] = useState<"all" | "mine">("all");

  const rangeLabel =
    range === "week"
      ? "minggu ini"
      : range === "month"
        ? "bulan ini"
        : range === "year"
          ? "tahun ini"
          : "semua";

  const load = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await http.get<Summary>(`/admin/revenue/summary?scope=${scope}`);
      setData(res.data);
      const t = await http.get<{ transactions: Tx[] }>(`/admin/revenue/transactions?range=${range}&scope=${scope}`);
      setTxs(t.data.transactions || []);
    } catch (e: any) {
      setError(e?.message || "Gagal memuat penghasilan");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = getToken();
    const role = typeof window === "undefined" ? null : window.localStorage.getItem("role");
    if (!token) {
      router.replace("/auth/login");
      return;
    }
    if (role !== "admin") {
      router.replace("/user/product");
      return;
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, scope]);

  if (loading) return <div className="p-4">Loading...</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-gray-900">Penghasilan</h1>
        <div className="flex items-center gap-2">
          <select
            value={scope}
            onChange={(e) => setScope(e.target.value as any)}
            className="px-2 py-2 rounded-lg border bg-white text-sm text-gray-900"
          >
            <option value="all">Semua Transaksi</option>
            <option value="mine">Produk Saya</option>
          </select>
          <select
            value={range}
            onChange={(e) => setRange(e.target.value as any)}
            className="px-2 py-2 rounded-lg border bg-white text-sm text-gray-900"
          >
            <option value="all">Semua</option>
            <option value="week">Minggu ini</option>
            <option value="month">Bulan ini</option>
            <option value="year">Tahun ini</option>
          </select>
          <button
            onClick={load}
            className="px-3 py-2 rounded-lg border bg-white hover:bg-gray-50 text-sm text-gray-900"
          >
            Refresh
          </button>
        </div>
      </div>

      {error ? (
        <div className="text-sm text-red-600 border border-red-200 bg-red-50 p-2 rounded">{error}</div>
      ) : null}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="border rounded-2xl p-4 bg-white shadow-sm">
          <div className="text-xs text-gray-500">Minggu ini</div>
          <div className="text-2xl font-bold text-gray-900">{formatIDR(data?.week.total || 0)}</div>
        </div>
        <div className="border rounded-2xl p-4 bg-white shadow-sm">
          <div className="text-xs text-gray-500">Bulan ini</div>
          <div className="text-2xl font-bold text-gray-900">{formatIDR(data?.month.total || 0)}</div>
        </div>
        <div className="border rounded-2xl p-4 bg-white shadow-sm">
          <div className="text-xs text-gray-500">Tahun ini</div>
          <div className="text-2xl font-bold text-gray-900">{formatIDR(data?.year.total || 0)}</div>
        </div>
      </div>

      <div className="border rounded-2xl p-4 bg-white shadow-sm">
        <div className="font-semibold text-gray-900 mb-2">Transaksi {rangeLabel}</div>
        {txs.length === 0 ? (
          <div className="text-sm text-gray-900">Belum ada transaksi</div>
        ) : (
          <div className="space-y-3">
            {/* Desktop table */}
            <div className="hidden md:block border rounded-2xl bg-white overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Order</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Tanggal</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">User</th>
                    <th className="text-right px-4 py-3 font-semibold text-gray-700">Total</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-700">Item</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {txs.map((t) => {
                    const created = new Date(t.createdAt);
                    const firstItem = t.items?.[0];
                    const moreCount = Math.max(0, (t.items?.length || 0) - 1);
                    return (
                      <tr key={t.orderId} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-semibold text-gray-900">#{t.orderId}</td>
                        <td className="px-4 py-3 text-gray-700">{created.toLocaleString()}</td>
                        <td className="px-4 py-3 text-gray-700 break-all">{t.user?.email || "-"}</td>
                        <td className="px-4 py-3 text-right font-semibold text-gray-900">{formatIDR(t.total)}</td>
                        <td className="px-4 py-3 text-gray-800">
                          {firstItem ? (
                            <div className="space-y-0.5">
                              <div className="font-medium">{firstItem.name}</div>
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
              {txs.map((t) => (
                <div key={t.orderId} className="border rounded-xl p-3 bg-white">
                  <div className="flex items-center justify-between text-sm">
                    <div className="text-gray-900 font-medium">Order #{t.orderId}</div>
                    <div className="text-gray-700">{new Date(t.createdAt).toLocaleString()}</div>
                  </div>
                  <div className="text-xs text-gray-700 break-all">User: {t.user?.email || "-"}</div>
                  <div className="text-sm font-semibold text-gray-900 mt-1">{formatIDR(t.total)}</div>

                  <div className="mt-2 space-y-1">
                    {(t.items || []).slice(0, 2).map((it, idx) => (
                      <div key={idx} className="text-sm text-gray-900 flex items-start justify-between gap-3">
                        <div className="font-medium">{it.name}</div>
                        <div className="text-right text-xs text-gray-700">
                          {it.qty} x {formatIDR(it.price)}
                        </div>
                      </div>
                    ))}
                    {(t.items?.length || 0) > 2 ? (
                      <div className="text-xs text-gray-600">+{(t.items?.length || 0) - 2} item lainnya</div>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
