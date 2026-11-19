"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ClothingRail } from "@/components/rail/ClothingRail";
import { HERO_RAIL_PRODUCTS, type RailProduct } from "@/lib/rail-products";

const sideImages = [
  {
    src: "https://images.unsplash.com/photo-1517824806704-9040b037703b?q=80&w=1000",
    alt: "Mountain hiking adventure",
    position: "left",
    span: 1,
  },
  {
    src: "https://images.unsplash.com/photo-1510312305653-8ed496efae75?q=80&w=1000",
    alt: "Camping under stars",
    position: "left",
    span: 1,
  },
  {
    src: "https://images.unsplash.com/photo-1533873984035-25970ab07461?q=80&w=1000",
    alt: "Forest exploration",
    position: "right",
    span: 1,
  },
  {
    src: "https://images.unsplash.com/photo-1527004013197-933c4bb611b3?q=80&w=1000",
    alt: "Lake camping view",
    position: "right",
    span: 1,
  },
];

export function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      if (!sectionRef.current) return;
      
      const rect = sectionRef.current.getBoundingClientRect();
      // Use real sticky travel distance so progress tracks the viewport
      const scrollableHeight = Math.max(
        1,
        sectionRef.current.offsetHeight - window.innerHeight
      );
      const scrolled = -rect.top;
      // Complete the bento reveal by ~70% of the sticky range
      const progress = Math.max(0, Math.min(1, scrolled / (scrollableHeight * 0.7)));
      
      setScrollProgress(progress);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  // Rail fades out first (0 to 0.2)
  const railOpacity = Math.max(0, 1 - (scrollProgress / 0.2));
  
  // Image transforms start after rail fades (0.2 to 1)
  const imageProgress = Math.max(0, Math.min(1, (scrollProgress - 0.2) / 0.8));

  const handleOpenProduct = (_product: RailProduct) => {
    // Expanded product view comes in a later pass
  };
  
  // Smooth interpolations
  const centerWidth = 100 - (imageProgress * 58); // 100% to 42%
  const centerHeight = 100 - (imageProgress * 30); // 100% to 70%
  const sideWidth = imageProgress * 22; // 0% to 22%
  const sideOpacity = imageProgress;
  const sideTranslateLeft = -100 + (imageProgress * 100); // -100% to 0%
  const sideTranslateRight = 100 - (imageProgress * 100); // 100% to 0%
  const borderRadius = imageProgress * 24; // 0px to 24px
  const gap = imageProgress * 16; // 0px to 16px
  
  // Vertical offset for side columns to move them up on mobile
  const sideTranslateY = -(imageProgress * 15); // Move up by 15% when fully expanded

  return (
    <section ref={sectionRef} className="relative bg-background">
      {/* Sticky container for scroll animation */}
      <div className="sticky top-0 h-screen overflow-hidden">
        <div className="relative flex h-full w-full items-center justify-center">
          {/* Bento Grid Container */}
          <div 
            className="relative flex h-full w-full items-stretch justify-center"
            style={{ gap: `${gap}px`, padding: `${imageProgress * 16}px`, paddingBottom: `${60 + (imageProgress * 40)}px` }}
          >
            
            {/* Left Column */}
            <div 
              className="flex flex-col will-change-transform"
              style={{
                width: `${sideWidth}%`,
                gap: `${gap}px`,
                transform: `translateX(${sideTranslateLeft}%) translateY(${sideTranslateY}%)`,
                opacity: sideOpacity,
              }}
            >
              {sideImages.filter(img => img.position === "left").map((img, idx) => (
                <div 
                  key={idx} 
                  className="relative overflow-hidden will-change-transform"
                  style={{
                    flex: img.span,
                    borderRadius: `${borderRadius}px`,
                  }}
                >
                  <Image
                    src={img.src || "/placeholder.svg"}
                    alt={img.alt}
                    fill
                    className="object-cover"
                  />
                </div>
              ))}
            </div>

            {/* Main Hero Image - Center */}
            <div 
              className="relative overflow-hidden will-change-transform"
              style={{
                width: `${centerWidth}%`,
                height: `${centerHeight}%`,
                flex: "0 0 auto",
                borderRadius: `${borderRadius}px`,
              }}
            >
              <Image
                src="/campaign/hero-showroom.jpg"
                alt="Soft lit empty fashion showroom"
                fill
                className="object-cover object-center brightness-[0.92] contrast-[1.05] saturate-[0.95]"
                priority
              />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-black/10"
              />
            </div>

            {/* Right Column */}
            <div 
              className="flex flex-col will-change-transform"
              style={{
                width: `${sideWidth}%`,
                gap: `${gap}px`,
                transform: `translateX(${sideTranslateRight}%) translateY(${sideTranslateY}%)`,
                opacity: sideOpacity,
              }}
            >
              {sideImages.filter(img => img.position === "right").map((img, idx) => (
                <div 
                  key={idx} 
                  className="relative overflow-hidden will-change-transform"
                  style={{
                    flex: img.span,
                    borderRadius: `${borderRadius}px`,
                  }}
                >
                  <Image
                    src={img.src || "/placeholder.svg"}
                    alt={img.alt}
                    fill
                    className="object-cover"
                  />
                </div>
              ))}
            </div>

          </div>

          {/* Sliding product rail — fades before bento expand */}
          <div
            className="absolute inset-x-0 bottom-0 z-20 pb-3 pt-16 md:pb-6 md:pt-20"
            style={{
              opacity: railOpacity,
              pointerEvents: railOpacity < 0.05 ? "none" : "auto",
              background:
                "linear-gradient(to top, rgba(245,241,235,0.55) 0%, rgba(245,241,235,0.18) 45%, transparent 100%)",
            }}
          >
            <h1 className="sr-only">EVASION</h1>
            <ClothingRail
              products={HERO_RAIL_PRODUCTS}
              onOpen={handleOpenProduct}
              overlay
            />
          </div>
        </div>
      </div>

      {/* Scroll space to enable animation */}
      <div className="h-[200vh]" />

      {/* Tagline Section */}
      <div className="px-6 pt-32 pb-28 md:pt-48 md:px-12 md:pb-36 lg:px-20 lg:pt-56 lg:pb-44">
        <p className="mx-auto max-w-2xl text-center text-2xl leading-relaxed text-muted-foreground md:text-3xl lg:text-[2.5rem] lg:leading-snug">
          Lightweight, durable
          <br />
          and adventure-ready.
        </p>
      </div>
    </section>
  );
}
