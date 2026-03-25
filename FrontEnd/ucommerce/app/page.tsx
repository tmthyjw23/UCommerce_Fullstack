"use client";

import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";

import { ProductCard } from "@/components/catalog/product-card";
import { ProductSkeleton } from "@/components/catalog/product-skeleton";
import { Modal } from "@/components/ui/modal";
import { ToastStack } from "@/components/ui/toast-stack";
import { useAuth } from "@/hooks/use-auth";
import { addProduct, ApiError, getCatalog, loginUser, registerUser } from "@/lib/api";
import { cn } from "@/lib/format";
import type { CatalogProduct, ToastItem } from "@/types";

type AuthMode = "login" | "register";

const HERO_STATS = [
  { label: "Realtime catalog sync", value: "REST-LINKED" },
  { label: "Campus seller mode", value: "JWT READY" },
  { label: "Interface feel", value: "HUD / SPA" },
];

const initialLoginForm = {
  username: "",
  password: "",
};

const initialRegisterForm = {
  username: "",
  password: "",
  name: "",
  email: "",
};

const initialProductForm = {
  ownerId: "",
  title: "",
  price: "",
};

export default function HomePage() {
  const auth = useAuth();
  const { scrollYProgress } = useScroll();
  const heroY = useTransform(scrollYProgress, [0, 1], [0, 140]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.35], [1, 0.35]);
  const gridY = useTransform(scrollYProgress, [0, 1], [0, -60]);

  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [isCatalogLoading, setIsCatalogLoading] = useState(true);
  const [isCatalogRefreshing, setIsCatalogRefreshing] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [isAuthSubmitting, setIsAuthSubmitting] = useState(false);
  const [isAddSubmitting, setIsAddSubmitting] = useState(false);
  const [loginForm, setLoginForm] = useState(initialLoginForm);
  const [registerForm, setRegisterForm] = useState(initialRegisterForm);
  const [productForm, setProductForm] = useState(initialProductForm);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const productGridClassName = useMemo(
    () =>
      cn(
        "grid gap-5 md:grid-cols-2 xl:grid-cols-3",
        products.length > 0 ? "min-h-[320px]" : "min-h-[240px]",
      ),
    [products.length],
  );

  useEffect(() => {
    if (auth.user?.ownerId) {
      setProductForm((current) => ({
        ...current,
        ownerId: String(auth.user?.ownerId ?? ""),
      }));
    }
  }, [auth.user?.ownerId]);

  useEffect(() => {
    const timeoutIds = toasts.map((toast) =>
      window.setTimeout(() => {
        setToasts((current) => current.filter((item) => item.id !== toast.id));
      }, 3600),
    );

    return () => {
      timeoutIds.forEach((id) => window.clearTimeout(id));
    };
  }, [toasts]);

  const pushToast = useCallback(
    ({
      title,
      description,
      variant = "info",
    }: Omit<ToastItem, "id">) => {
      setToasts((current) => [
        ...current,
        {
          id: Date.now() + Math.floor(Math.random() * 1000),
          title,
          description,
          variant,
        },
      ]);
    },
    [],
  );

  const resolveErrorMessage = useCallback((error: unknown, fallback: string) => {
    if (error instanceof ApiError) {
      if (error.status === 401) {
        return "Token tidak valid atau sesi sudah habis. Silakan login lagi.";
      }

      return error.message;
    }

    if (error instanceof TypeError) {
      return "Server `http://localhost:8080` tidak merespons. Pastikan backend Go sedang berjalan.";
    }

    return fallback;
  }, []);

  const loadCatalog = useCallback(async ({
    signal,
    initial = false,
  }: {
    signal?: AbortSignal;
    initial?: boolean;
  } = {}) => {
    if (initial) {
      setIsCatalogLoading(true);
    } else {
      setIsCatalogRefreshing(true);
    }

    try {
      const catalog = await getCatalog(signal);
      setProducts(catalog);
    } catch (error) {
      if ((error as Error).name === "AbortError") {
        return;
      }

      pushToast({
        title: "Catalog Error",
        description: resolveErrorMessage(error, "Katalog belum bisa diambil dari server."),
        variant: "error",
      });
    } finally {
      setIsCatalogLoading(false);
      setIsCatalogRefreshing(false);
    }
  }, [pushToast, resolveErrorMessage]);

  useEffect(() => {
    const controller = new AbortController();
    void loadCatalog({ signal: controller.signal, initial: true });

    return () => controller.abort();
  }, [loadCatalog]);

  async function handleLoginSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsAuthSubmitting(true);

    try {
      const response = await loginUser(loginForm);
      auth.login(response.token, {
        username: response.user,
        name: response.user,
        role: response.role,
        ownerId: auth.user?.ownerId ?? null,
      });
      setIsAuthOpen(false);
      setLoginForm(initialLoginForm);
      pushToast({
        title: "Login Success",
        description: `Halo ${response.user}, mode penjual siap dipakai.`,
        variant: "success",
      });
    } catch (error) {
      pushToast({
        title: "Login Failed",
        description: resolveErrorMessage(error, "Login belum berhasil."),
        variant: "error",
      });
    } finally {
      setIsAuthSubmitting(false);
    }
  }

  async function handleRegisterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsAuthSubmitting(true);

    try {
      const response = await registerUser(registerForm);
      setAuthMode("login");
      setRegisterForm(initialRegisterForm);
      pushToast({
        title: "Register Success",
        description: response.message,
        variant: "success",
      });
    } catch (error) {
      pushToast({
        title: "Register Failed",
        description: resolveErrorMessage(error, "Registrasi belum berhasil."),
        variant: "error",
      });
    } finally {
      setIsAuthSubmitting(false);
    }
  }

  async function handleAddProductSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!auth.token || !auth.user) {
      pushToast({
        title: "Auth Required",
        description: "Silakan login terlebih dahulu untuk menjual barang.",
        variant: "error",
      });
      setIsAddProductOpen(false);
      setIsAuthOpen(true);
      return;
    }

    const ownerId = Number(productForm.ownerId);
    const price = Number(productForm.price);

    if (!ownerId || price <= 0 || !productForm.title.trim()) {
      pushToast({
        title: "Input Incomplete",
        description: "Owner ID, judul, dan harga wajib diisi dengan benar.",
        variant: "error",
      });
      return;
    }

    setIsAddSubmitting(true);

    try {
      const response = await addProduct(
        {
          owner_id: ownerId,
          title: productForm.title.trim(),
          price,
        },
        auth.token,
      );
      auth.updateOwnerId(ownerId);
      setProductForm({
        ownerId: String(ownerId),
        title: "",
        price: "",
      });
      setIsAddProductOpen(false);
      pushToast({
        title: "Product Added",
        description: response.message,
        variant: "success",
      });
      await loadCatalog();
    } catch (error) {
      pushToast({
        title: "Add Product Failed",
        description: resolveErrorMessage(error, "Produk gagal ditambahkan."),
        variant: "error",
      });
    } finally {
      setIsAddSubmitting(false);
    }
  }

  function handleLogout() {
    auth.logout();
    setProductForm(initialProductForm);
    pushToast({
      title: "Session Closed",
      description: "Token lokal sudah dibersihkan dari perangkat ini.",
      variant: "info",
    });
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.12),transparent_28%),linear-gradient(180deg,#020617_0%,#02030a_38%,#02030a_100%)] text-white">
      <ToastStack items={toasts} />

      <motion.div
        className="fixed inset-x-0 top-0 z-40 h-px origin-left bg-gradient-to-r from-cyan-300 via-cyan-500 to-transparent"
        style={{ scaleX: scrollYProgress }}
      />

      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(14,165,233,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(14,165,233,0.06)_1px,transparent_1px)] bg-[size:88px_88px] [mask-image:radial-gradient(circle_at_center,black,transparent_80%)]" />
      <div className="pointer-events-none absolute left-1/2 top-[-10rem] h-[28rem] w-[28rem] -translate-x-1/2 rounded-full bg-cyan-400/8 blur-[120px]" />

      <header className="sticky top-0 z-30 border-b border-white/8 bg-slate-950/70 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <div className="flex items-center gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-400/8 shadow-[0_0_24px_rgba(34,211,238,0.16)]">
              <span className="font-mono text-sm tracking-[0.35em] text-cyan-200">UC</span>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.35em] text-cyan-300/60">
                U-Commerce
              </p>
              <h1 className="text-sm font-medium text-slate-100">
                Campus Commerce Interface
              </h1>
            </div>
          </div>

          <nav className="flex flex-wrap items-center justify-end gap-3">
            {auth.isAuthenticated && auth.user ? (
              <>
                <div className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200">
                  Halo, {auth.user.name}
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddProductOpen(true)}
                  className="rounded-full border border-cyan-300/20 bg-cyan-300/8 px-4 py-2 text-sm text-cyan-100 transition hover:border-cyan-300/40 hover:bg-cyan-300/14"
                >
                  Jual Barang
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200 transition hover:border-rose-300/30 hover:text-rose-200"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("login");
                    setIsAuthOpen(true);
                  }}
                  className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-100 transition hover:border-cyan-300/30 hover:text-cyan-200"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("register");
                    setIsAuthOpen(true);
                  }}
                  className="rounded-full border border-cyan-300/20 bg-cyan-300/8 px-4 py-2 text-sm text-cyan-100 transition hover:border-cyan-300/40 hover:bg-cyan-300/14"
                >
                  Register
                </button>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="relative z-10">
        <motion.section
          style={{ y: heroY, opacity: heroOpacity }}
          className="mx-auto flex min-h-[82vh] w-full max-w-7xl flex-col justify-center px-5 pb-18 pt-16 sm:px-8"
        >
          <div className="grid gap-10 lg:grid-cols-[1.3fr_0.7fr] lg:items-end">
            <div>
              <motion.p
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55 }}
                className="mb-5 inline-flex rounded-full border border-cyan-300/15 bg-cyan-300/8 px-4 py-2 text-[11px] uppercase tracking-[0.35em] text-cyan-200/75"
              >
                Futuristic Campus Marketplace
              </motion.p>
              <motion.h2
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.08 }}
                className="max-w-4xl text-5xl font-semibold tracking-[-0.05em] text-white sm:text-6xl lg:text-7xl"
              >
                Jual beli kebutuhan kampus dalam satu alur yang terasa hidup.
              </motion.h2>
              <motion.p
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.16 }}
                className="mt-6 max-w-2xl text-lg leading-8 text-slate-300"
              >
                U-Commerce menghubungkan katalog kampus dengan tampilan gelap pekat,
                navigasi bergaya HUD, dan transisi halus yang tetap responsif saat
                terkoneksi langsung ke REST API Go.
              </motion.p>
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.24 }}
                className="mt-10 flex flex-wrap items-center gap-4"
              >
                <button
                  type="button"
                  onClick={() => {
                    if (auth.isAuthenticated) {
                      setIsAddProductOpen(true);
                      return;
                    }

                    setAuthMode("login");
                    setIsAuthOpen(true);
                  }}
                  className="rounded-full border border-cyan-300/25 bg-cyan-300/12 px-6 py-3 text-sm uppercase tracking-[0.24em] text-cyan-100 shadow-[0_0_30px_rgba(34,211,238,0.15)] transition hover:-translate-y-0.5 hover:border-cyan-300/45 hover:bg-cyan-300/18"
                >
                  {auth.isAuthenticated ? "Buka Seller Console" : "Masuk Sekarang"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    document
                      .getElementById("catalog")
                      ?.scrollIntoView({ behavior: "smooth", block: "start" })
                  }
                  className="rounded-full border border-white/10 bg-white/5 px-6 py-3 text-sm uppercase tracking-[0.24em] text-slate-100 transition hover:border-white/20 hover:bg-white/8"
                >
                  Jelajahi Katalog
                </button>
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.7, delay: 0.2 }}
              className="grid gap-4"
            >
              {HERO_STATS.map((item, index) => (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, delay: 0.25 + index * 0.08 }}
                  className="rounded-[24px] border border-white/10 bg-white/5 p-5 backdrop-blur-xl"
                >
                  <p className="text-[11px] uppercase tracking-[0.3em] text-slate-500">
                    {item.label}
                  </p>
                  <p className="mt-3 text-2xl font-semibold tracking-[0.06em] text-cyan-200">
                    {item.value}
                  </p>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </motion.section>

        <motion.section
          id="catalog"
          style={{ y: gridY }}
          className="mx-auto w-full max-w-7xl px-5 pb-24 sm:px-8"
        >
          <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-[0.35em] text-cyan-300/60">
                Live Catalog
              </p>
              <h3 className="mt-3 text-3xl font-semibold tracking-tight text-white">
                Grid produk kampus yang tersinkron langsung dari backend.
              </h3>
              <p className="mt-3 max-w-2xl text-slate-400">
                Setiap kartu memakai gaya bento glassmorphism dengan animasi
                staggered fade-in agar katalog terasa aktif sejak awal halaman dimuat.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void loadCatalog()}
              className="rounded-full border border-white/10 bg-white/5 px-5 py-3 text-sm text-slate-100 transition hover:border-cyan-300/30 hover:text-cyan-200"
            >
              {isCatalogRefreshing ? "Menyegarkan..." : "Refresh Katalog"}
            </button>
          </div>

          {isCatalogLoading ? (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <ProductSkeleton key={index} />
              ))}
            </div>
          ) : products.length > 0 ? (
            <div className={productGridClassName}>
              {products.map((product, index) => (
                <ProductCard key={product.id} product={product} index={index} />
              ))}
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-[32px] border border-dashed border-white/12 bg-white/4 px-6 py-10 text-center backdrop-blur-xl"
            >
              <p className="text-[11px] uppercase tracking-[0.3em] text-slate-500">
                Empty Stream
              </p>
              <h4 className="mt-3 text-2xl font-semibold text-white">
                Belum ada produk di katalog.
              </h4>
              <p className="mt-3 text-slate-400">
                Tambahkan barang pertama Anda setelah login untuk menghidupkan feed
                penjualan kampus ini.
              </p>
            </motion.div>
          )}
        </motion.section>
      </main>

      <Modal
        isOpen={isAuthOpen}
        title={authMode === "login" ? "Login Console" : "Register Operator"}
        subtitle={
          authMode === "login"
            ? "Masuk tanpa meninggalkan halaman utama."
            : "Buat akun baru dan lanjutkan ke flow login."
        }
        onClose={() => setIsAuthOpen(false)}
      >
        <AnimatePresence mode="wait">
          {authMode === "login" ? (
            <motion.form
              key="login"
              onSubmit={(event) => void handleLoginSubmit(event)}
              className="space-y-4"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
            >
              <Field
                label="Username"
                value={loginForm.username}
                onChange={(value) =>
                  setLoginForm((current) => ({ ...current, username: value }))
                }
                placeholder="timothy"
              />
              <Field
                label="Password"
                type="password"
                value={loginForm.password}
                onChange={(value) =>
                  setLoginForm((current) => ({ ...current, password: value }))
                }
                placeholder="••••••••"
              />
              <button
                type="submit"
                disabled={isAuthSubmitting}
                className="w-full rounded-2xl border border-cyan-300/20 bg-cyan-300/10 px-4 py-3 text-sm uppercase tracking-[0.28em] text-cyan-100 transition hover:border-cyan-300/40 hover:bg-cyan-300/16 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isAuthSubmitting ? "Memproses..." : "Login"}
              </button>
              <p className="text-sm text-slate-400">
                Belum punya akun?{" "}
                <button
                  type="button"
                  onClick={() => setAuthMode("register")}
                  className="text-cyan-200 transition hover:text-cyan-100"
                >
                  Buka register modal
                </button>
              </p>
            </motion.form>
          ) : (
            <motion.form
              key="register"
              onSubmit={(event) => void handleRegisterSubmit(event)}
              className="space-y-4"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
            >
              <Field
                label="Nama"
                value={registerForm.name}
                onChange={(value) =>
                  setRegisterForm((current) => ({ ...current, name: value }))
                }
                placeholder="Timothy"
              />
              <Field
                label="Email"
                type="email"
                value={registerForm.email}
                onChange={(value) =>
                  setRegisterForm((current) => ({ ...current, email: value }))
                }
                placeholder="timothy@kampus.ac.id"
              />
              <Field
                label="Username"
                value={registerForm.username}
                onChange={(value) =>
                  setRegisterForm((current) => ({ ...current, username: value }))
                }
                placeholder="timothy"
              />
              <Field
                label="Password"
                type="password"
                value={registerForm.password}
                onChange={(value) =>
                  setRegisterForm((current) => ({ ...current, password: value }))
                }
                placeholder="••••••••"
              />
              <button
                type="submit"
                disabled={isAuthSubmitting}
                className="w-full rounded-2xl border border-cyan-300/20 bg-cyan-300/10 px-4 py-3 text-sm uppercase tracking-[0.28em] text-cyan-100 transition hover:border-cyan-300/40 hover:bg-cyan-300/16 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isAuthSubmitting ? "Memproses..." : "Register"}
              </button>
              <p className="text-sm text-slate-400">
                Sudah punya akun?{" "}
                <button
                  type="button"
                  onClick={() => setAuthMode("login")}
                  className="text-cyan-200 transition hover:text-cyan-100"
                >
                  Kembali ke login
                </button>
              </p>
            </motion.form>
          )}
        </AnimatePresence>
      </Modal>

      <Modal
        isOpen={isAddProductOpen}
        title="Seller Console"
        subtitle="Kirim produk baru ke backend Go tanpa meninggalkan halaman."
        onClose={() => setIsAddProductOpen(false)}
      >
        <form onSubmit={(event) => void handleAddProductSubmit(event)} className="space-y-4">
          <Field
            label="Owner ID"
            type="number"
            value={productForm.ownerId}
            onChange={(value) =>
              setProductForm((current) => ({ ...current, ownerId: value }))
            }
            placeholder="1"
            hint="Backend login saat ini belum mengirim owner_id, jadi field ini saya persist lokal setelah Anda isi sekali."
          />
          <Field
            label="Judul Barang"
            value={productForm.title}
            onChange={(value) =>
              setProductForm((current) => ({ ...current, title: value }))
            }
            placeholder="Laptop Algoritma"
          />
          <Field
            label="Harga"
            type="number"
            value={productForm.price}
            onChange={(value) =>
              setProductForm((current) => ({ ...current, price: value }))
            }
            placeholder="100000"
          />
          <button
            type="submit"
            disabled={isAddSubmitting || !auth.isReady}
            className="w-full rounded-2xl border border-cyan-300/20 bg-cyan-300/10 px-4 py-3 text-sm uppercase tracking-[0.28em] text-cyan-100 transition hover:border-cyan-300/40 hover:bg-cyan-300/16 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isAddSubmitting ? "Mengirim..." : "Tambah Produk"}
          </button>
        </form>
      </Modal>
    </div>
  );
}

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  type?: "text" | "password" | "email" | "number";
  hint?: string;
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  hint,
}: FieldProps) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs uppercase tracking-[0.25em] text-slate-400">
        {label}
      </span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300/40 focus:bg-white/7"
      />
      {hint ? <span className="mt-2 block text-xs text-slate-500">{hint}</span> : null}
    </label>
  );
}
