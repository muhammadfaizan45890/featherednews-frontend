import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import API from "../utils/api";

// ─── Helper: reliable API instance ──────────────────
const getApiInstance = () => {
  let instance;
  if (API && typeof API.get === "function") {
    instance = API;
  } else {
    const baseURL =
      typeof API === "string"
        ? API
        : import.meta.env.VITE_API_URL || "http://localhost:8000";
    instance = axios.create({ baseURL });
  }
  instance.interceptors.request.use(
    (config) => {
      const token = localStorage.getItem("accessToken");
      if (token) config.headers.Authorization = `Bearer ${token}`;
      return config;
    },
    (error) => Promise.reject(error)
  );
  return instance;
};

const api = getApiInstance();

// ─── Static fallback slides ──────────────────────────
const staticSlides = [
  {
    _id: 1,
    image:
      "https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=1400&q=80",
    category: "News • Featured",
    title: "At daybreak of the fifteenth day of my search",
    description:
      "When the amphitheater had cleared I crept stealthily to the top and, as the great excavation lay far from the plaza...",
    alt: "City architecture",
    buttonText: "Read More",
    link: "/news",
    order: 0,
    isActive: true,
  },
  {
    _id: 2,
    image:
      "https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=1400&q=80",
    category: "Travel • Adventure",
    title: "Beyond the horizon lies a world of wonder",
    description:
      "The journey of a thousand miles begins with a single step. Explore the unknown and discover the beauty that awaits.",
    alt: "Mountain landscape",
    buttonText: "Explore Now",
    link: "/news",
    order: 1,
    isActive: true,
  },
  {
    _id: 3,
    image:
      "https://images.unsplash.com/photo-1496568816309-51d7c20e3b21?w=1400&q=80",
    category: "Culture • Heritage",
    title: "Whispers of ancient civilizations",
    description:
      "Through the corridors of time, stories of forgotten empires echo, inviting us to uncover their timeless secrets.",
    alt: "Ancient ruins",
    buttonText: "Discover More",
    link: "/news",
    order: 2,
    isActive: true,
  },
  {
    _id: 4,
    image:
      "https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=1400&q=80",
    category: "Nature • Serenity",
    title: "Where the mountains meet the sky",
    description:
      "In the quiet embrace of nature, find peace that transcends the chaos of everyday life and rejuvenates the soul.",
    alt: "Mountain lake",
    buttonText: "View Gallery",
    link: "/news",
    order: 3,
    isActive: true,
  },
  {
    _id: 5,
    image:
      "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=1400&q=80",
    category: "Business • Markets",
    title: "The quiet forces reshaping the global economy",
    description:
      "Behind every headline number is a chain of decisions. We trace the ones that matter most this quarter.",
    alt: "City skyline at dusk",
    buttonText: "Read More",
    link: "/news",
    order: 4,
    isActive: true,
  },
  {
    _id: 6,
    image:
      "https://images.unsplash.com/photo-1495020689067-958852a7765e?w=1400&q=80",
    category: "Politics • Analysis",
    title: "Inside the negotiations no one was supposed to see",
    description:
      "Three sources, two continents, one deal that almost fell apart at the final hour.",
    alt: "Government building columns",
    buttonText: "Read More",
    link: "/news",
    order: 5,
    isActive: true,
  },
];

const SLIDE_DURATION = 2500;
const INPUT_LOCK_MS = 200;

const HERO_HEIGHT_CLASSES =
  "h-[clamp(220px,50vw,640px)] lg:h-[400px] xl:h-[440px] 2xl:h-[470px]";

const sanitizeSlides = (list) => {
  if (!Array.isArray(list)) return [];
  return [...list]
    .filter((s) => s && s.isActive !== false && s.image)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
};

