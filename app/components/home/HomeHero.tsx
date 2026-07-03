import Link from "next/link";

import type { HomeSlide } from "../../lib/home";
import { HeroDeck } from "./HeroDeck";

const ALIGN_CLASS: Record<HomeSlide["textAlign"], string> = {
  left: "justify-start text-left",
  center: "justify-center text-center",
  right: "justify-end text-right",
};

function Slide({ slide, priority }: { slide: HomeSlide; priority: boolean }) {
  const light = slide.textTheme === "light";
  const scrim = light
    ? "bg-gradient-to-t from-black/50 via-black/10 to-black/25"
    : "bg-gradient-to-t from-white/50 via-white/10 to-white/25";
  const textColor = light ? "text-white" : "text-zinc-900";

  return (
    <section
      data-hero-slide
      className="hero-slide relative w-full overflow-hidden bg-zinc-200"
    >
      {slide.image ? (
        <picture>
          {slide.mobileImage ? (
            <source media="(max-width: 640px)" srcSet={slide.mobileImage.url} />
          ) : null}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={slide.image.url}
            alt={slide.image.altText ?? slide.title}
            className="absolute inset-0 h-full w-full object-cover"
            // Slides are moved by transform, not by scrolling, so lazy images
            // below the fold would never load. Eager-load the whole (small) set.
            loading="eager"
            fetchPriority={priority ? "high" : "auto"}
            decoding={priority ? "sync" : "async"}
            draggable={false}
          />
        </picture>
      ) : null}

      <div aria-hidden className={`absolute inset-0 ${scrim}`} />

      <div
        className={`absolute inset-0 flex items-center px-6 sm:px-12 ${ALIGN_CLASS[slide.textAlign]}`}
      >
        <div className={`max-w-xl ${textColor}`}>
          <h2 className="text-4xl font-semibold tracking-tight drop-shadow-sm sm:text-6xl">
            {slide.title}
          </h2>
          {slide.subtitle ? (
            <p className="mt-3 text-base drop-shadow-sm sm:text-lg">{slide.subtitle}</p>
          ) : null}
          {slide.ctaLabel && slide.href !== "#" ? (
            <Link
              href={slide.href}
              className={`mt-6 inline-block rounded-full px-6 py-3 text-sm font-semibold uppercase tracking-wide transition-transform hover:scale-[1.03] ${
                light ? "bg-white text-zinc-900" : "bg-zinc-900 text-white"
              }`}
            >
              {slide.ctaLabel}
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export function HomeHero({ slides }: { slides: HomeSlide[] }) {
  if (slides.length === 0) {
    return (
      <section className="hero-slide relative flex w-full items-center justify-center bg-zinc-900 text-white">
        <div className="text-center">
          <h1 className="text-4xl font-semibold tracking-tight">snc</h1>
          <p className="mt-3 text-zinc-300">Your storefront is ready.</p>
          <Link
            href="/collections"
            className="mt-6 inline-block rounded-full bg-white px-6 py-3 text-sm font-semibold uppercase tracking-wide text-zinc-900"
          >
            Shop collections
          </Link>
        </div>
      </section>
    );
  }

  return (
    <HeroDeck labels={slides.map((slide) => slide.title)}>
      {slides.map((slide, index) => (
        <Slide key={slide.id} slide={slide} priority={index === 0} />
      ))}
    </HeroDeck>
  );
}
