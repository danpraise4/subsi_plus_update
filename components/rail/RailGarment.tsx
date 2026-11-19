"use client"

import Image from "next/image"
import { cn } from "@/lib/utils"
import type { RailProduct } from "@/lib/rail-products"

export function RailGarment({
  product,
  onOpen,
  indexKey,
  overlay = false,
}: {
  product: RailProduct
  onOpen: () => void
  indexKey: string
  overlay?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${product.name}, $${product.price}`}
      data-rail-id={product.id}
      data-rail-key={indexKey}
      className={cn(
        "group relative flex w-[160px] shrink-0 flex-col items-center outline-none",
        "sm:w-[200px] md:w-[240px] lg:w-[260px]",
        "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4",
        overlay
          ? "focus-visible:outline-white/40"
          : "focus-visible:outline-black/15"
      )}
      style={{ perspective: "1400px" }}
    >
      <span
        aria-hidden
        data-rail-hook
        className={cn(
          "mb-1 h-3 w-px",
          overlay ? "bg-neutral-500/55" : "bg-neutral-300"
        )}
      />

      <div
        data-rail-stage
        className="relative aspect-[3/4] w-full origin-[50%_0%] will-change-transform"
        style={{
          transform: "translate3d(0,0,0) scale(0.97) rotateY(-10deg)",
          opacity: 0.88,
          transformStyle: "preserve-3d",
        }}
      >
        <Image
          src={product.image}
          alt=""
          fill
          draggable={false}
          className={cn(
            "pointer-events-none object-contain object-top select-none",
            overlay
              ? "drop-shadow-[0_20px_36px_rgba(0,0,0,0.45)]"
              : "drop-shadow-[0_18px_26px_rgba(20,16,30,0.16)]"
          )}
          sizes="(max-width:640px) 160px, (max-width:1024px) 240px, 260px"
        />
      </div>

      <span
        aria-hidden
        data-rail-shadow
        className={cn(
          "pointer-events-none mt-1 block h-1.5 rounded-[100%] blur-[4px]",
          overlay ? "bg-black/50" : "bg-black/20"
        )}
        style={{ width: 40, opacity: 0.14 }}
      />
    </button>
  )
}