const Hero = () => {
  const [slides, setSlides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [touchStartX, setTouchStartX] = useState(0);
  const [touchEndX, setTouchEndX] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const navigate = useNavigate();

  const autoPlayRef = useRef(null);
  const lockTimeoutRef = useRef(null);
  const containerRef = useRef(null);
  const liveRegionRef = useRef(null);

  const totalSlides = slides.length;

  // ─── Fetch slides ──────────────────────────────────
  useEffect(() => {
    let cancelled = false;

    const fetchSlides = async () => {
      try {
        setLoading(true);
        const res = await api.get("/api/hero");
        const backendSlides = res.data?.success ? res.data.data : [];
        const cleanBackend = sanitizeSlides(backendSlides);

        const finalSlides =
          cleanBackend.length > 0 ? cleanBackend : sanitizeSlides(staticSlides);

        if (!cancelled) {
          setSlides(finalSlides);
          setCurrentIndex(0);
          setError(null);
        }
      } catch (err) {
        console.error("Error fetching hero slides:", err);
        if (!cancelled) {
          setError("Failed to load hero slides");
          setSlides(sanitizeSlides(staticSlides));
          setCurrentIndex(0);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchSlides();
    return () => {
      cancelled = true;
    };
  }, []);

  // ─── Navigation ────────────────────────────────────
  const goToSlide = useCallback(
    (index) => {
      if (isLocked || totalSlides === 0) return;
      const targetIndex = ((index % totalSlides) + totalSlides) % totalSlides;
      setIsLocked(true);
      setCurrentIndex(targetIndex);

      if (lockTimeoutRef.current) clearTimeout(lockTimeoutRef.current);
      lockTimeoutRef.current = setTimeout(() => {
        setIsLocked(false);
        lockTimeoutRef.current = null;
      }, INPUT_LOCK_MS);
    },
    [isLocked, totalSlides]
  );

  const nextSlide = useCallback(() => {
    goToSlide(currentIndex + 1);
  }, [currentIndex, goToSlide]);

  const prevSlide = useCallback(() => {
    goToSlide(currentIndex - 1);
  }, [currentIndex, goToSlide]);

  // ─── Auto-play ─────────────────────────────────────
  useEffect(() => {
    if (totalSlides <= 1 || isPaused) return;
    autoPlayRef.current = setInterval(nextSlide, SLIDE_DURATION);
    return () => {
      if (autoPlayRef.current) {
        clearInterval(autoPlayRef.current);
        autoPlayRef.current = null;
      }
    };
  }, [nextSlide, totalSlides, isPaused]);

  // ─── Preload images ──────────────────────────────
  useEffect(() => {
    if (totalSlides <= 1) return;
    const nextIndex = (currentIndex + 1) % totalSlides;
    const prevIndex = (currentIndex - 1 + totalSlides) % totalSlides;
    [nextIndex, prevIndex].forEach((i) => {
      const src = slides[i]?.image;
      if (src) {
        const img = new Image();
        img.src = src;
      }
    });
  }, [currentIndex, slides, totalSlides]);

  // ─── Screen reader ──────────────────────────────
  useEffect(() => {
    if (totalSlides === 0 || !liveRegionRef.current) return;
    liveRegionRef.current.textContent = `Slide ${currentIndex + 1} of ${totalSlides}: ${
      slides[currentIndex]?.title || ""
    }`;
  }, [currentIndex, slides, totalSlides]);

  // ─── Keyboard ─────────────────────────────────────
  useEffect(() => {
    if (totalSlides <= 1) return;
    const node = containerRef.current;
    if (!node) return;
    const handleKeyDown = (e) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        nextSlide();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        prevSlide();
      }
    };
    node.addEventListener("keydown", handleKeyDown);
    return () => node.removeEventListener("keydown", handleKeyDown);
  }, [nextSlide, prevSlide, totalSlides]);

  // ─── Touch ──────────────────────────────────────
  const handleTouchStart = (e) => {
    setTouchStartX(e.touches[0].clientX);
    setIsPaused(true);
  };
  const handleTouchMove = (e) => {
    setTouchEndX(e.touches[0].clientX);
  };
  const handleTouchEnd = () => {
    const diff = touchStartX - touchEndX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) nextSlide();
      else prevSlide();
    }
    setTouchStartX(0);
    setTouchEndX(0);
    setIsPaused(false);
  };

  // ─── Pause on hover / focus ─────────────────────
  const handleMouseEnter = () => setIsPaused(true);
  const handleMouseLeave = () => setIsPaused(false);
  const handleFocus = () => setIsPaused(true);
  const handleBlur = (e) => {
    if (!containerRef.current?.contains(e.relatedTarget)) setIsPaused(false);
  };

  // ─── Cleanup ─────────────────────────────────────
  useEffect(() => {
    return () => {
      if (lockTimeoutRef.current) clearTimeout(lockTimeoutRef.current);
      if (autoPlayRef.current) clearInterval(autoPlayRef.current);
    };
  }, []);

  // ─── Loading skeleton ────────────────────────────
  if (loading) {
    return (
      <section className="w-full bg-white py-4 md:py-6 lg:py-8">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className={`w-full bg-gray-200 animate-pulse ${HERO_HEIGHT_CLASSES}`} />
        </div>
      </section>
    );
  }

  if (totalSlides === 0) return null;

  return (
    <section
      className="w-full bg-white py-4 md:py-6 lg:py-8 overflow-hidden"
      ref={containerRef}
      tabIndex={-1}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured stories"
    >
      <span ref={liveRegionRef} className="sr-only" aria-live="polite" />

      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative w-full overflow-hidden bg-black">
          {/* ─── Slide wrapper ────────────────────────── */}
          <div className={`relative w-full ${HERO_HEIGHT_CLASSES}`}>
            <div
              className="absolute inset-0 flex"
              style={{
                transform: `translateX(-${currentIndex * 100}%)`,
                transition: "transform 700ms cubic-bezier(0.25, 0.46, 0.45, 0.94)",
              }}
            >
              {slides.map((slide, idx) => {
                const targetLink = slide.link || "/news";
                return (
                  <div
                    key={slide._id || idx}
                    className="w-full h-full flex-shrink-0 relative cursor-pointer"
                    onClick={() => navigate(targetLink)}
                    role="link"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        navigate(targetLink);
                      }
                    }}
                  >
                    <img
                      src={slide.image}
                      alt={slide.alt || slide.title || "Hero slide"}
                      className="w-full h-full object-cover"
                      loading={idx === currentIndex ? "eager" : "lazy"}
                      style={{ filter: "brightness(1.05) contrast(1.05)" }}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src =
                          "https://via.placeholder.com/1400x620?text=Image+Unavailable";
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/20 to-transparent" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent" />
                    <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/30" />
                    <div className="absolute inset-0 bg-black/10" />

                    {/* ─── Text overlay ────────────────────── */}
                    {idx === currentIndex && (
                      <div
                        className="absolute left-3 xs:left-4 sm:left-6 md:left-8 lg:left-12 xl:left-16 top-1/2 -translate-y-1/2 z-10 text-white pointer-events-none"
                        style={{ maxWidth: "min(92%, 640px)" }}
                      >
                        <p
                          className="uppercase text-red-400 font-semibold drop-shadow-lg"
                          style={{
                            fontSize: "clamp(0.55rem, 1.4vw, 1rem)",
                            letterSpacing: "clamp(1px, 0.4vw, 4px)",
                            marginBottom: "clamp(2px, 0.8vw, 16px)",
                          }}
                        >
                          ■ {slide.category || "Featured"}
                        </p>
                        <h1
                          className="font-extrabold leading-tight drop-shadow-xl line-clamp-3"
                          style={{
                            fontSize: "clamp(1.2rem, 3.6vw, 4rem)",
                          }}
                        >
                          {slide.title}
                        </h1>
                        <p
                          className="text-white/95 leading-relaxed line-clamp-2 sm:line-clamp-3 drop-shadow-lg"
                          style={{
                            fontSize: "clamp(0.7rem, 1.4vw, 1.2rem)",
                            marginTop: "clamp(4px, 1vw, 18px)",
                          }}
                        >
                          {slide.description}
                        </p>
                        <span
                          className="inline-flex items-center gap-2 border-2 border-white bg-transparent hover:bg-white hover:text-black uppercase font-semibold whitespace-nowrap pointer-events-auto transition-colors duration-300"
                          style={{
                            marginTop: "clamp(6px, 1.4vw, 24px)",
                            padding: "clamp(6px, 1vw, 14px) clamp(12px, 2vw, 32px)",
                            fontSize: "clamp(0.6rem, 1.1vw, 1rem)",
                            letterSpacing: "1px",
                          }}
                        >
                          {slide.buttonText || "Read More"}
                          <span
                            aria-hidden="true"
                            className="transition-transform duration-300 group-hover:translate-x-1"
                          >
                            →
                          </span>
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* ─── Slide counter ────────────────────────── */}
          <div className="absolute top-2 xs:top-3 sm:top-4 md:top-5 right-2 xs:right-3 sm:right-4 md:right-6 z-20">
            <span className="text-white/90 text-[9px] xs:text-[10px] sm:text-xs font-mono tracking-wider bg-black/40 backdrop-blur-sm px-1.5 xs:px-2 py-0.5 xs:py-1">
              {String(currentIndex + 1).padStart(2, "0")} /{" "}
              {String(totalSlides).padStart(2, "0")}
            </span>
          </div>

          {/* ─── Dots (mobile only) ───────────────────── */}
          <div className="absolute bottom-2.5 xs:bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 flex sm:hidden gap-1.5 z-20">
            {slides.map((_, index) => (
              <button
                key={index}
                onClick={(e) => {
                  e.stopPropagation();
                  goToSlide(index);
                }}
                aria-label={`Go to slide ${index + 1}`}
                aria-current={index === currentIndex}
                className={`h-1 xs:h-1.5 rounded-full transition-all duration-300 ${
                  index === currentIndex
                    ? "w-5 xs:w-6 bg-white"
                    : "w-2 xs:w-3 bg-white/40 hover:bg-white/60"
                }`}
              />
            ))}
          </div>
        </div>

        {/* ─── Thumbnail rail (tablet only) ── */}
        <div className="hidden sm:flex lg:hidden gap-0.5 xs:gap-1 sm:gap-1.5 mt-2 md:mt-3 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-600">
          {slides.map((slide, index) => (
            <button
              key={slide._id || index}
              onClick={() => goToSlide(index)}
              aria-label={`Go to: ${slide.title}`}
              aria-current={index === currentIndex}
              className="relative flex-shrink-0 flex items-center gap-1 xs:gap-1.5 sm:gap-2 pr-1 xs:pr-1.5 sm:pr-2 py-1 xs:py-1.5 sm:py-2 text-left border-2 border-transparent hover:border-white/30 transition-colors duration-200"
              style={{ maxWidth: "160px", minWidth: "70px" }}
            >
              <span
                className="flex-shrink-0 w-6 h-4 xs:w-8 xs:h-6 sm:w-10 sm:h-7 md:w-14 md:h-10 bg-cover bg-center"
                style={{ backgroundImage: `url(${slide.image})` }}
              />
              <span className="min-w-0">
                <span
                  className={`block text-[8px] xs:text-[10px] uppercase tracking-wider font-semibold ${
                    index === currentIndex
                      ? "text-red-500"
                      : "text-gray-400 dark:text-gray-500"
                  }`}
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span
                  className={`hidden xs:block text-[10px] sm:text-xs md:text-sm font-medium truncate ${
                    index === currentIndex
                      ? "text-black dark:text-white"
                      : "text-gray-500 dark:text-gray-400"
                  }`}
                >
                  {slide.title}
                </span>
              </span>
              {index === currentIndex && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-red-500" />
              )}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Hero;
