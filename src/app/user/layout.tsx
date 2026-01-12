"use client";

import { ReactNode, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { usePathname } from "next/navigation";
import { clearAuthSession, getToken } from "../../lib/http";
import { http } from "../../lib/http";
import { Heart, Search, ShoppingCart, Store, User } from "lucide-react";

export default function UserLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [cartCount, setCartCount] = useState<number>(0);
  const [profileOpen, setProfileOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string>("");
  const [navSearch, setNavSearch] = useState<string>("");
  const [searchOpen, setSearchOpen] = useState(false);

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

    if (role === "admin") {
      router.replace("/admin/products");
    }
    const fetchCartCount = async () => {
      try {
        const res = await http.get<any[]>("/cart");
        const count = Array.isArray(res.data) ? res.data.length : 0;
        setCartCount(count);
      } catch {}
    };
    fetchCartCount();

    const onCartUpdated = () => fetchCartCount();
    window.addEventListener("cart-updated", onCartUpdated);

    const onClickOutside = (e: MouseEvent) => {
      const t = e.target as HTMLElement | null;
      if (!t) return;
      const root = document.getElementById("user-profile-menu");
      if (root && !root.contains(t)) setProfileOpen(false);
      const searchRoot = document.getElementById("user-search-menu");
      if (searchRoot && !searchRoot.contains(t)) setSearchOpen(false);
    };
    window.addEventListener("click", onClickOutside);

    (async () => {
      let key = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY as string | undefined;
      if (!key) {
        try {
          const r = await http.get<{ clientKey: string }>("/payment/public-key");
          key = r.data?.clientKey;
        } catch {}
      }
      if (key && !document.getElementById("midtrans-snap-script")) {
        const s = document.createElement("script");
        s.src = "https://app.sandbox.midtrans.com/snap/snap.js";
        s.id = "midtrans-snap-script";
        s.setAttribute("data-client-key", key);
        document.body.appendChild(s);
      }
    })();
    return () => {
      window.removeEventListener("cart-updated", onCartUpdated);
      window.removeEventListener("click", onClickOutside);
    };
  }, [router]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    setNavSearch(params.get("search") || "");
  }, [pathname]);

  const onSubmitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = navSearch.trim();
    const params = new URLSearchParams();
    if (q) params.set("search", q);
    const qs = params.toString();
    router.push(qs ? `/user/product?${qs}` : "/user/product");
  };

  const applyQuickSort = (sort: string) => {
    const q = navSearch.trim();
    const params = new URLSearchParams();
    if (q) params.set("search", q);
    if (sort) params.set("sort", sort);
    const qs = params.toString();
    router.push(qs ? `/user/product?${qs}` : "/user/product");
    setSearchOpen(false);
  };

  const logout = () => {
    clearAuthSession();
    router.push("/auth/login");
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <div className="sticky top-0 z-50 bg-white border-b">
        <div className="w-full px-4 py-3 flex flex-col gap-3 md:flex-row md:items-center md:gap-4">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-green-600 text-white font-bold flex items-center justify-center">
              T
            </div>
            <div>
              <div className="text-xs text-gray-500">Tokopedia Style</div>
              <div className="font-bold text-base text-gray-900">Dashboard User</div>
            </div>
          </div>

          {/* Search Bar - Hanya di halaman product */}
          {pathname === "/user/product" ? (
            <form onSubmit={onSubmitSearch} className="w-full md:flex-1 md:flex md:justify-center">
              <div id="user-search-menu" className="relative w-full md:max-w-[520px]">
                <Search className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  value={navSearch}
                  onChange={(e) => setNavSearch(e.target.value)}
                  onFocus={() => setSearchOpen(true)}
                  placeholder="Cari di Tokopedia Style..."
                  className="w-full h-11 pl-11 pr-4 rounded-full border border-gray-200 bg-gray-50 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
                {searchOpen ? (
                  <div className="absolute left-0 right-0 mt-2 rounded-2xl border border-gray-200 bg-white shadow-lg p-3">
                    <div className="text-xs text-gray-500 mb-2">Kategori / Urutkan</div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="px-3 py-2 rounded-full border border-gray-200 bg-white hover:bg-gray-50 text-sm text-gray-900"
                        onClick={() => applyQuickSort("")}
                      >
                        Semua
                      </button>
                      <button
                        type="button"
                        className="px-3 py-2 rounded-full border border-gray-200 bg-white hover:bg-gray-50 text-sm text-gray-900"
                        onClick={() => applyQuickSort("price_asc")}
                      >
                        Termurah
                      </button>
                      <button
                        type="button"
                        className="px-3 py-2 rounded-full border border-gray-200 bg-white hover:bg-gray-50 text-sm text-gray-900"
                        onClick={() => applyQuickSort("price_desc")}
                      >
                        Termahal
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </form>
          ) : null}

          {/* Menu Navigation */}
          <div className="flex flex-wrap items-center gap-2 md:ml-auto md:justify-end">
            {/* Link Produk - Hanya di halaman selain product */}
            {pathname !== "/user/product" && (
              <a
                href="/user/product"
                aria-label="Produk"
                title="Produk"
                className="w-10 h-10 rounded-full border border-gray-200 bg-white hover:bg-gray-50 text-gray-800 flex items-center justify-center"
              >
                <Store className="w-5 h-5" />
              </a>
            )}
            
            {/* Wishlist */}
            <a
              href="/user/wishlist"
              aria-label="Wishlist"
              title="Wishlist"
              className="w-10 h-10 rounded-full border border-gray-200 bg-white hover:bg-gray-50 text-gray-800 flex items-center justify-center"
            >
              <Heart className="w-5 h-5" />
            </a>
            
            {/* Keranjang */}
            <a
              href="/user/cart"
              aria-label="Keranjang"
              title="Keranjang"
              className="relative w-10 h-10 rounded-full border border-gray-200 bg-white hover:bg-gray-50 text-gray-800 flex items-center justify-center"
            >
              <ShoppingCart className="w-5 h-5" />
              {cartCount > 0 ? (
                <span className="absolute -top-2 -right-2 min-w-[20px] h-5 px-1 rounded-full bg-red-600 text-white text-xs font-semibold flex items-center justify-center">
                  {cartCount}
                </span>
              ) : null}
            </a>
            
            {/* Profile Menu */}
            <div id="user-profile-menu" className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                aria-label="Profile Akun"
                title="Profile Akun"
                className="w-10 h-10 rounded-full border border-gray-200 bg-white hover:bg-gray-50 text-gray-800 flex items-center justify-center"
              >
                <User className="w-5 h-5" />
              </button>
              {profileOpen ? (
                <div className="absolute right-0 mt-2 w-64 rounded-xl border border-gray-200 bg-white shadow-lg p-2">
                  <div className="px-3 py-2">
                    <div className="text-xs text-gray-500">Login sebagai</div>
                    <div className="text-sm font-semibold text-gray-900 break-all">{userEmail || "-"}</div>
                  </div>
                  <div className="h-px bg-gray-100 my-1" />

                  <a
                    href="/user/orders"
                    className="block px-3 py-2 rounded-lg hover:bg-gray-50 text-sm text-gray-900"
                  >
                    Pembayaran
                  </a>
                  <a
                    href="/user/history"
                    className="block px-3 py-2 rounded-lg hover:bg-gray-50 text-sm text-gray-900"
                  >
                    History
                  </a>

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

      <main className="max-w-full">{children}</main>
    </div>
  );
}
