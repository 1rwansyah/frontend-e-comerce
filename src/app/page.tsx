"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from 'react';
import { 
  ShoppingCart, 
  Search, 
  Menu, 
  X, 
  Star, 
  ChevronRight, 
  Smartphone, 
  Headphones, 
  Laptop, 
  Camera, 
  ShieldCheck, 
  Truck, 
  RotateCcw,
  User,
  Heart,
  CreditCard,
  Mail,
  Facebook,
  Twitter,
  Instagram,
  Youtube
} from 'lucide-react';

export default function ModernElectronicsLandingPage() {
  const router = useRouter();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [cartCount, setCartCount] = useState(0);

  // Handle scroll effect
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Simulasi cart count
  useEffect(() => {
    // Ini bisa diganti dengan API call untuk mendapatkan jumlah cart yang sebenarnya
    setCartCount(0); // Contoh data
  }, []);

  const goDashboard = () => {
    if (typeof window === "undefined") return;
    const token = window.localStorage.getItem("token");
    if (!token) {
      router.push("/auth/login");
      return;
    }
    const role = window.localStorage.getItem("role");
    if (role === "admin") {
      router.push("/admin/products");
      return;
    }
    router.push("/user/product");
  };

  const goToCart = () => {
    if (typeof window === "undefined") return;
    const token = window.localStorage.getItem("token");
    if (!token) {
      router.push("/auth/login");
      return;
    }
    router.push("/user/cart");
  };

  const goToProfile = () => {
    if (typeof window === "undefined") return;
    const token = window.localStorage.getItem("token");
    if (!token) {
      router.push("/auth/login");
      return;
    }
    const role = window.localStorage.getItem("role");
    if (role === "admin") {
      router.push("/admin/products");
      return;
    }
    router.push("/user/product");
  };

  const goToWishlist = () => {
    if (typeof window === "undefined") return;
    const token = window.localStorage.getItem("token");
    if (!token) {
      router.push("/auth/login");
      return;
    }
    router.push("/user/wishlist");
  };

  const products = [
    {
      id: 1,
      name: 'Smartphone Pro X',
      price: 'Rp 8.999.000',
      originalPrice: 'Rp 10.999.000',
      rating: 4.8,
      reviewCount: 124,
      category: 'Mobile',
      imageBg: 'bg-gradient-to-br from-green-50 to-emerald-100',
      icon: Smartphone,
      iconColor: 'text-green-700',
      tag: 'Terlaris',
      discount: '18%'
    },
    {
      id: 2,
      name: 'Wireless Headphones',
      price: 'Rp 2.499.000',
      originalPrice: 'Rp 3.199.000',
      rating: 4.7,
      reviewCount: 89,
      category: 'Audio',
      imageBg: 'bg-gradient-to-br from-green-50 to-emerald-100',
      icon: Headphones,
      iconColor: 'text-green-700',
      tag: 'Hemat',
      discount: '22%'
    },
    {
      id: 3,
      name: 'UltraBook Pro',
      price: 'Rp 15.999.000',
      originalPrice: 'Rp 18.499.000',
      rating: 4.9,
      reviewCount: 56,
      category: 'Laptop',
      imageBg: 'bg-gradient-to-br from-emerald-50 to-teal-100',
      icon: Laptop,
      iconColor: 'text-emerald-600',
      tag: 'Premium',
      discount: '14%'
    },
    {
      id: 4,
      name: 'Mirrorless Camera',
      price: 'Rp 12.999.000',
      originalPrice: 'Rp 14.999.000',
      rating: 4.8,
      reviewCount: 42,
      category: 'Camera',
      imageBg: 'bg-gradient-to-br from-orange-50 to-amber-100',
      icon: Camera,
      iconColor: 'text-orange-600',
      tag: 'Baru',
      discount: '13%'
    },
  ];

  const categories = [
    { name: 'Smartphone', icon: Smartphone, count: 24 },
    { name: 'Laptop', icon: Laptop, count: 18 },
    { name: 'Audio', icon: Headphones, count: 32 },
    { name: 'Camera', icon: Camera, count: 15 },
  ];

  const features = [
    {
      icon: ShieldCheck,
      title: 'Garansi Resmi 1 Tahun',
      description: '100% produk original dengan garansi resmi dari brand'
    },
    {
      icon: Truck,
      title: 'Gratis Ongkir',
      description: 'Gratis pengiriman ke seluruh Indonesia'
    },
    {
      icon: RotateCcw,
      title: '14 Hari Retur',
      description: 'Garansi uang kembali dalam 14 hari'
    },
    {
      icon: CreditCard,
      title: 'Cicilan 0%',
      description: 'Cicilan tanpa bunga hingga 24 bulan'
    }
  ];

  return (
    <div className="min-h-screen bg-white text-gray-900">
      {/* Navbar */}
      <nav className={`sticky top-0 z-50 bg-white transition-all duration-300 ${
        isScrolled ? 'shadow-lg border-b border-gray-100' : ''
      }`}>
        <div className="container mx-auto px-4 md:px-6">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center space-x-3">
              <button
                onClick={() => router.push("/")}
                className="flex items-center space-x-2 group"
              >
                <div className="w-10 h-10 rounded-xl bg-green-600 text-white font-bold flex items-center justify-center group-hover:scale-105 transition-transform">
                  T
                </div>
                <div className="text-left">
                  <div className="text-xs text-gray-500 font-medium">Tokopedia Style</div>
                  <div className="font-bold text-gray-900">E-Commerce</div>
                </div>
              </button>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center space-x-1">
              <a href="#products" className="px-4 py-2 text-gray-700 hover:text-green-700 font-medium transition-colors">
                Produk
              </a>
              <a href="#categories" className="px-4 py-2 text-gray-700 hover:text-green-700 font-medium transition-colors">
                Kategori
              </a>
              <a href="#features" className="px-4 py-2 text-gray-700 hover:text-green-700 font-medium transition-colors">
                Keunggulan
              </a>
              <a href="#promo" className="px-4 py-2 text-gray-700 hover:text-green-700 font-medium transition-colors">
                Promo
              </a>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center space-x-2">
              {/* Search Bar */}
              <div className="hidden md:flex items-center bg-gray-50 rounded-full px-4 py-2">
                <Search size={18} className="text-gray-400" />
                <input
                  type="text"
                  placeholder="Cari produk..."
                  className="bg-transparent outline-none px-3 w-48 text-sm"
                />
              </div>

              {/* Wishlist */}
              <button
                onClick={goToWishlist}
                aria-label="Wishlist"
                title="Wishlist"
                className="p-2 rounded-full hover:bg-gray-100 transition-colors relative"
              >
                <Heart size={20} className="text-gray-700" />
              </button>

              {/* Cart */}
              <button
                onClick={goToCart}
                aria-label="Keranjang"
                title="Keranjang"
                className="p-2 rounded-full hover:bg-gray-100 transition-colors relative"
              >
                <ShoppingCart size={20} className="text-gray-700" />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </button>

              {/* Profile */}
              <button
                onClick={goToProfile}
                aria-label="Akun"
                title="Akun"
                className="hidden md:flex p-2 rounded-full hover:bg-gray-100 transition-colors"
              >
                <User size={20} className="text-gray-700" />
              </button>

              {/* Mobile Menu Button */}
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="md:hidden p-2 rounded-lg hover:bg-gray-100"
              >
                {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>

          {/* Mobile Menu */}
          {isMenuOpen && (
            <div className="md:hidden py-4 border-t border-gray-100">
              <div className="flex flex-col space-y-2">
                <a href="#products" className="py-2 px-4 hover:bg-gray-50 rounded-lg">
                  Produk
                </a>
                <a href="#categories" className="py-2 px-4 hover:bg-gray-50 rounded-lg">
                  Kategori
                </a>
                <a href="#features" className="py-2 px-4 hover:bg-gray-50 rounded-lg">
                  Keunggulan
                </a>
                <a href="#promo" className="py-2 px-4 hover:bg-gray-50 rounded-lg">
                  Promo
                </a>
                <div className="pt-4 border-t">
                  <button
                    onClick={goToProfile}
                    className="w-full py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700"
                  >
                    Masuk ke Akun
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-gray-50 via-white to-green-50">
        <div className="container mx-auto px-4 md:px-6 pt-16 pb-24">
          <div className="flex flex-col lg:flex-row items-center">
            {/* Hero Content */}
            <div className="lg:w-1/2 text-center lg:text-left mb-12 lg:mb-0">
              <span className="inline-block px-4 py-2 bg-green-600 text-white text-sm font-semibold rounded-full mb-6">
                ✨ Teknologi Terbaru 2025
              </span>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 leading-tight mb-6">
                Upgrade{' '}
                <span className="bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
                  Teknologi
                </span>{' '}
                Anda
              </h1>
              <p className="text-lg text-gray-600 mb-8 max-w-lg mx-auto lg:mx-0">
                Temukan gadget terbaru dengan harga terbaik. Garansi resmi, cicilan 0%, dan pengiriman cepat ke seluruh Indonesia.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <button
                  onClick={goDashboard}
                  className="px-8 py-4 bg-green-600 text-white rounded-full font-semibold hover:bg-green-700 hover:shadow-xl transition-all duration-300 flex items-center justify-center space-x-2"
                >
                  <span>Belanja Sekarang</span>
                  <ChevronRight size={20} />
                </button>
                <button className="px-8 py-4 border-2 border-gray-300 text-gray-700 rounded-full font-semibold hover:border-green-600 hover:text-green-700 transition-colors">
                  Lihat Promo
                </button>
              </div>

              {/* Stats */}
              <div className="mt-12 flex flex-wrap justify-center lg:justify-start gap-8">
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-900">50K+</div>
                  <div className="text-sm text-gray-600">Produk Terjual</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-900">4.9</div>
                  <div className="text-sm text-gray-600">Rating Pengguna</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-900">24/7</div>
                  <div className="text-sm text-gray-600">Dukungan</div>
                </div>
              </div>
            </div>

            {/* Hero Image */}
            <div className="lg:w-1/2 relative">
              <div className="relative max-w-lg mx-auto">
                {/* Background Effects */}
                <div className="absolute inset-0 bg-gradient-to-r from-green-400/20 to-emerald-400/20 rounded-full blur-3xl"></div>
                
                {/* Product Cards */}
                <div className="relative grid grid-cols-2 gap-4 p-8">
                  {products.slice(0, 4).map((product, index) => (
                    <div
                      key={product.id}
                      className={`bg-white rounded-2xl p-4 shadow-xl border border-gray-100 transform transition-transform duration-300 hover:-translate-y-2 ${
                        index === 0 ? 'rotate-3' : index === 1 ? '-rotate-3' : index === 2 ? '-rotate-2' : 'rotate-2'
                      }`}
                    >
                      <div className={`${product.imageBg} rounded-xl p-6 flex items-center justify-center mb-4`}>
                        <product.icon size={48} className={product.iconColor} />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">{product.name}</h3>
                        <div className="flex items-center justify-between mt-2">
                          <span className="font-bold text-lg text-gray-900">{product.price}</span>
                          <div className="flex items-center space-x-1">
                            <Star size={14} className="text-yellow-400 fill-yellow-400" />
                            <span className="text-sm font-medium">{product.rating}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-16 bg-gray-50">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Kenapa Belanja di TechStore?
            </h2>
            <p className="text-gray-600 max-w-2xl mx-auto">
              Kami memberikan pengalaman berbelanja elektronik terbaik dengan berbagai keunggulan
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <div
                key={index}
                className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-lg transition-shadow"
              >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center mb-4">
                  <feature.icon className="text-green-700" size={24} />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-sm text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section id="categories" className="py-16">
        <div className="container mx-auto px-4 md:px-6">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-2">Kategori Populer</h2>
              <p className="text-gray-600">Temukan produk berdasarkan kategori favorit</p>
            </div>
            <button className="hidden md:flex items-center text-green-700 font-semibold hover:text-green-800">
              Lihat Semua <ChevronRight size={16} className="ml-1" />
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {categories.map((category) => (
              <div
                key={category.name}
                className="group bg-white rounded-2xl p-6 border border-gray-200 hover:border-green-600 hover:shadow-lg transition-all cursor-pointer"
              >
                <div className="flex flex-col items-center text-center">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <category.icon className="text-green-700" size={28} />
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-1">{category.name}</h3>
                  <p className="text-sm text-gray-500">{category.count} produk</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section id="products" className="py-16 bg-gray-50">
        <div className="container mx-auto px-4 md:px-6">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-2">Produk Terpopuler</h2>
              <p className="text-gray-600">Pilihan terbaik dari berbagai brand ternama</p>
            </div>
            <button className="hidden md:flex items-center text-green-700 font-semibold hover:text-green-800">
              Lihat Semua <ChevronRight size={16} className="ml-1" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.map((product) => (
              <div
                key={product.id}
                className="group bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 hover:shadow-xl transition-all duration-300"
              >
                {/* Product Image/Icon */}
                <div className="relative h-48 overflow-hidden">
                  <div className={`${product.imageBg} w-full h-full flex items-center justify-center`}>
                    <product.icon size={80} className={product.iconColor} />
                  </div>
                  
                  {/* Discount Tag */}
                  {product.discount && (
                    <div className="absolute top-4 left-4 bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                      {product.discount} OFF
                    </div>
                  )}
                  
                  {/* Favorite Button */}
                  <button className="absolute top-4 right-4 w-8 h-8 bg-white/80 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-white transition-colors">
                    <Heart size={16} className="text-gray-600" />
                  </button>
                </div>

                {/* Product Info */}
                <div className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-gray-500">{product.category}</span>
                    {product.tag && (
                      <span className="text-xs font-semibold bg-green-100 text-green-800 px-2 py-1 rounded">
                        {product.tag}
                      </span>
                    )}
                  </div>
                  
                  <h3 className="font-semibold text-gray-900 mb-2 group-hover:text-green-700 transition-colors">
                    {product.name}
                  </h3>
                  
                  {/* Rating */}
                  <div className="flex items-center space-x-2 mb-4">
                    <div className="flex">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          size={14}
                          className={`${
                            i < Math.floor(product.rating)
                              ? 'text-yellow-400 fill-yellow-400'
                              : 'text-gray-300'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-sm text-gray-600">{product.rating} ({product.reviewCount})</span>
                  </div>

                  {/* Price */}
                  <div className="mb-6">
                    <div className="text-2xl font-bold text-gray-900">{product.price}</div>
                    {product.originalPrice && (
                      <div className="text-sm text-gray-500 line-through">{product.originalPrice}</div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex space-x-2">
                    <button
                      onClick={goToCart}
                      className="flex-1 bg-green-600 text-white py-3 rounded-lg font-medium hover:bg-green-700 hover:shadow-lg transition-shadow flex items-center justify-center space-x-2"
                    >
                      <ShoppingCart size={18} />
                      <span>Beli</span>
                    </button>
                    <button className="w-12 h-12 border border-gray-300 rounded-lg flex items-center justify-center hover:border-green-600 hover:text-green-700 transition-colors">
                      <Heart size={20} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Newsletter Section */}
      <section id="promo" className="py-20 bg-gradient-to-br from-green-700 via-green-600 to-emerald-600">
        <div className="container mx-auto px-4 md:px-6">
          <div className="max-w-2xl mx-auto text-center text-white">
            <Mail size={48} className="mx-auto mb-6" />
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Dapatkan Voucher Rp 100.000!
            </h2>
            <p className="text-green-100 mb-8">
              Berlangganan newsletter kami dan dapatkan promo eksklusif setiap minggu
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 max-w-md mx-auto">
              <input
                type="email"
                placeholder="Masukkan email Anda"
                className="flex-1 px-6 py-4 rounded-full text-gray-900 outline-none"
              />
              <button className="px-8 py-4 bg-white text-green-700 font-semibold rounded-full hover:bg-gray-100 transition-colors">
                Berlangganan
              </button>
            </div>
            
            <p className="text-sm text-green-200 mt-4">
              Dengan berlangganan, Anda menyetujui Syarat & Ketentuan kami
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white">
        <div className="container mx-auto px-4 md:px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {/* Company Info */}
            <div>
              <div className="flex items-center space-x-2 mb-6">
                <div className="w-10 h-10 rounded-lg bg-green-600 text-white font-bold flex items-center justify-center">
                  T
                </div>
                <div>
                  <div className="font-bold text-lg">E-Commerce</div>
                  <div className="text-sm text-gray-400">Tokopedia Style</div>
                </div>
              </div>
              <p className="text-gray-400 text-sm mb-6">
                Menyediakan teknologi terbaru dengan kualitas terbaik untuk mendukung produktivitas Anda.
              </p>
              <div className="flex space-x-4">
                <a href="#" className="text-gray-400 hover:text-white">
                  <Facebook size={20} />
                </a>
                <a href="#" className="text-gray-400 hover:text-white">
                  <Twitter size={20} />
                </a>
                <a href="#" className="text-gray-400 hover:text-white">
                  <Instagram size={20} />
                </a>
                <a href="#" className="text-gray-400 hover:text-white">
                  <Youtube size={20} />
                </a>
              </div>
            </div>

            {/* Quick Links */}
            <div>
              <h3 className="font-semibold text-lg mb-4">Perusahaan</h3>
              <ul className="space-y-2">
                <li><a href="#" className="text-gray-400 hover:text-white">Tentang Kami</a></li>
                <li><a href="#" className="text-gray-400 hover:text-white">Karir</a></li>
                <li><a href="#" className="text-gray-400 hover:text-white">Blog</a></li>
                <li><a href="#" className="text-gray-400 hover:text-white">Press Kit</a></li>
              </ul>
            </div>

            {/* Support */}
            <div>
              <h3 className="font-semibold text-lg mb-4">Bantuan</h3>
              <ul className="space-y-2">
                <li><a href="#" className="text-gray-400 hover:text-white">Pusat Bantuan</a></li>
                <li><a href="#" className="text-gray-400 hover:text-white">Syarat & Ketentuan</a></li>
                <li><a href="#" className="text-gray-400 hover:text-white">Kebijakan Privasi</a></li>
                <li><a href="#" className="text-gray-400 hover:text-white">Status Layanan</a></li>
              </ul>
            </div>

            {/* Contact */}
            <div>
              <h3 className="font-semibold text-lg mb-4">Kontak</h3>
              <ul className="space-y-2">
                <li className="text-gray-400">support@techstore.com</li>
                <li className="text-gray-400">+62 21 1234 5678</li>
                <li className="text-gray-400">Jakarta, Indonesia</li>
              </ul>
            </div>
          </div>

          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400 text-sm">
            <p>© {new Date().getFullYear()} E-Commerce. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}