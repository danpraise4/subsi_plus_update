"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

const products = [
  {
    id: "alpine",
    name: "Alpine",
    price: "$299",
    image: "/images/product-backpack.png",
  },
  {
    id: "forest",
    name: "Forest",
    price: "$199",
    image: "/images/02cdc426-dff4-4dff-b131-1b134c3699b5.png",
  },
  {
    id: "trail-bottle",
    name: "Trail Bottle",
    price: "$129",
    image: "/images/bottle-mountain.png",
  },
  {
    id: "lake-bottle",
    name: "Lake Bottle",
    price: "$129",
    image: "/images/bottle-lake.png",
  },
  {
    id: "charger",
    name: "Charge Stand",
    price: "$89",
    image: "/images/accessory-charger.png",
  },
  {
    id: "bike-mount",
    name: "Bike Mount",
    price: "$129",
    image: "/images/accessory-bike-mount.png",
  },
  {
    id: "sleeve",
    name: "Grip Sleeve",
    price: "$45",
    image: "/images/accessory-sleeve.png",
  },
  {
    id: "speaker",
    name: "Speaker Base",
    price: "$149",
    image: "/images/accessory-speaker-base.png",
  },
];

type HeroProductRackProps = {
  opacity?: number;
};

export function HeroProductRack({ opacity = 1 }: HeroProductRackProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const x = useRef(0);
  const v = useRef(0);
  const dragging = useRef(false);
  const lastPointerX = useRef(0);
  const lastT = useRef(0);
  const raf = useRef<number | null>(null);
  const setWidth = useRef(0);
  const paused = useRef(false);

  useEffect(() => {
    const track = trackRef.current;
    const viewport = viewportRef.current;
    if (!track || !viewport) return;

    const measure = () => {
      const half = track.scrollWidth / 2;
      setWidth.current = half;
      // Keep x in loop range after resize
      if (half > 0) {
        while (x.current <= -half) x.current += half;
        while (x.current > 0) x.current -= half;
      }
      track.style.transform = `translate3d(${x.current}px, 0, 0)`;
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(track);

    const preferReduced =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const tick = (t: number) => {
      const dt = Math.min(32, t - (lastT.current || t));
      lastT.current = t;

      if (!dragging.current && !paused.current && !preferReduced) {
        // Slow continuous drift + leftover inertia
        v.current *= 0.95;
        x.current += (v.current - 0.45) * (dt / 16.67);
      }

      const loop = setWidth.current;
      if (loop > 0) {
        while (x.current <= -loop) x.current += loop;
        while (x.current > 0) x.current -= loop;
      }

      track.style.transform = `translate3d(${x.current}px, 0, 0)`;
      raf.current = requestAnimationFrame(tick);
    };

    raf.current = requestAnimationFrame(tick);

    const onPointerDown = (e: PointerEvent) => {
      dragging.current = true;
      paused.current = true;
      v.current = 0;
      lastPointerX.current = e.clientX;
      viewport.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging.current) return;
      const dx = e.clientX - lastPointerX.current;
      lastPointerX.current = e.clientX;
      x.current += dx;
      v.current = dx;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!dragging.current) return;
      dragging.current = false;
      paused.current = false;
      try {
        viewport.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        e.preventDefault();
        x.current -= e.deltaX;
        v.current = -e.deltaX * 0.2;
      }
    };

    const onEnter = () => {
      paused.current = true;
    };
    const onLeave = () => {
      if (!dragging.current) paused.current = false;
    };

    viewport.addEventListener("pointerdown", onPointerDown);
    viewport.addEventListener("pointermove", onPointerMove);
    viewport.addEventListener("pointerup", onPointerUp);
    viewport.addEventListener("pointercancel", onPointerUp);
    viewport.addEventListener("wheel", onWheel, { passive: false });
    viewport.addEventListener("pointerenter", onEnter);
    viewport.addEventListener("pointerleave", onLeave);

    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
      ro.disconnect();
      viewport.removeEventListener("pointerdown", onPointerDown);
      viewport.removeEventListener("pointermove", onPointerMove);
      viewport.removeEventListener("pointerup", onPointerUp);
      viewport.removeEventListener("pointercancel", onPointerUp);
      viewport.removeEventListener("wheel", onWheel);
      viewport.removeEventListener("pointerenter", onEnter);
      viewport.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const looped = [...products, ...products];

  return (
    <div
      className="absolute inset-x-0 bottom-0 z-10 pb-5 pt-16 md:pb-8 md:pt-24"
      style={{
        opacity,
        background:
          "linear-gradient(to top, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.18) 45%, transparent 100%)",
      }}
      aria-hidden={opacity < 0.05}
    >
      <h1 className="sr-only">EVASION</h1>

      {/* Rail bar */}
      <div className="relative mx-auto mb-3 h-px w-[92%] max-w-5xl bg-white/35 md:mb-4">
        <div className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/80" />
      </div>

      <div
        ref={viewportRef}
        className="cursor-grab touch-pan-y active:cursor-grabbing select-none"
        style={{ touchAction: "pan-y" }}
      >
        <div
          ref={trackRef}
          className="flex w-max gap-3 px-4 will-change-transform md:gap-4 md:px-6"
        >
          {looped.map((product, index) => (
            <article
              key={`${product.id}-${index}`}
              className="group relative w-[7.5rem] shrink-0 overflow-hidden rounded-2xl border border-white/20 bg-white/12 shadow-[0_8px_30px_rgba(0,0,0,0.25)] backdrop-blur-md md:w-36"
            >
              <div className="relative aspect-[3/4] w-full">
                <Image
                  src={product.image}
                  alt={product.name}
                  fill
                  sizes="144px"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                  draggable={false}
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent px-2.5 pb-2.5 pt-8">
                  <p className="truncate text-xs font-medium text-white md:text-sm">
                    {product.name}
                  </p>
                  <p className="text-[11px] text-white/75 md:text-xs">
                    {product.price}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
