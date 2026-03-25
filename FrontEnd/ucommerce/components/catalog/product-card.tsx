"use client";

import { motion } from "framer-motion";

import { formatRupiah } from "@/lib/format";
import type { CatalogProduct } from "@/types";

interface ProductCardProps {
  product: CatalogProduct;
  index: number;
}

export function ProductCard({ product, index }: ProductCardProps) {
  const accentPalette = [
    "from-cyan-400/20 via-transparent to-transparent",
    "from-emerald-400/20 via-transparent to-transparent",
    "from-fuchsia-400/20 via-transparent to-transparent",
    "from-sky-400/20 via-transparent to-transparent",
  ];

  return (
    <motion.article
      initial={{ opacity: 0, y: 32, filter: "blur(10px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ delay: 0.08 * index, duration: 0.55, ease: "easeOut" }}
      whileHover={{ y: -8, scale: 1.01 }}
      className="group relative overflow-hidden rounded-[28px] border border-white/10 bg-white/5 p-5 backdrop-blur-xl"
    >
      <div
        className={`absolute inset-0 bg-gradient-to-br ${accentPalette[index % accentPalette.length]} opacity-70 transition duration-500 group-hover:opacity-100`}
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(34,211,238,0.16),transparent_35%)] opacity-0 transition duration-500 group-hover:opacity-100" />
      <div className="relative flex h-full flex-col justify-between gap-8">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <span className="rounded-full border border-cyan-300/20 bg-cyan-300/8 px-3 py-1 text-[10px] uppercase tracking-[0.35em] text-cyan-200/80">
              Catalog Node
            </span>
            <span className="font-mono text-xs text-slate-500">
              #{String(product.id).padStart(3, "0")}
            </span>
          </div>
          <div>
            <h3 className="text-xl font-semibold tracking-tight text-white">
              {product.title}
            </h3>
            <p className="mt-2 text-sm text-slate-400">
              Dijual oleh <span className="text-slate-200">{product.owner_name}</span>
            </p>
          </div>
        </div>
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-slate-500">
              Price Signal
            </p>
            <p className="mt-2 text-2xl font-semibold text-cyan-200">
              {formatRupiah(product.price)}
            </p>
          </div>
          <div className="rounded-full border border-white/10 bg-black/30 px-3 py-2 text-xs text-slate-300 transition duration-300 group-hover:border-cyan-300/30 group-hover:text-cyan-100">
            Owner ID {product.owner_id}
          </div>
        </div>
      </div>
    </motion.article>
  );
}
