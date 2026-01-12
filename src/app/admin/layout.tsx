"use client";

import { ReactNode, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { clearAuthSession, getToken } from "../../lib/http";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [profileOpen, setProfileOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string>("");

  useEffect(() => {
    const token = getToken();
    const role = typeof window === "undefined" ? null : window.localStorage.getItem("role");

    try {
      const rawUser = typeof window === "undefined" ? null : window.localStorage.getItem("user");
      if (rawUser) {
        const parsed = JSON.parse(rawUser) as any;
        if (parsed?.email) setUserEmail(String(parsed.email));
      }
    } catch {}

    if (!token) {
      router.replace("/auth/login");
      return;
    }

    if (role !== "admin") {
      router.replace("/user/product");
    }

    const onClickOutside = (e: MouseEvent) => {
      const t = e.target as HTMLElement | null;
      if (!t) return;
      const root = document.getElementById("admin-profile-menu");
      if (root && !root.contains(t)) setProfileOpen(false);
    };
    window.addEventListener("click", onClickOutside);

    return () => {
      window.removeEventListener("click", onClickOutside);
    };
  }, [router]);

  const logout = () => {
    clearAuthSession();
    router.push("/auth/login");
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <div className="sticky top-0 z-50 bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-green-600 text-white font-bold flex items-center justify-center">
              A
            </div>
            <div>
              <div className="text-xs text-gray-500">Tokopedia Style</div>
              <div className="font-bold text-base text-gray-900">Dashboard Admin</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/admin/products"
              className="px-3 py-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-sm text-gray-800"
            >
              Produk
            </a>
            <a
              href="/admin/revenue"
              className="px-3 py-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-sm text-gray-800"
            >
              Penghasilan
            </a>
            <div id="admin-profile-menu" className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className="px-3 py-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-sm text-gray-800"
              >
                Profile Akun
              </button>
              {profileOpen ? (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-gray-200 bg-white shadow-lg p-2">
                  <div className="px-3 py-2">
                    <div className="text-xs text-gray-500">Login sebagai</div>
                    <div className="text-sm font-semibold text-gray-900 break-all">
                      {userEmail || "-"}
                    </div>
                  </div>
                  <div className="h-px bg-gray-100 my-1" />
                  <button
                    type="button"
                    onClick={logout}
                    className="w-full text-left px-3 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 text-sm"
                  >
                    Logout
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto p-4 md:p-6 space-y-4">{children}</main>
    </div>
  );
}
