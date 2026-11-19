"use client"

import { useEffect, useLayoutEffect, useMemo, useRef } from "react"
import { RailGarment } from "./RailGarment"
import type { RailProduct } from "@/lib/rail-products"
import { cn } from "@/lib/utils"

export function ClothingRail({
  products,
  onOpen,
  onFocusProduct,
  overlay = false,
}: {
  products: RailProduct[]
  onOpen: (product: RailProduct) => void
  onFocusProduct?: (product: RailProduct) => void
  /** Tuned for sitting on a dark hero photo */
  overlay?: boolean
}) {
  const viewport = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const itemEls = useRef<Map<string, HTMLElement>>(new Map())

  const x = useRef(0)
  const v = useRef(0)
  const dragging = useRef(false)
  const moved = useRef(false)
  const pointerOriginX = useRef(0)
  const lastPointerX = useRef(0)
  const lastT = useRef(0)
  const raf = useRef<number | null>(null)
  const wheelTimer = useRef<number | null>(null)
  const itemWidth = useRef(240)
  const gap = useRef(40)
  const lastFocusId = useRef<string | null>(null)
  const ready = useRef(false)
  const pointerHandledClick = useRef(false)
  const lastPaintX = useRef(0)
  const swing = useRef(0)
  const railVel = useRef(0)
  const angVel = useRef(0)
  const settleRaf = useRef<number | null>(null)
  const peakSpeed = useRef(0)
  const gestureSpeed = useRef(0)
  const snapping = useRef(false)

  const onFocusRef = useRef(onFocusProduct)
  const onOpenRef = useRef(onOpen)
  onFocusRef.current = onFocusProduct
  onOpenRef.current = onOpen

  const setCount = products.length
  const productIds = products.map((p) => p.id).join(",")

  const looped = useMemo(() => {
    if (!products.length) return []
    return [0, 1, 2].flatMap((loop) =>
      products.map((product, i) => ({
        product,
        key: `${loop}-${product.id}-${i}`,
      }))
    )
  }, [products])

  function stride() {
    return itemWidth.current + gap.current
  }

  function setWidth() {
    return setCount > 0 ? setCount * stride() : 0
  }

  function measureLayout() {
    const first = track.current?.querySelector<HTMLElement>("[data-rail-key]")
    if (first) itemWidth.current = first.getBoundingClientRect().width
    if (track.current) {
      const g = parseFloat(getComputedStyle(track.current).gap || "40")
      if (!Number.isNaN(g) && g > 0) gap.current = g
    }
  }

  function normalizeX(value: number) {
    const setW = setWidth()
    if (setW <= 0) return value
    while (value > -setW * 0.4) value -= setW
    while (value <= -setW * 1.6) value += setW
    return value
  }

  function applyItemVisual(node: HTMLElement, offsetUnits: number) {
    const clamped = Math.max(-1.15, Math.min(1.15, offsetUnits))
    const abs = Math.abs(clamped)
    const stage = node.querySelector<HTMLElement>("[data-rail-stage]")
    const hook = node.querySelector<HTMLElement>("[data-rail-hook]")
    const shadow = node.querySelector<HTMLElement>("[data-rail-shadow]")
    const key =
      node.querySelector<HTMLElement>("[data-rail-key]")?.dataset.railKey || ""
    let hash = 0
    for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) | 0
    const lag = 1 + Math.sin(hash * 0.013) * 0.1
    const lean = Math.max(-9, Math.min(9, swing.current * lag))
    const hangY = Math.abs(lean) * 0.28
    if (stage) {
      stage.style.transform = [
        `translate3d(${lean * -0.6}px, ${-8 + abs * 12 + hangY}px, 0)`,
        `scale(${1.22 - abs * 0.22})`,
        `rotateY(${clamped * -11}deg)`,
        `rotateZ(${lean}deg)`,
      ].join(" ")
      stage.style.opacity = String(Math.max(0.66, 1 - abs * 0.2))
    }
    if (hook) {
      hook.style.background = overlay
        ? abs < 0.18
          ? "rgba(90,80,70,0.75)"
          : "rgba(140,130,120,0.45)"
        : abs < 0.18
          ? "#8a8496"
          : "#d4d4d4"
    }
    if (shadow) {
      const active = abs < 0.2
      shadow.style.width = `${active ? 96 : 32}px`
      shadow.style.opacity = active ? (overlay ? "0.55" : "0.4") : "0.1"
      shadow.style.transform = `translateX(${lean * 0.75}px)`
    }
  }

  function noteSpeed(speed: number) {
    if (snapping.current) return
    const s = Math.abs(speed)
    if (s > peakSpeed.current) peakSpeed.current = s
  }

  function ampFromSpeed(speed: number) {
    const s = Math.max(0, Math.abs(speed))
    return Math.min(8.5, s * 0.095)
  }

  function stepSwing(dx: number, free = false) {
    const wrapLimit = Math.max(stride() * 2.5, 400)
    const cleanDx = Math.abs(dx) > wrapLimit ? 0 : dx

    if (snapping.current && !free) {
      const hold = ampFromSpeed(gestureSpeed.current) * 0.55
      const dir =
        Math.abs(swing.current) > 0.2
          ? Math.sign(swing.current)
          : Math.sign(-gestureSpeed.current) || 1
      const target = dir * hold
      swing.current += (target - swing.current) * 0.16
      angVel.current *= 0.75
      railVel.current *= 0.6
      swing.current = Math.max(-9, Math.min(9, swing.current))
      return
    }

    railVel.current = railVel.current * 0.72 + cleanDx * 0.28
    noteSpeed(railVel.current)

    const driven = !free && Math.abs(cleanDx) > 0.35
    if (driven) {
      const target = Math.max(-8.5, Math.min(8.5, -railVel.current * 0.1))
      angVel.current += (target - swing.current) * 0.22
      angVel.current *= 0.78
      swing.current += angVel.current
    } else {
      angVel.current += -swing.current * 0.1
      angVel.current *= 0.932
      swing.current += angVel.current
      railVel.current *= 0.82
    }

    swing.current = Math.max(-9, Math.min(9, swing.current))
    if (
      Math.abs(swing.current) < 0.05 &&
      Math.abs(angVel.current) < 0.06 &&
      Math.abs(railVel.current) < 0.2
    ) {
      swing.current = 0
      angVel.current = 0
      railVel.current = 0
    }
  }

  function stopSettle() {
    if (settleRaf.current != null) {
      cancelAnimationFrame(settleRaf.current)
      settleRaf.current = null
    }
  }

  function softSettleToRest() {
    stopSettle()
    const tick = () => {
      swing.current *= 0.78
      angVel.current *= 0.65
      paintVisualsOnly()
      if (Math.abs(swing.current) < 0.04 && Math.abs(angVel.current) < 0.04) {
        swing.current = 0
        angVel.current = 0
        railVel.current = 0
        settleRaf.current = null
        paintVisualsOnly()
        return
      }
      settleRaf.current = requestAnimationFrame(tick)
    }
    settleRaf.current = requestAnimationFrame(tick)
  }

  function kickSettle(releaseSpeed?: number) {
    const speed = Math.abs(releaseSpeed ?? gestureSpeed.current)
    gestureSpeed.current = 0
    peakSpeed.current = 0

    const amp = ampFromSpeed(speed)
    if (amp < 0.4) {
      softSettleToRest()
      return
    }

    const dir =
      Math.abs(swing.current) > 0.25
        ? Math.sign(swing.current)
        : Math.sign(-speed) || 1

    swing.current = dir * amp
    angVel.current = -swing.current * (0.14 + Math.min(0.16, amp * 0.015))
    railVel.current = 0
    ensureSwingSettle()
  }

  function ensureSwingSettle() {
    if (settleRaf.current != null) return
    const tick = () => {
      stepSwing(0, true)
      paintVisualsOnly()
      if (Math.abs(swing.current) > 0.08 || Math.abs(angVel.current) > 0.09) {
        settleRaf.current = requestAnimationFrame(tick)
      } else {
        swing.current = 0
        angVel.current = 0
        railVel.current = 0
        settleRaf.current = null
        paintVisualsOnly()
      }
    }
    settleRaf.current = requestAnimationFrame(tick)
  }

  function paintVisualsOnly() {
    const viewEl = viewport.current
    if (!viewEl) return
    const viewMid = viewEl.getBoundingClientRect().left + viewEl.clientWidth / 2
    let bestId: string | null = null
    let bestDist = Infinity
    itemEls.current.forEach((node) => {
      const rect = node.getBoundingClientRect()
      const distPx = rect.left + rect.width / 2 - viewMid
      applyItemVisual(node, distPx / Math.max(stride(), 1))
      const ad = Math.abs(distPx)
      if (ad < bestDist) {
        bestDist = ad
        bestId = node.dataset.railId || null
      }
    })
    if (bestId && bestId !== lastFocusId.current) {
      lastFocusId.current = bestId
      const product = products.find((p) => p.id === bestId)
      if (product) onFocusRef.current?.(product)
    }
  }

  function paint() {
    const trackEl = track.current
    const viewEl = viewport.current
    if (!trackEl || !viewEl) return

    const prev = x.current
    x.current = normalizeX(x.current)
    let dx = x.current - lastPaintX.current
    if (Math.abs(x.current - prev) > 1) dx = 0
    lastPaintX.current = x.current
    stepSwing(dx)
    trackEl.style.transform = `translate3d(${x.current}px, 0, 0)`
    paintVisualsOnly()
  }

  function stop() {
    if (raf.current != null) {
      cancelAnimationFrame(raf.current)
      raf.current = null
    }
  }

  function contentInset() {
    const el = viewport.current
    if (!el) return 0
    const style = getComputedStyle(el)
    return parseFloat(style.paddingLeft || "0") || 0
  }

  function indexFromX() {
    const s = stride()
    if (s <= 0) return setCount
    const viewW = viewport.current?.clientWidth || 0
    const centerInTrack = -x.current + viewW / 2 - contentInset()
    return Math.round((centerInTrack - itemWidth.current / 2) / s)
  }

  function xForIndex(index: number) {
    const viewW = viewport.current?.clientWidth || 0
    return viewW / 2 - contentInset() - index * stride() - itemWidth.current / 2
  }

  function animateToX(target: number, duration = 560, releaseSpeed?: number) {
    const start = x.current
    let delta = target - start
    const setW = setWidth()
    if (setW > 0) {
      while (delta > setW / 2) delta -= setW
      while (delta < -setW / 2) delta += setW
    }

    const fromGesture = Math.max(
      Math.abs(releaseSpeed ?? 0),
      Math.abs(gestureSpeed.current),
      Math.abs(peakSpeed.current)
    )
    const travelSpeed = Math.abs(delta) / Math.max(duration / 16, 1)
    const carried = fromGesture > 0.01 ? fromGesture : Math.min(14, travelSpeed * 0.22)
    gestureSpeed.current = carried
    peakSpeed.current = 0
    snapping.current = true

    if (Math.abs(delta) < 0.5) {
      x.current = normalizeX(target)
      paint()
      snapping.current = false
      kickSettle(carried)
      return
    }
    const t0 = performance.now()
    const ease = (t: number) => 1 - Math.pow(1 - t, 3)
    stop()
    stopSettle()
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / duration)
      x.current = start + delta * ease(p)
      paint()
      if (p < 1) raf.current = requestAnimationFrame(step)
      else {
        raf.current = null
        x.current = normalizeX(start + delta)
        paint()
        snapping.current = false
        kickSettle(carried)
      }
    }
    raf.current = requestAnimationFrame(step)
  }

  function snapToIndex(index: number, releaseSpeed?: number) {
    animateToX(xForIndex(index), 560, releaseSpeed)
  }

  function centerOnKey(key: string, product: RailProduct) {
    const node = itemEls.current.get(key)
    const viewEl = viewport.current
    if (!node || !viewEl) {
      onOpenRef.current(product)
      return
    }
    const viewMid = viewEl.getBoundingClientRect().left + viewEl.clientWidth / 2
    const rect = node.getBoundingClientRect()
    const itemMid = rect.left + rect.width / 2
    const dist = itemMid - viewMid
    if (Math.abs(dist) < 36) {
      onOpenRef.current(product)
      return
    }
    const travel = Math.min(1, Math.abs(dist) / Math.max(stride() * 3, 1))
    animateToX(x.current - dist, 480 + travel * 280)
  }

  function glide() {
    stop()
    stopSettle()
    peakSpeed.current = Math.max(peakSpeed.current, Math.abs(v.current))
    const step = () => {
      x.current += v.current
      noteSpeed(v.current)
      v.current *= 0.945
      paint()
      if (Math.abs(v.current) > 0.3) {
        raf.current = requestAnimationFrame(step)
      } else {
        raf.current = null
        const release = Math.max(peakSpeed.current, Math.abs(railVel.current))
        v.current = 0
        gestureSpeed.current = release
        peakSpeed.current = 0
        snapToIndex(indexFromX(), release)
      }
    }
    raf.current = requestAnimationFrame(step)
  }

  function recenter() {
    measureLayout()
    x.current = xForIndex(setCount)
    lastPaintX.current = x.current
    swing.current = 0
    angVel.current = 0
    railVel.current = 0
    peakSpeed.current = 0
    gestureSpeed.current = 0
    snapping.current = false
    ready.current = true
    paint()
  }

  useLayoutEffect(() => {
    lastFocusId.current = null
    ready.current = false
    recenter()
    const t = requestAnimationFrame(() => recenter())
    return () => cancelAnimationFrame(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productIds])

  useEffect(() => {
    const onResize = () => recenter()
    window.addEventListener("resize", onResize)
    return () => {
      window.removeEventListener("resize", onResize)
      stop()
      stopSettle()
      if (wheelTimer.current) window.clearTimeout(wheelTimer.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productIds])

  useEffect(() => {
    const el = viewport.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      const dominant =
        Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      if (Math.abs(dominant) < 0.4) return
      e.preventDefault()
      stop()
      stopSettle()
      x.current -= dominant
      v.current = 0
      noteSpeed(dominant)
      paint()
      if (wheelTimer.current) window.clearTimeout(wheelTimer.current)
      wheelTimer.current = window.setTimeout(() => {
        const release = Math.max(peakSpeed.current, Math.abs(railVel.current))
        gestureSpeed.current = release
        peakSpeed.current = 0
        snapToIndex(indexFromX(), release)
      }, 140)
    }
    el.addEventListener("wheel", onWheel, { passive: false })
    return () => el.removeEventListener("wheel", onWheel)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productIds])

  function onPointerDown(e: React.PointerEvent) {
    if (e.button !== 0) return
    stop()
    stopSettle()
    dragging.current = true
    moved.current = false
    pointerOriginX.current = e.clientX
    lastPointerX.current = e.clientX
    lastT.current = performance.now()
    v.current = 0
    peakSpeed.current = 0
    gestureSpeed.current = 0
    snapping.current = false
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }

  function onPointerMove(e: React.PointerEvent) {
    if (!dragging.current) return
    const dx = e.clientX - lastPointerX.current
    if (Math.abs(e.clientX - pointerOriginX.current) > 6) moved.current = true
    const now = performance.now()
    const dt = Math.max(8, now - lastT.current)
    v.current = (dx / dt) * 16
    noteSpeed(v.current)
    lastPointerX.current = e.clientX
    lastT.current = now
    x.current += dx
    paint()
  }

  function onPointerUp(e: React.PointerEvent) {
    if (!dragging.current) return
    dragging.current = false
    try {
      ;(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId)
    } catch {
      /* ignore */
    }
    if (moved.current) {
      const release = Math.max(
        peakSpeed.current,
        Math.abs(v.current),
        Math.abs(railVel.current)
      )
      gestureSpeed.current = release
      if (Math.abs(v.current) > 0.55) glide()
      else snapToIndex(indexFromX(), release)
      return
    }
    const onItem = (e.target as HTMLElement | null)?.closest?.(
      "[data-rail-key]"
    ) as HTMLElement | null
    if (onItem) {
      const key = onItem.dataset.railKey
      const id = onItem.dataset.railId
      const product = products.find((p) => p.id === id)
      if (key && product) {
        pointerHandledClick.current = true
        centerOnKey(key, product)
        return
      }
    }
    snapToIndex(indexFromX())
  }

  if (!products.length) return null

  return (
    <div className="relative w-full">
      {!overlay && (
        <>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-0 z-20 w-16 bg-gradient-to-r from-white to-transparent sm:w-24 md:w-32"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-0 z-20 w-16 bg-gradient-to-l from-white to-transparent sm:w-24 md:w-32"
          />
        </>
      )}
      <div className="pointer-events-none absolute inset-x-[18%] top-[11px] z-0">
        <div
          className={cn(
            "mx-auto h-px bg-gradient-to-r from-transparent to-transparent",
            overlay ? "via-neutral-500/40" : "via-neutral-300"
          )}
        />
      </div>

      <div
        ref={viewport}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="relative z-10 cursor-grab overflow-hidden px-[10vw] pb-2 pt-1 active:cursor-grabbing sm:px-[12vw] md:px-[14vw]"
        style={{ touchAction: "pan-y" }}
      >
        <div
          ref={track}
          className="flex w-max items-start gap-6 sm:gap-8 md:gap-10"
          style={{ willChange: "transform" }}
        >
          {looped.map(({ product, key }) => (
            <div
              key={key}
              data-rail-id={product.id}
              ref={(node) => {
                if (node) itemEls.current.set(key, node)
                else itemEls.current.delete(key)
              }}
            >
              <RailGarment
                indexKey={key}
                product={product}
                overlay={overlay}
                onOpen={() => {
                  if (pointerHandledClick.current) {
                    pointerHandledClick.current = false
                    return
                  }
                  if (moved.current) return
                  centerOnKey(key, product)
                }}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
