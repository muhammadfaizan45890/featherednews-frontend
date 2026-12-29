import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  FaFacebookF, FaInstagram, FaYoutube, FaPinterest, FaChevronDown, FaArrowUp,
} from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";
import { FiCalendar, FiFeather } from "react-icons/fi";
import axios from "axios";
import API from "@/utils/api";

/* ─── API helpers ──────────────────────────────────────── */
/* "@/utils/api" may export an axios instance or a base-URL string */
const isClient = typeof API?.get === "function";
const API_BASE = isClient
  ? API.defaults?.baseURL || ""
  : import.meta.env.VITE_API_URL || (typeof API === "string" && API) || "http://localhost:8000";

const api = isClient
  ? API
  : axios.create({ baseURL: API_BASE, headers: { "Content-Type": "application/json" } });

api.interceptors?.request.use((config) => {
  const token = localStorage.getItem("accessToken");
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/* ─── Static config ────────────────────────────────────── */
/* TODO: replace "#" with your real URLs */
const SOCIALS = [
  { label: "Facebook", icon: FaFacebookF, href: "#", color: "hover:bg-[#1877F2]" },
  { label: "X (Twitter)", icon: FaXTwitter, href: "https://x.com/feathered_pen", color: "hover:bg-black" },
  { label: "Instagram", icon: FaInstagram, href: "#", color: "hover:bg-[#E4405F]" },
  { label: "YouTube", icon: FaYoutube, href: "https://youtube.com/@featheredpen1?si=AXxxHTs8adUmQQlo", color: "hover:bg-[#FF0000]" },
  { label: "Pinterest", icon: FaPinterest, href: "#", color: "hover:bg-[#E60023]" },
];

const QUICK_LINKS = [
  { label: "About Feathered Pen", link: "/about" },
  { label: "Contact Us", link: "/contact" },
  { label: "Privacy Policy", link: "/privacy" },
  { label: "Terms of Service", link: "/terms" },
  { label: "Write for Us", link: "/write-for-us" },
  { label: "Advertise", link: "/advertise" },
];

const BOTTOM_LINKS = [
  { label: "Privacy", link: "/privacy" },
  { label: "Terms", link: "/terms" },
  { label: "Contact", link: "/contact" },
];

const DEFAULT_CATEGORIES = ["Travel", "Food", "Lifestyle", "News", "Business", "Fashion"];

const FOCUS_RING = "focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500";
const CONTAINER =
  "mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-8 min-[1920px]:max-w-[1760px] min-[2560px]:max-w-[2240px]";
const HEADING =
  "text-xs font-bold uppercase tracking-wider text-white sm:text-sm min-[1920px]:text-base";
const TEXT_LINK = `group flex items-center gap-2 py-1.5 text-sm text-gray-400 transition-colors
  hover:text-white min-[1920px]:text-base ${FOCUS_RING}`;

/* ─── Helpers ──────────────────────────────────────────── */
const scrollToTop = () => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
};

/* leave the page alone when a link is opened in a new tab */
const handleLinkClick = (e) => {
  if (e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) scrollToTop();
};

const formatDate = (value) => {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
};

const getImageUrl = (image) => {
  const path = typeof image === "string" ? image : image?.url;
  if (!path) return null;
  if (/^(https?:|data:|blob:|\/\/)/.test(path)) return path;
  const base = (typeof API === "string" ? API : API_BASE).replace(/\/+$/, "");
  return `${base}/${path.replace(/^\/+/, "")}`;
};

/* ─── Sub-components ───────────────────────────────────── */
/* Accordion on phones, always-open column from md up */
const Section = ({ id, title, className, children }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className={`border-b border-white/10 md:border-0 ${className}`}>
      <h3 className={HEADING}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls={id}
          className={`flex w-full items-center justify-between py-3.5 text-left uppercase tracking-wider md:hidden ${FOCUS_RING}`}
        >
          {title}
          <FaChevronDown className={`text-white/40 transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
        </button>
        <span className="mb-4 hidden md:block">{title}</span>
      </h3>
      <div
        id={id}
        className={`grid transition-all duration-300 motion-reduce:transition-none md:visible md:grid-rows-[1fr]
                    ${open ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]"}`}
      >
        <ul className="min-h-0 overflow-hidden">
          {children}
          <li aria-hidden="true" className="h-2 md:hidden" />
        </ul>
      </div>
    </div>
  );
};

const StoryCard = ({ post }) => {
  const [broken, setBroken] = useState(false);
  const src = getImageUrl(post.images?.[0]);
  return (
    <Link
      to={`/news/${post.slug || post._id}`}
      onClick={handleLinkClick}
      className={`group -mx-2 flex h-full items-start gap-3 p-2 transition-colors hover:bg-white/5
                  sm:mx-0 sm:flex-col xl:flex-row ${FOCUS_RING}`}
    >
      <div className="h-20 w-20 shrink-0 overflow-hidden bg-white/5 sm:aspect-video sm:h-auto sm:w-full
                      xl:aspect-square xl:w-20 min-[1920px]:w-28">
        {src && !broken ? (
          <img
            src={src}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setBroken(true)}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
          />
        ) : (
          <div className="grid h-full w-full place-items-center text-white/20">
            <FiFeather size={22} />
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1 sm:w-full">
        <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-red-400">
          {post.category || "Uncategorized"}
        </p>
        <h4 className="line-clamp-2 break-words text-sm font-semibold text-gray-200 group-hover:text-white min-[1920px]:text-base">
          {post.title}
        </h4>
        {formatDate(post.createdAt) && (
          <p className="mt-1 flex items-center gap-1 text-[11px] text-white/40">
            <FiCalendar size={11} />
            <time dateTime={post.createdAt}>{formatDate(post.createdAt)}</time>
          </p>
        )}
      </div>
    </Link>
  );
};

/* ─── Footer ───────────────────────────────────────────── */
const Footer = () => {
  const [posts, setPosts] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [attempt, setAttempt] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [bottomVisible, setBottomVisible] = useState(false);
  const bottomRef = useRef(null);

  /* One request feeds both the recent stories and the category counts */
  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    (async () => {
      try {
        const res = await api.get("/api/posts", { params: { limit: 100, page: 1, sort: "desc" } });
        const data = res.data?.data;
        if (!Array.isArray(data)) throw new Error("Unexpected posts response");
        if (cancelled) return;
        setPosts(data.filter(Boolean));
        setStatus("ready");
      } catch (error) {
        console.error("Error fetching recent posts:", error);
        if (!cancelled) setStatus("error");
      }
    })();
    return () => { cancelled = true; };
  }, [attempt]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 400);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* Hide the floating button while the bottom bar is on screen, so they never overlap */
  useEffect(() => {
    if (!bottomRef.current || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => setBottomVisible(entry.isIntersecting));
    observer.observe(bottomRef.current);
    return () => observer.disconnect();
  }, []);

  const recentPosts = posts.slice(0, 3);
  const counts = posts.reduce((map, { category }) => {
    if (typeof category === "string" && category.trim()) map.set(category, (map.get(category) || 0) + 1);
    return map;
  }, new Map());
  const categories = counts.size
    ? [...counts].sort((a, b) => b[1] - a[1]).slice(0, 6)
    : DEFAULT_CATEGORIES.map((name) => [name, null]);
  const showFloating = scrolled && !bottomVisible;
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-white/5 bg-[#0a0a0a] text-gray-300">
      {/* ─── Top bar ─────────────────────────────────── */}
      <div className="border-b border-white/5">
        <div className={`${CONTAINER} flex flex-col items-center justify-center gap-2 py-5 sm:flex-row sm:justify-start sm:gap-3 md:py-6`}>
          <Link to="/" onClick={handleLinkClick} aria-label="Feathered News — Home"
            className={`flex items-center gap-2 sm:gap-3 ${FOCUS_RING}`}>
            <FiFeather className="shrink-0 text-xl text-white sm:text-2xl md:text-3xl" />
            <span className="whitespace-nowrap text-xl font-black tracking-tight text-white sm:text-2xl md:text-3xl min-[1920px]:text-4xl">
              <span className="font-mono font-light">FEATHERED</span>
              <span className="font-extrabold">NEWS</span>
            </span>
          </Link>
          <span className="hidden text-white/30 sm:inline" aria-hidden="true">|</span>
          <span className="text-[10px] uppercase tracking-[0.3em] text-white/50 sm:text-xs min-[1920px]:text-sm">
            Stories That Soar
          </span>
        </div>
      </div>

      {/* ─── Main content ────────────────────────────── */}
      <div className={`${CONTAINER} grid grid-cols-1 py-8 sm:py-10 md:grid-cols-12 md:gap-x-8 md:gap-y-10 md:py-14`}>
        <div className="space-y-4 pb-6 text-center md:col-span-4 md:pb-0 md:text-left xl:col-span-3">
          <h2 className="text-xl font-black tracking-tight text-white sm:text-2xl md:text-3xl">Summary</h2>
          <p className="mx-auto max-w-sm text-sm leading-relaxed text-gray-400 md:mx-0 min-[1920px]:text-base">
            A magazine and blog for storytellers, writers, and dreamers. We believe in the power of
            words to inspire, inform, and transform. Join us on a journey of discovery.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-1 md:justify-start md:gap-1.5">
            {SOCIALS.map(({ label, icon: Icon, href, color }) => {
              const external = href.startsWith("http");
              return (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  target={external ? "_blank" : undefined}
                  rel={external ? "noopener noreferrer" : undefined}
                  onClick={href === "#" ? (e) => e.preventDefault() : undefined}
                  className={`grid h-10 w-10 place-items-center rounded-full border border-white/10 md:h-9 md:w-9 lg:h-10 lg:w-10 bg-white/5 text-gray-400
                              transition-all duration-300 hover:scale-110 hover:text-white ${color} ${FOCUS_RING}`}
                >
                  <Icon size={15} />
                </a>
              );
            })}
          </div>
        </div>

        <Section id="footer-links" title="Quick Links" className="md:col-span-4 xl:col-span-2">
          {QUICK_LINKS.map(({ label, link }) => (
            <li key={link}>
              <Link to={link} onClick={handleLinkClick} className={TEXT_LINK}>
                <span aria-hidden="true" className="text-white/20 transition-all group-hover:translate-x-0.5 group-hover:text-white/60">›</span>
                {label}
              </Link>
            </li>
          ))}
        </Section>

        <Section id="footer-categories" title="Categories" className="md:col-span-4 xl:col-span-2">
          {categories.map(([name, count]) => (
            <li key={name}>
              <Link to={`/news?category=${encodeURIComponent(name)}`} onClick={handleLinkClick}
                className={`${TEXT_LINK} justify-between`}>
                <span className="flex min-w-0 items-center gap-2">
                  <span aria-hidden="true" className="text-white/20 group-hover:text-white/60">›</span>
                  <span className="truncate" title={name}>{name}</span>
                </span>
                {count !== null && (
                  <span className="shrink-0 bg-white/5 px-2 py-0.5 text-[10px] text-white/50">{count}</span>
                )}
              </Link>
            </li>
          ))}
        </Section>

        <div className="pt-6 md:col-span-12 md:pt-0 xl:col-span-5">
          <h3 className={`${HEADING} mb-4`}>Recent Stories</h3>
          {status === "error" ? (
            <div className="text-sm">
              <p role="alert" className="text-red-400">Failed to load recent stories.</p>
              <button type="button" onClick={() => setAttempt((n) => n + 1)}
                className={`mt-3 border border-white/20 px-4 py-2 text-white hover:bg-white/10 ${FOCUS_RING}`}>
                Try again
              </button>
            </div>
          ) : status === "ready" && recentPosts.length === 0 ? (
            <p className="text-sm text-gray-500">No stories yet.</p>
          ) : (
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-1">
              {status === "loading"
                ? [0, 1, 2].map((i) => (
                    <li key={i} className="flex animate-pulse items-start gap-3 sm:flex-col xl:flex-row">
                      <div className="h-20 w-20 shrink-0 bg-white/5 sm:aspect-video sm:h-auto sm:w-full xl:aspect-square xl:w-20" />
                      <div className="w-full flex-1 space-y-2">
                        <div className="h-3 w-20 bg-white/5" />
                        <div className="h-4 w-3/4 bg-white/5" />
                        <div className="h-3 w-24 bg-white/5" />
                      </div>
                    </li>
                  ))
                : recentPosts.map((post) => (
                    <li key={post._id || post.slug} className="min-w-0">
                      <StoryCard post={post} />
                    </li>
                  ))}
            </ul>
          )}
        </div>
      </div>

      {/* ─── Bottom bar ──────────────────────────────── */}
      <div ref={bottomRef} className="border-t border-white/5 pb-[env(safe-area-inset-bottom)]">
        <div className={`${CONTAINER} flex flex-col items-center justify-between gap-2 py-4 text-center text-xs text-white/40 sm:flex-row min-[1920px]:text-sm`}>
          <p>© {year} Feathered News. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-x-4">
            {BOTTOM_LINKS.map(({ label, link }) => (
              <Link key={link} to={link} onClick={handleLinkClick} className={`py-2 hover:text-white ${FOCUS_RING}`}>
                {label}
              </Link>
            ))}
            <button type="button" onClick={scrollToTop} className={`flex items-center gap-1.5 py-2 hover:text-white ${FOCUS_RING}`}>
              <FaArrowUp className="text-[10px]" /> Back to Top
            </button>
          </div>
        </div>
      </div>

      {/* ─── Floating back to top ────────────────────── */}
      <button
        type="button"
        onClick={scrollToTop}
        aria-label="Back to top"
        className={`fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-4 z-40 grid h-11 w-11 place-items-center
                    rounded-full border border-white/20 bg-black text-white shadow-lg transition-all duration-300
                    hover:bg-gray-800 sm:bottom-8 sm:right-8 ${FOCUS_RING}
                    ${showFloating ? "visible translate-y-0 opacity-100" : "invisible translate-y-3 opacity-0"}`}
      >
        <FaArrowUp className="h-4 w-4" />
      </button>
    </footer>
  );
};

export default Footer;
