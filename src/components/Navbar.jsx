import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  FiSearch, FiMenu, FiChevronDown, FiX, FiUser, FiFeather,
  FiLogIn, FiChevronRight, FiArrowUpRight, FiClock,
} from "react-icons/fi";
import { FaFacebookF, FaInstagram, FaYoutube } from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getData } from "@/context/userContext";
import axios from "axios";
import { toast } from "sonner";
import API from "@/utils/api";
import { User } from "lucide-react";

/* ─── Static config ────────────────────────────────────── */
const NAV_ITEMS = [
  { label: "Home", link: "/" },
  { label: "News", link: "/news" },
  { label: "Listen", link: "/audio" },
  { label: "Advertise", link: "/advertise" },
  { label: "About", link: "/about" },
  { label: "Contact", link: "/contact" },
  { label: "Privacy", link: "/privacy" },
];

/* TODO: replace "#" with your real Facebook and Instagram URLs */
const SOCIALS = [
  { href: "#", label: "Facebook", icon: FaFacebookF },
  { href: "https://x.com/feathered_pen", label: "Twitter", icon: FaXTwitter },
  { href: "#", label: "Instagram", icon: FaInstagram },
  { href: "https://youtube.com/@featheredpen1?si=AXxxHTs8adUmQQlo", label: "YouTube", icon: FaYoutube },
];

const FALLBACK_CATEGORIES = ["Travel", "Food", "Lifestyle", "News", "Business", "Fashion"];
const RECENT_KEY = "fn_recent_searches";
const FOCUS_RING = "focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500";

/* ─── Editorial "beat" palette ─────────────────────────── */
const BEAT_PALETTE = [
  { fg: "#B91C1C", bg: "#FEF2F2", ring: "#FECACA" },
  { fg: "#1D4ED8", bg: "#EFF6FF", ring: "#BFDBFE" },
  { fg: "#B45309", bg: "#FFFBEB", ring: "#FDE68A" },
  { fg: "#047857", bg: "#ECFDF5", ring: "#A7F3D0" },
  { fg: "#6D28D9", bg: "#F5F3FF", ring: "#DDD6FE" },
  { fg: "#0E7490", bg: "#ECFEFF", ring: "#A5F3FC" },
];
const beatColor = (label = "") => {
  let hash = 0;
  for (let i = 0; i < label.length; i++) {
    hash = (hash << 5) - hash + label.charCodeAt(i);
    hash |= 0;
  }
  return BEAT_PALETTE[Math.abs(hash) % BEAT_PALETTE.length];
};
const categoryLink = (cat) => `/news?category=${encodeURIComponent(cat)}`;

/* ─── API helpers ──────────────────────────────────────── */
/* "@/utils/api" may export an axios instance or a base-URL string */
const isClient = typeof API?.get === "function";
const API_BASE = isClient
  ? API.defaults?.baseURL || ""
  : import.meta.env.VITE_API_URL || (typeof API === "string" && API) || "http://localhost:8000";

const api = isClient
  ? API
  : axios.create({ baseURL: API_BASE, headers: { "Content-Type": "application/json" } });

/* Attach the token once, without overriding a header set elsewhere */
api.interceptors?.request.use((config) => {
  const token = localStorage.getItem("accessToken");
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const getAvatarUrl = (path) => {
  if (!path) return undefined;
  if (/^(https?:|data:|blob:)/.test(path)) return path;
  const base = (typeof API === "string" ? API : API_BASE).replace(/\/+$/, "");
  return base ? `${base}/${path.replace(/^\/+/, "")}` : undefined;
};

const readRecent = () => {
  try {
    const list = JSON.parse(localStorage.getItem(RECENT_KEY));
    return Array.isArray(list) ? list.filter((x) => typeof x === "string").slice(0, 4) : [];
  } catch {
    return [];
  }
};

/* ─── Hook: trap focus in a dialog, restore it on close ── */
const useFocusTrap = (open, containerRef, initialRef) => {
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement;
    const timer = setTimeout(() => initialRef.current?.focus(), 60);

    const trap = (e) => {
      const root = containerRef.current;
      if (e.key !== "Tab" || !root) return;
      const items = [...root.querySelectorAll("a[href], button:not([disabled]), input")]
        .filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden");
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (!root.contains(document.activeElement)) {
        e.preventDefault(); first.focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    };

    document.addEventListener("keydown", trap);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", trap);
      if (opener instanceof HTMLElement && opener.isConnected) {
        opener.focus({ preventScroll: true });
      }
    };
  }, [open, containerRef, initialRef]);
};

const SocialLinks = ({ className }) =>
  SOCIALS.map(({ href, label, icon: Icon }) => {
    const external = href.startsWith("http");
    return (
      <a
        key={label}
        href={href}
        aria-label={label}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener noreferrer" : undefined}
        onClick={href === "#" ? (e) => e.preventDefault() : undefined}
        className={`grid place-items-center rounded-full border text-gray-600 transition-colors
                    hover:border-black hover:bg-black hover:text-white ${FOCUS_RING} ${className}`}
      >
        <Icon size={15} />
      </a>
    );
  });

const Navbar = () => {
  const { user, setUser } = getData();
  const navigate = useNavigate();
  const location = useLocation();

  /* ─── State ──────────────────────────────────────────── */
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileCatOpen, setMobileCatOpen] = useState(false);
  const [desktopCatOpen, setDesktopCatOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [recent, setRecent] = useState([]);
  const [activeIndex, setActiveIndex] = useState(-1);

  /* ─── Refs ───────────────────────────────────────────── */
  const sidebarRef = useRef(null);
  const closeButtonRef = useRef(null);
  const searchInputRef = useRef(null);
  const searchPanelRef = useRef(null);
  const catMenuRef = useRef(null);
  const catButtonRef = useRef(null);
  const progressRef = useRef(null);
  const touchStart = useRef(null);
  const categoryFetched = useRef(false);

  const userRole = user?.role || "user";
  const profileRoute = userRole === "admin" ? "/admin/profile" : "/profile";
  const activeCategory = new URLSearchParams(location.search).get("category");

  /* ─── Fetch categories (once) ────────────────────────── */
  useEffect(() => {
    if (categoryFetched.current) return;
    categoryFetched.current = true;

    (async () => {
      try {
        const res = await api.get("/api/posts", { params: { limit: 100, page: 1 } });
        const posts = res.data?.data;
        if (!Array.isArray(posts)) throw new Error("Unexpected posts response");
        setCategories([...new Set(
          posts.map((p) => p?.category).filter((c) => typeof c === "string" && c.trim())
        )]);
      } catch (error) {
        console.error("Failed to fetch categories:", error);
        setCategories(FALLBACK_CATEGORIES);
      } finally {
        setCategoriesLoading(false);
      }
    })();
  }, []);

  /* ─── Open / close ───────────────────────────────────── */
  const openSearch = useCallback(() => {
    setSidebarOpen(false);
    setDesktopCatOpen(false);
    setSearchQuery("");
    setActiveIndex(-1);
    setRecent(readRecent());
    setSearchOpen(true);
  }, []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);
  const closeSidebar = useCallback(() => {
    setSidebarOpen(false);
    setMobileCatOpen(false);
  }, []);

  useFocusTrap(sidebarOpen, sidebarRef, closeButtonRef);
  useFocusTrap(searchOpen, searchPanelRef, searchInputRef);

  /* ─── Close on route change ──────────────────────────── */
  useEffect(() => {
    closeSidebar();
    closeSearch();
    setDesktopCatOpen(false);
  }, [location.pathname, location.search, closeSidebar, closeSearch]);

  /* ─── Auto-close drawer if viewport grows to desktop ─── */
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = (e) => {
      if (e.matches) closeSidebar();
      else setDesktopCatOpen(false);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [closeSidebar]);

  /* ─── Outside click for desktop category menu ────────── */
  useEffect(() => {
    if (!desktopCatOpen) return;
    const onDown = (e) => {
      if (!catMenuRef.current?.contains(e.target)) setDesktopCatOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [desktopCatOpen]);

  /* ─── Keyboard: Esc, "/" and Ctrl/⌘+K ────────────────── */
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        if (catMenuRef.current?.contains(document.activeElement)) catButtonRef.current?.focus();
        closeSidebar();
        closeSearch();
        setDesktopCatOpen(false);
        return;
      }
      const el = document.activeElement;
      const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(el?.tagName) || el?.isContentEditable;
      const cmdK = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k";
      const slash = e.key === "/" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey;
      if ((cmdK || slash) && !searchOpen) {
        e.preventDefault();
        openSearch();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [searchOpen, openSearch, closeSearch, closeSidebar]);

  /* ─── Scroll state + reading progress ────────────────── */
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      /* two thresholds stop the header flickering while it shrinks */
      setIsScrolled((prev) => (prev ? y > 8 : y > 32));
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
      }
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [location.pathname]);

  /* ─── Body scroll lock ───────────────────────────────── */
  useEffect(() => {
    if (!sidebarOpen && !searchOpen) return;
    const { overflow, paddingRight } = document.body.style;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`;
    return () => {
      document.body.style.overflow = overflow;
      document.body.style.paddingRight = paddingRight;
    };
  }, [sidebarOpen, searchOpen]);

  /* ─── Search ─────────────────────────────────────────── */
  const options = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const history = q ? [] : recent.map((term) => ({
      type: "recent",
      label: term,
      link: `/news?search=${encodeURIComponent(term)}`,
    }));
    const beats = categories
      .filter((c) => c.toLowerCase().includes(q))
      .slice(0, 6)
      .map((c) => ({ type: "category", label: c, link: categoryLink(c) }));
    return [...history, ...beats];
  }, [categories, recent, searchQuery]);

  const saveRecent = (term) => {
    const next = [term, ...readRecent().filter((t) => t !== term)].slice(0, 4);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* storage unavailable */ }
  };

  const clearRecent = () => {
    try { localStorage.removeItem(RECENT_KEY); } catch { /* storage unavailable */ }
    setRecent([]);
    setActiveIndex(-1);
    searchInputRef.current?.focus();
  };

  const goTo = (link) => {
    closeSearch();
    navigate(link);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return searchInputRef.current?.focus();
    saveRecent(q);
    goTo(`/news?search=${encodeURIComponent(q)}`);
  };

  const onSearchKeyDown = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!options.length) return;
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActiveIndex((i) =>
        i < 0 && step < 0 ? options.length - 1 : (i + step + options.length) % options.length
      );
    } else if (e.key === "Enter" && options[activeIndex]) {
      e.preventDefault();
      goTo(options[activeIndex].link);
    }
  };

  /* ─── Swipe left to close the drawer ─────────────────── */
  const onTouchStart = (e) => {
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onTouchEnd = (e) => {
    if (!touchStart.current) return;
    const dx = e.changedTouches[0].clientX - touchStart.current.x;
    const dy = e.changedTouches[0].clientY - touchStart.current.y;
    if (dx < -75 && Math.abs(dx) > Math.abs(dy)) closeSidebar();
    touchStart.current = null;
  };

  /* ─── Auth helpers ───────────────────────────────────── */
  const initials =
    user?.fullname?.trim().split(/\s+/).map((n) => n[0]).join("").toUpperCase().slice(0, 2) ||
    user?.email?.[0]?.toUpperCase() ||
    "U";

  const logoutHandler = async () => {
    try {
      const res = await api.post("/user/logout", {});
      if (!res.data?.success) throw new Error(res.data?.message);
      setUser(null);
      localStorage.clear();
      toast.success(res.data.message || "Signed out");
      closeSidebar();
      navigate("/");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Logout failed");
    }
  };

  const isLinkActive = (link) =>
    link === "/"
      ? location.pathname === "/"
      : location.pathname === link || location.pathname.startsWith(`${link}/`);

  const iconButton = `grid h-9 w-9 shrink-0 place-items-center rounded-full text-gray-700 transition-colors
    hover:bg-gray-100 hover:text-black min-[400px]:h-10 min-[400px]:w-10 ${FOCUS_RING}`;

  const desktopLink = `group relative inline-flex items-center gap-1 whitespace-nowrap px-3.5 py-1.5
    text-[11px] font-semibold uppercase tracking-wider transition-colors
    min-[1920px]:px-5 min-[1920px]:py-2 min-[1920px]:text-sm
    min-[2560px]:px-6 min-[2560px]:text-base ${FOCUS_RING}`;

  const underline = (active) =>
    `absolute bottom-0 left-3.5 right-3.5 h-[2px] rounded-full transition-all duration-300 ${
      active ? "scale-x-100 bg-black" : "scale-x-0 bg-gray-300 group-hover:scale-x-100"
    }`;

  /* Portals keep overlays full-screen: the header's backdrop-blur
     would otherwise trap "fixed" children inside the header. */
  const searchDialog = searchOpen && createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center bg-black/40 p-3 backdrop-blur-sm sm:p-8"
      onMouseDown={(e) => e.target === e.currentTarget && closeSearch()}
      style={{ animation: "fnFade .18s ease-out" }}
    >
      <form
        ref={searchPanelRef}
        onSubmit={handleSearchSubmit}
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-2xl flex-col overflow-hidden border
                   border-gray-200 bg-white shadow-2xl sm:mt-[8vh] sm:max-h-[80dvh] min-[1920px]:max-w-3xl"
      >
        <div className="relative shrink-0 border-b border-gray-100">
          <FiSearch size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            ref={searchInputRef}
            type="text"
            enterKeyHint="search"
            autoComplete="off"
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setActiveIndex(-1); }}
            onKeyDown={onSearchKeyDown}
            placeholder="Search articles and topics…"
            aria-label="Search query"
            className="w-full bg-transparent py-4 pl-12 pr-24 text-base text-gray-900
                       placeholder:text-gray-400 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => { setSearchQuery(""); setActiveIndex(-1); searchInputRef.current?.focus(); }}
              aria-label="Clear search"
              className={`absolute right-14 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center
                          text-gray-400 hover:bg-gray-100 hover:text-black ${FOCUS_RING}`}
            >
              <FiX size={15} />
            </button>
          )}
          <button
            type="button"
            onClick={closeSearch}
            aria-label="Close search"
            className={`absolute right-3 top-1/2 -translate-y-1/2 border border-gray-200 bg-gray-50
                        px-1.5 py-1 font-mono text-[10px] text-gray-500 hover:text-black ${FOCUS_RING}`}
          >
            ESC
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
          {options.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-gray-400">
              {categoriesLoading ? "Loading topics…" : "No matching topics. Press Enter to search articles."}
            </p>
          ) : (
            <ul>
              {options.map((option, idx) => {
                const firstOfType = idx === 0 || options[idx - 1].type !== option.type;
                const active = idx === activeIndex;
                return (
                  <li key={`${option.type}-${option.label}`}>
                    {firstOfType && (
                      <div className="flex items-center justify-between px-3 pb-1 pt-2 text-[10px]
                                      font-bold uppercase tracking-widest text-gray-400">
                        <span>
                          {option.type === "recent" ? "Recent searches" : searchQuery ? "Matching beats" : "Popular beats"}
                        </span>
                        {option.type === "recent" && (
                          <button type="button" onClick={clearRecent} className={`uppercase hover:text-black ${FOCUS_RING}`}>
                            Clear
                          </button>
                        )}
                      </div>
                    )}
                    <button
                      type="button"
                      ref={active ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => goTo(option.link)}
                      className={`flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-sm
                                  ${FOCUS_RING} ${active ? "bg-gray-100 text-black" : "text-gray-700"}`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        {option.type === "recent" ? (
                          <FiClock size={13} className="shrink-0 text-gray-400" />
                        ) : (
                          <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: beatColor(option.label).fg }} />
                        )}
                        <span className="truncate">{option.label}</span>
                      </span>
                      <FiChevronRight size={14} className="shrink-0 text-gray-400" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-gray-100 bg-gray-50/60
                        px-4 py-2 text-[11px] text-gray-500 sm:justify-between">
          <span className="hidden sm:inline">↑ ↓ to navigate · Enter to search</span>
          <button
            type="submit"
            className={`inline-flex items-center gap-1.5 bg-black px-3 py-1.5 font-semibold text-white
                        hover:bg-gray-800 ${FOCUS_RING}`}
          >
            <FiSearch size={12} /> Search
          </button>
        </div>
      </form>
    </div>,
    document.body
  );

  const drawer = createPortal(
    <>
      <div
        onClick={closeSidebar}
        aria-hidden="true"
        className={`fixed inset-0 z-[60] bg-black/45 backdrop-blur-sm transition-all duration-300
                    motion-reduce:transition-none lg:hidden ${sidebarOpen ? "visible opacity-100" : "invisible opacity-0"}`}
      />
      {/* "invisible" also removes the closed drawer from tab order and screen readers */}
      <aside
        id="sidebar-drawer"
        ref={sidebarRef}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        className={`fixed left-0 top-0 z-[61] flex h-[100dvh] w-[min(360px,88vw)] flex-col overflow-y-auto
                    overscroll-contain bg-white shadow-2xl transition-all duration-300 ease-out
                    motion-reduce:transition-none lg:hidden
                    ${sidebarOpen ? "visible translate-x-0" : "invisible -translate-x-full"}`}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-gray-200 bg-gradient-to-r
                        from-gray-50 to-white px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-black text-white">
              <FiFeather size={16} />
            </div>
            <div>
              <p className="text-sm font-bold leading-tight text-gray-900">Menu</p>
              <p className="text-[10px] uppercase tracking-wider text-gray-400">Feathered News</p>
            </div>
          </div>
          <button ref={closeButtonRef} type="button" onClick={closeSidebar} aria-label="Close menu" className={iconButton}>
            <FiX size={20} />
          </button>
        </div>

        {user && (
          <div className="shrink-0 border-b border-gray-100 p-3">
            <Link to={profileRoute} onClick={closeSidebar}
              className={`group flex items-center gap-3 rounded-xl p-2 hover:bg-gray-50 ${FOCUS_RING}`}>
              <Avatar className="h-12 w-12">
                <AvatarImage src={getAvatarUrl(user.avatar)} alt="" />
                <AvatarFallback className="bg-gray-200 text-sm font-bold text-gray-700">{initials}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-gray-900">{user.fullname || "User"}</p>
                <p className="truncate text-xs text-gray-500">{user.email || ""}</p>
                {userRole === "admin" && (
                  <span className="mt-1 inline-block rounded bg-black px-2 py-0.5 text-[9px] font-bold uppercase text-white">
                    Admin
                  </span>
                )}
              </div>
              <FiChevronRight size={18} className="shrink-0 text-gray-400" />
            </Link>
          </div>
        )}

        <nav aria-label="Mobile" className="shrink-0 grow py-2">
          <ul>
            {NAV_ITEMS.map((item) => {
              const active = isLinkActive(item.link);
              return (
                <React.Fragment key={item.label}>
                  <li>
                    <Link
                      to={item.link}
                      aria-current={active ? "page" : undefined}
                      onClick={closeSidebar}
                      className={`flex items-center px-4 py-3 text-sm font-medium hover:bg-gray-50 ${FOCUS_RING}
                                  ${active ? "bg-gray-50 text-black" : "text-gray-700"}`}
                    >
                      <span className="flex-1">{item.label}</span>
                      {active && <span className="h-1.5 w-1.5 rounded-full bg-black" />}
                    </Link>
                  </li>

                  {/* Categories sit right after "Listen" */}
                  {item.label === "Listen" && (categoriesLoading || categories.length > 0) && (
                    <li className="border-y border-gray-100">
                      <button
                        type="button"
                        onClick={() => setMobileCatOpen((v) => !v)}
                        aria-expanded={mobileCatOpen}
                        className={`flex w-full items-center px-4 py-3 text-left text-sm font-medium text-gray-800
                                    hover:bg-gray-50 ${FOCUS_RING}`}
                      >
                        <span className="flex-1">Categories</span>
                        <FiChevronDown size={16} className={`text-gray-400 transition-transform ${mobileCatOpen ? "rotate-180" : ""}`} />
                      </button>
                      {mobileCatOpen && (
                        <ul className="bg-gray-50/80 py-1">
                          {categoriesLoading ? (
                            <li className="px-8 py-2.5 text-sm text-gray-400">Loading…</li>
                          ) : (
                            categories.map((cat) => (
                              <li key={cat}>
                                <Link to={categoryLink(cat)} onClick={closeSidebar}
                                  className={`flex items-center gap-2.5 px-8 py-2.5 text-sm text-gray-600
                                              hover:bg-gray-100 hover:text-black ${FOCUS_RING}`}>
                                  <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: beatColor(cat).fg }} />
                                  <span className="truncate">{cat}</span>
                                </Link>
                              </li>
                            ))
                          )}
                        </ul>
                      )}
                    </li>
                  )}
                </React.Fragment>
              );
            })}
          </ul>
        </nav>

        <div className="shrink-0 border-t border-gray-200 bg-gray-50/60 pb-[env(safe-area-inset-bottom)]">
          <div className="flex items-center justify-center gap-2.5 border-b border-gray-200 px-4 py-3">
            <SocialLinks className="h-9 w-9 border-gray-300" />
          </div>
          <div className="p-4">
            {user ? (
              <div className="flex flex-col gap-2">
                {userRole === "admin" && (
                  <Link to="/admin/dashboard" onClick={closeSidebar}
                    className={`flex items-center justify-center rounded-lg bg-gray-100 px-4 py-2.5 text-sm
                                font-medium text-gray-700 hover:bg-gray-200 ${FOCUS_RING}`}>
                    Admin Panel
                  </Link>
                )}
                <button type="button" onClick={logoutHandler}
                  className={`rounded-lg bg-red-50 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-100 ${FOCUS_RING}`}>
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Link to="/login" onClick={closeSidebar}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-lg bg-black px-3 py-2.5 text-sm
                              font-medium text-white hover:bg-gray-800 ${FOCUS_RING}`}>
                  <FiLogIn size={15} /> Log In
                </Link>
                <Link to="/signup" onClick={closeSidebar}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-lg bg-gray-100 px-3 py-2.5 text-sm
                              font-medium text-gray-700 hover:bg-gray-200 ${FOCUS_RING}`}>
                  <FiUser size={15} /> Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>,
    document.body
  );

  /* ─── Render ─────────────────────────────────────────── */
  return (
    <header
      className={`sticky top-0 z-50 w-full border-b transition-[background-color,border-color,box-shadow] duration-300 ${
        isScrolled
          ? "border-gray-200/80 bg-white/90 shadow-[0_2px_20px_-8px_rgba(0,0,0,0.12)] backdrop-blur-xl"
          : "border-transparent bg-white"
      }`}
    >
      <style>{`@keyframes fnFade { from { opacity: 0 } to { opacity: 1 } }`}</style>

      <div className="mx-auto w-full max-w-[1400px] px-2 sm:px-5 lg:px-8 min-[1920px]:max-w-[1760px] min-[2560px]:max-w-[2240px]">
        {/* ─── Top bar ─────────────────────────────────── */}
        <div
          className={`grid grid-cols-[1fr_auto_1fr] items-center gap-1 transition-[padding] duration-300 sm:gap-2 ${
            isScrolled ? "py-2" : "py-3 sm:py-4 min-[1920px]:py-6"
          }`}
        >
          <div className="flex items-center justify-start">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              aria-expanded={sidebarOpen}
              aria-controls="sidebar-drawer"
              className={`${iconButton} lg:hidden`}
            >
              <FiMenu size={21} />
            </button>
            <button type="button" onClick={openSearch} aria-label="Search" className={`${iconButton} lg:hidden`}>
              <FiSearch size={19} />
            </button>
            <button
              type="button"
              onClick={openSearch}
              className={`hidden items-center gap-2 border border-gray-200 bg-gray-50/60 px-3.5 py-2 text-xs
                          text-gray-500 transition-colors hover:border-gray-300 hover:bg-white lg:flex
                          min-[1920px]:px-5 min-[1920px]:py-2.5 min-[1920px]:text-sm ${FOCUS_RING}`}
            >
              <FiSearch size={15} />
              <span>Search…</span>
              <kbd className="ml-4 border border-gray-200 bg-white px-1.5 font-mono text-[10px]">/</kbd>
            </button>
          </div>

          <Link
            to="/"
            aria-label="Feathered News — Home"
            className={`min-w-0 justify-self-center rounded text-center transition-opacity hover:opacity-80 ${FOCUS_RING}`}
          >
            <span className="flex items-center justify-center gap-1 sm:gap-2">
              <FiFeather className="h-[clamp(16px,4.5vw,30px)] w-[clamp(16px,4.5vw,30px)] shrink-0 text-black
                                    min-[1920px]:h-10 min-[1920px]:w-10" />
              <span className="whitespace-nowrap text-[clamp(0.82rem,4.1vw,1.75rem)] font-black leading-none
                               tracking-tight min-[1920px]:text-[2.25rem] min-[2560px]:text-[2.75rem]">
                <span className="font-mono font-light text-gray-800">FEATHERED</span>
                <span className="font-extrabold text-black">NEWS</span>
              </span>
            </span>
            <span className="mt-1 block whitespace-nowrap text-[8px] font-light uppercase tracking-[0.25em]
                             text-gray-400 sm:text-[10px] sm:tracking-[0.4em] min-[1920px]:text-xs">
              Stories That Soar
            </span>
          </Link>

          <div className="flex items-center justify-end gap-1.5 sm:gap-2">
            <div className="hidden items-center gap-1.5 xl:flex">
              <SocialLinks className="h-9 w-9 border-gray-200 min-[1920px]:h-11 min-[1920px]:w-11" />
            </div>

            {user ? (
              <Link to={profileRoute} aria-label="Your profile"
                className={`group flex items-center gap-2 rounded-full p-0.5 hover:bg-gray-100 xl:pr-2.5 ${FOCUS_RING}`}>
                <Avatar className="h-8 w-8 min-[400px]:h-9 min-[400px]:w-9">
                  <AvatarImage src={getAvatarUrl(user.avatar)} alt="" />
                  <AvatarFallback className="bg-gray-200 text-xs font-bold text-gray-700">{initials}</AvatarFallback>
                </Avatar>
                <span className="hidden min-w-0 flex-col leading-tight xl:flex">
                  <span className="max-w-[110px] truncate text-xs font-semibold text-gray-900">
                    {user.fullname || "Account"}
                  </span>
                  {userRole === "admin" && (
                    <span className="text-[10px] font-bold uppercase tracking-wide text-purple-600">Admin</span>
                  )}
                </span>
              </Link>
            ) : (
              <Link to="/login" aria-label="Log in" title="Log in" className={iconButton}>
                <User size={21} strokeWidth={1.75} />
              </Link>
            )}
          </div>
        </div>

        {/* ─── Desktop navigation ──────────────────────── */}
        <nav aria-label="Primary" className="relative hidden lg:block">
          <ul className="flex items-center justify-center gap-1 pb-2 min-[1920px]:pb-3">
            {NAV_ITEMS.map((item) => {
              const active = isLinkActive(item.link);
              return (
                <li key={item.label}>
                  <Link to={item.link} aria-current={active ? "page" : undefined}
                    className={`${desktopLink} ${active ? "text-black" : "text-gray-600 hover:text-black"}`}>
                    {item.label}
                    <span className={underline(active)} />
                  </Link>
                </li>
              );
            })}

            {/* not "relative": the panel centres on the whole nav so it never runs off-screen */}
            <li
              ref={catMenuRef}
              onBlur={(e) => {
                if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setDesktopCatOpen(false);
              }}
            >
              <button
                ref={catButtonRef}
                type="button"
                onClick={() => setDesktopCatOpen((v) => !v)}
                aria-expanded={desktopCatOpen}
                aria-controls="category-panel"
                className={`${desktopLink} ${desktopCatOpen || activeCategory ? "text-black" : "text-gray-600 hover:text-black"}`}
              >
                Categories
                <FiChevronDown size={13} className={`transition-transform duration-300 ${desktopCatOpen ? "rotate-180" : ""}`} />
                <span className={underline(desktopCatOpen || Boolean(activeCategory))} />
              </button>

              <div
                id="category-panel"
                className={`absolute left-1/2 top-full z-50 max-h-[60dvh] w-[min(680px,100%)] -translate-x-1/2
                            overflow-y-auto rounded-2xl border border-gray-200 bg-white p-4 shadow-2xl
                            transition-all duration-200 motion-reduce:transition-none
                            min-[1920px]:w-[880px] ${desktopCatOpen ? "visible opacity-100" : "invisible opacity-0"}`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Browse beats</p>
                  <Link to="/news" onClick={() => setDesktopCatOpen(false)}
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:underline ${FOCUS_RING}`}>
                    All news <FiArrowUpRight size={12} />
                  </Link>
                </div>
                <div className="grid grid-cols-3 gap-2 min-[1920px]:grid-cols-4">
                  {categoriesLoading
                    ? Array.from({ length: 6 }, (_, i) => (
                        <div key={i} className="h-10 animate-pulse rounded-lg bg-gray-100" />
                      ))
                    : categories.map((cat) => {
                        const c = beatColor(cat);
                        return (
                          <Link key={cat} to={categoryLink(cat)} onClick={() => setDesktopCatOpen(false)}
                            aria-current={activeCategory === cat ? "page" : undefined}
                            className={`group flex items-center justify-between gap-2 rounded-lg border px-3 py-2
                                        text-sm font-medium transition-shadow hover:shadow-md ${FOCUS_RING}`}
                            style={{ background: c.bg, color: c.fg, borderColor: activeCategory === cat ? c.fg : c.ring }}>
                            <span className="truncate">{cat}</span>
                            <FiArrowUpRight size={14} className="shrink-0 opacity-0 group-hover:opacity-100" />
                          </Link>
                        );
                      })}
                </div>
                {!categoriesLoading && categories.length === 0 && (
                  <p className="py-4 text-center text-sm text-gray-400">No categories yet</p>
                )}
              </div>
            </li>
          </ul>
        </nav>
      </div>

      <div ref={progressRef} aria-hidden="true"
        className="absolute bottom-0 left-0 h-[2px] w-full origin-left bg-red-600"
        style={{ transform: "scaleX(0)" }} />

      {searchDialog}
      {drawer}
    </header>
  );
};

export default Navbar;








// import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
// import { Link, useNavigate, useLocation } from "react-router-dom";
// import {
//   FiSearch,
//   FiMenu,
//   FiChevronDown,
//   FiX,
//   FiUser,
//   FiFeather,
//   FiLogIn,
//   FiChevronRight,
// } from "react-icons/fi";
// import { FaFacebookF, FaInstagram, FaYoutube } from "react-icons/fa";
// import { FaXTwitter } from "react-icons/fa6";
// import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
// import { getData } from "@/context/userContext";
// import axios from "axios";
// import { toast } from "sonner";
// import API from "@/utils/api";
// import { User } from "lucide-react";

// // ─── Editorial "beat" palette ─────────────────────────────
// const BEAT_PALETTE = [
//   { fg: "#B91C1C", bg: "#FEF2F2" },
//   { fg: "#1D4ED8", bg: "#EFF6FF" },
//   { fg: "#B45309", bg: "#FFFBEB" },
//   { fg: "#047857", bg: "#ECFDF5" },
//   { fg: "#6D28D9", bg: "#F5F3FF" },
//   { fg: "#0E7490", bg: "#ECFEFF" },
// ];
// const beatColor = (label = "") => {
//   let hash = 0;
//   for (let i = 0; i < label.length; i++) {
//     hash = (hash << 5) - hash + label.charCodeAt(i);
//     hash |= 0;
//   }
//   return BEAT_PALETTE[Math.abs(hash) % BEAT_PALETTE.length];
// };

// // ─── Helpers ──────────────────────────────────────────────
// const getAvatarUrl = (avatarPath) => {
//   if (!avatarPath) return null;
//   if (/^https?:\/\//.test(avatarPath)) return avatarPath;
//   const base = typeof API === "string" ? API.replace(/\/+$/, "") : "";
//   return base ? `${base}/${avatarPath.replace(/^\/+/, "")}` : null;
// };

// const getApiInstance = () => {
//   let instance;
//   if (API && typeof API.get === "function") {
//     instance = API;
//   } else {
//     instance = axios.create({
//       baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000",
//       headers: { "Content-Type": "application/json" },
//     });
//   }
//   instance.interceptors.request.use(
//     (config) => {
//       const token = localStorage.getItem("accessToken");
//       if (token) config.headers.Authorization = `Bearer ${token}`;
//       return config;
//     },
//     (error) => Promise.reject(error)
//   );
//   return instance;
// };

// const api = getApiInstance();

// const PillSkeleton = ({ w = "w-16" }) => (
//   <div className={`h-6 ${w} shrink-0 rounded-full bg-gray-100 animate-pulse`} />
// );

// const Navbar = () => {
//   const { user, setUser } = getData();
//   const navigate = useNavigate();
//   const location = useLocation();

//   // ─── State ──────────────────────────────────────────────
//   const [sidebarOpen, setSidebarOpen] = useState(false);
//   const [searchOpen, setSearchOpen] = useState(false);
//   const [searchQuery, setSearchQuery] = useState("");
//   const [mobileOpenDropdown, setMobileOpenDropdown] = useState(null);
//   const [isScrolled, setIsScrolled] = useState(false);
//   const [categories, setCategories] = useState([]);
//   const [categoriesLoading, setCategoriesLoading] = useState(true);

//   // ─── Refs ──────────────────────────────────────────────
//   const sidebarRef = useRef(null);
//   const menuButtonRef = useRef(null);
//   const closeButtonRef = useRef(null);
//   const searchInputRef = useRef(null);
//   const touchStartX = useRef(0);
//   const touchEndX = useRef(0);
//   const categoryFetched = useRef(false);

//   const accessToken = localStorage.getItem("accessToken");
//   const userRole = user?.role || "user";

//   // ─── Fetch categories (once) ──────────────────────────
//   useEffect(() => {
//     if (categoryFetched.current) return;
//     categoryFetched.current = true;

//     const fetchCategories = async () => {
//       try {
//         setCategoriesLoading(true);
//         const res = await api.get("/api/posts", { params: { limit: 100, page: 1 } });
//         const posts = res.data.data || [];
//         const unique = [...new Set(posts.map((p) => p.category).filter(Boolean))];
//         setCategories(unique);
//       } catch (error) {
//         console.error("Failed to fetch categories:", error);
//         setCategories(["Travel", "Food", "Lifestyle", "News", "Business", "Fashion"]);
//       } finally {
//         setCategoriesLoading(false);
//       }
//     };
//     fetchCategories();
//   }, []);

//   // ─── Memoized nav items ──────────────────────────────
//   // Primary + secondary merged into a single centered list.
//   // The "Categories" item has been removed from desktop nav.
//   const navItems = useMemo(() => {
//     return [
//       { label: "Home", link: "/" },
//       { label: "News", link: "/news" },
//       { label: "Listen", link: "/audio" },
//       { label: "Advertise", link: "/advertise" },
//       { label: "About", link: "/about" },
//       { label: "Contact", link: "/contact" },
//       { label: "Privacy", link: "/privacy" },
//     ];
//   }, []);

//   // Keep a separate list for the mobile sidebar where the
//   // Categories sub-dropdown is still useful.
//   const mobileNavItems = useMemo(() => {
//     return [
//       { label: "Home", link: "/" },
//       { label: "News", link: "/news" },
//       { label: "Listen", link: "/audio" },
//       {
//         label: "Categories",
//         sub: categories.map((cat) => ({
//           label: cat,
//           link: `/news?category=${encodeURIComponent(cat)}`,
//         })),
//       },
//       { label: "Advertise", link: "/advertise" },
//       { label: "Privacy", link: "/privacy" },
//       { label: "Contact", link: "/contact" },
//       { label: "About", link: "/about" },
//     ].filter((item) => item.sub?.length > 0 || item.link);
//   }, [categories]);

//   // ─── Close sidebar on route change ──────────────
//   useEffect(() => {
//     setSidebarOpen(false);
//     setMobileOpenDropdown(null);
//   }, [location.pathname, location.search]);

//   // ─── Outside click for sidebar ───────────────────────
//   useEffect(() => {
//     const handleClickOutside = (e) => {
//       if (
//         sidebarOpen &&
//         sidebarRef.current &&
//         !sidebarRef.current.contains(e.target) &&
//         !menuButtonRef.current?.contains(e.target)
//       ) {
//         setSidebarOpen(false);
//       }
//     };
//     document.addEventListener("mousedown", handleClickOutside);
//     return () => document.removeEventListener("mousedown", handleClickOutside);
//   }, [sidebarOpen]);

//   // ─── ESC to close everything ────────────────────────
//   useEffect(() => {
//     const handleEscape = (e) => {
//       if (e.key === "Escape") {
//         setSidebarOpen(false);
//         setMobileOpenDropdown(null);
//         setSearchOpen(false);
//       }
//     };
//     document.addEventListener("keydown", handleEscape);
//     return () => document.removeEventListener("keydown", handleEscape);
//   }, []);

//   // ─── "/" keyboard shortcut opens search ──────────────
//   useEffect(() => {
//     const handleShortcut = (e) => {
//       const tag = document.activeElement?.tagName;
//       const isTyping = tag === "INPUT" || tag === "TEXTAREA" || document.activeElement?.isContentEditable;
//       if (e.key === "/" && !isTyping) {
//         e.preventDefault();
//         setSearchOpen(true);
//       }
//     };
//     document.addEventListener("keydown", handleShortcut);
//     return () => document.removeEventListener("keydown", handleShortcut);
//   }, []);

//   // ─── Focus trap for sidebar ──────────────────────────
//   useEffect(() => {
//     if (!sidebarOpen) return;
//     closeButtonRef.current?.focus();

//     const handleTab = (e) => {
//       if (e.key !== "Tab" || !sidebarRef.current) return;
//       const focusable = sidebarRef.current.querySelectorAll(
//         'a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])'
//       );
//       if (focusable.length === 0) return;
//       const first = focusable[0];
//       const last = focusable[focusable.length - 1];

//       if (e.shiftKey && document.activeElement === first) {
//         e.preventDefault();
//         last.focus();
//       } else if (!e.shiftKey && document.activeElement === last) {
//         e.preventDefault();
//         first.focus();
//       }
//     };
//     document.addEventListener("keydown", handleTab);
//     return () => document.removeEventListener("keydown", handleTab);
//   }, [sidebarOpen]);

//   // ─── Auto‑focus search input ────────────────────────
//   useEffect(() => {
//     if (searchOpen && searchInputRef.current) {
//       searchInputRef.current.focus();
//     }
//   }, [searchOpen]);

//   // ─── Scroll shadow + compact mode ───────────────────
//   useEffect(() => {
//     const handleScroll = () => setIsScrolled(window.scrollY > 10);
//     window.addEventListener("scroll", handleScroll, { passive: true });
//     return () => window.removeEventListener("scroll", handleScroll);
//   }, []);

//   // ─── Lock body scroll when sidebar open ──────────────
//   useEffect(() => {
//     if (sidebarOpen) {
//       document.body.style.overflow = "hidden";
//       document.body.style.position = "fixed";
//       document.body.style.width = "100%";
//     } else {
//       document.body.style.overflow = "";
//       document.body.style.position = "";
//       document.body.style.width = "";
//     }
//     return () => {
//       document.body.style.overflow = "";
//       document.body.style.position = "";
//       document.body.style.width = "";
//     };
//   }, [sidebarOpen]);

//   // ─── Handlers ──────────────────────────────────────────
//   const toggleSidebar = useCallback(() => {
//     setSidebarOpen((prev) => !prev);
//     setMobileOpenDropdown(null);
//   }, []);

//   const toggleMobileDropdown = useCallback((label) => {
//     setMobileOpenDropdown((prev) => (prev === label ? null : label));
//   }, []);

//   const closeSidebar = useCallback(() => {
//     setSidebarOpen(false);
//     setMobileOpenDropdown(null);
//   }, []);

//   const handleSearchSubmit = useCallback(
//     (e) => {
//       e.preventDefault();
//       const query = searchQuery.trim();
//       if (query) {
//         navigate(`/news?search=${encodeURIComponent(query)}`);
//         setSearchOpen(false);
//         setSearchQuery("");
//       }
//     },
//     [searchQuery, navigate]
//   );

//   // ─── Touch swipe to close sidebar ────────────────────
//   const handleTouchStart = (e) => {
//     touchStartX.current = e.touches[0].clientX;
//     touchEndX.current = e.touches[0].clientX;
//   };
//   const handleTouchMove = (e) => {
//     touchEndX.current = e.touches[0].clientX;
//   };
//   const handleTouchEnd = () => {
//     if (touchStartX.current - touchEndX.current > 75) {
//       closeSidebar();
//     }
//     touchStartX.current = 0;
//     touchEndX.current = 0;
//   };

//   // ─── Auth helpers ──────────────────────────────────
//   const getUserInitials = () => {
//     if (user?.fullname) {
//       const parts = user.fullname.split(" ");
//       return parts.map((n) => n[0]).join("").toUpperCase().slice(0, 2);
//     }
//     if (user?.email) return user.email[0].toUpperCase();
//     return "U";
//   };

//   const getRoleBadge = () => (userRole === "admin" ? "A" : null);
//   const profileRoute = userRole === "admin" ? "/admin/profile" : "/profile";

//   const logoutHandler = useCallback(async () => {
//     try {
//       const res = await api.post("/user/logout", {}, { headers: { Authorization: `Bearer ${accessToken}` } });
//       if (res.data.success) {
//         setUser(null);
//         toast.success(res.data.message);
//         localStorage.clear();
//         navigate("/");
//         closeSidebar();
//       }
//     } catch {
//       toast.error("Logout failed");
//     }
//   }, [accessToken, setUser, navigate, closeSidebar]);

//   const isLinkActive = (link) => location.pathname === link;

//   // ─── Render ──────────────────────────────────────────
//   return (
//     <header
//       className={`w-full bg-white sticky top-0 z-50 transition-shadow duration-300 ease-in-out ${
//         isScrolled ? "shadow-sm" : ""
//       }`}
//     >
//       <style>{`
//         @keyframes fadeInRight {
//           from { opacity: 0; transform: translateX(8px); }
//           to { opacity: 1; transform: translateX(0); }
//         }
//         @media (prefers-reduced-motion: reduce) {
//           *, *::before, *::after {
//             animation-duration: 0.001ms !important;
//             transition-duration: 0.001ms !important;
//           }
//         }
//       `}</style>
//       <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
//         {/* ─── Top Header ──────────────────────────────────── */}
//         <div
//           className={`relative flex items-center justify-between transition-[padding] duration-300 ease-in-out ${
//             isScrolled ? "py-2.5 sm:py-3" : "py-3 sm:py-4 md:py-5 lg:py-4 xl:py-5"
//           }`}
//         >
//           {/* Left: Hamburger + Search */}
//           <div className="flex items-center gap-3 sm:gap-4 text-gray-700">
//             <button
//               ref={menuButtonRef}
//               onClick={toggleSidebar}
//               className="hover:text-black rounded-full p-1 transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
//               aria-label={sidebarOpen ? "Close menu" : "Open menu"}
//               aria-expanded={sidebarOpen}
//               aria-controls="sidebar-drawer"
//             >
//               <span className="inline-flex transition-transform duration-200 ease-in-out">
//                 {sidebarOpen ? <FiX size={22} /> : <FiMenu size={22} />}
//               </span>
//             </button>
//             <button
//               onClick={() => setSearchOpen((v) => !v)}
//               className="hover:text-black rounded-full p-1 transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
//               aria-label="Toggle search"
//               aria-expanded={searchOpen}
//               title="Search (press /)"
//             >
//               <FiSearch size={18} className="sm:size-5 mb-1" />
//             </button>
//           </div>

//           {/* ─── Logo ────────────────────────────────── */}
//           <Link
//             to="/"
//             className="absolute left-1/2 -translate-x-1/2 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black rounded transition-opacity duration-200 ease-in-out hover:opacity-80"
//           >
//             <div className="flex items-center justify-center gap-1 sm:gap-2 md:gap-3">
//               <FiFeather
//                 className="text-black shrink-0"
//                 style={{ width: "clamp(20px, 3vw, 32px)", height: "clamp(20px, 3vw, 32px)" }}
//               />
//               <h1
//                 className="font-black tracking-tight leading-none"
//                 style={{ fontSize: "clamp(1.25rem, 2.6vw, 2rem)" }}
//               >
//                 <span className="font-light text-gray-800">𝙵𝙴𝙰𝚃𝙷𝙴𝚁𝙴𝙳</span>
//                 <span className="font-extrabold text-black">NEWS</span>
//               </h1>
//             </div>
//             <p className="tracking-[4px] sm:tracking-[6px] md:tracking-[8px] uppercase text-[10px] sm:text-[11px] md:text-[12px] mt-1 sm:mt-2 text-gray-400 font-light">
//               Stories That Soar
//             </p>
//           </Link>

//           {/* Right: Social + Auth */}
//           <div className="flex items-center gap-4 lg:gap-5">
//             <div className="hidden lg:flex items-center gap-2.5 text-gray-600">
//               <a
//                 href="#"
//                 aria-label="Facebook"
//                 className="flex items-center justify-center w-9 h-9 rounded-full border border-gray-300 hover:bg-black hover:text-white hover:border-black transition-all duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
//               >
//                 <FaFacebookF size={16} />
//               </a>
//               <a
//                 href="https://x.com/feathered_pen"
//                 aria-label="Twitter"
//                 className="flex items-center justify-center w-9 h-9 rounded-full border border-gray-300 hover:bg-black hover:text-white hover:border-black transition-all duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
//               >
//                 <FaXTwitter size={16} />
//               </a>
//               <a
//                 href="#"
//                 aria-label="Instagram"
//                 className="flex items-center justify-center w-9 h-9 rounded-full border border-gray-300 hover:bg-black hover:text-white hover:border-black transition-all duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
//               >
//                 <FaInstagram size={16} />
//               </a>
//               <a
//                 href="https://youtube.com/@featheredpen1?si=AXxxHTs8adUmQQlo"
//                 aria-label="YouTube"
//                 className="flex items-center justify-center w-9 h-9 rounded-full border border-gray-300 hover:bg-black hover:text-white hover:border-black transition-all duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
//               >
//                 <FaYoutube size={16} />
//               </a>
//             </div>

//             {/* Auth */}
//             {user ? (
//               <div className="flex items-center gap-3">
//                 <Link
//                   to={profileRoute}
//                   className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-full hover:bg-gray-100 group transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
//                 >
//                   <div className="relative">
//                     <Avatar className="h-8 w-8 transition-transform duration-200 ease-in-out group-hover:scale-105">
//                       <AvatarImage src={getAvatarUrl(user?.avatar)} />
//                       <AvatarFallback className="bg-gray-200 text-gray-700 text-xs font-bold">
//                         {getUserInitials()}
//                         {getRoleBadge() && (
//                           <span className="ml-0.5 text-[8px]">{getRoleBadge()}</span>
//                         )}
//                       </AvatarFallback>
//                     </Avatar>
//                   </div>
//                 </Link>
//               </div>
//             ) : (
//               <div className="flex items-center gap-2">
//                 <Link
//                   to="/login"
//                   className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full text-gray-600 hover:text-black transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
//                   aria-label="Log in"
//                 >
//                   <User size={20} className="sm:size-[22px]" />
//                 </Link>
//               </div>
//             )}
//           </div>
//         </div>

//         {/* ─── DESKTOP PRIMARY NAV (centered) ──── */}
//         <nav
//           aria-label="Primary"
//           className="hidden lg:block relative border-t border-gray-200"
//         >
//           <ul className="flex items-center justify-center gap-1 py-2.5">
//             {navItems.map((item) => (
//               <li key={item.label}>
//                 <Link
//                   to={item.link}
//                   aria-current={isLinkActive(item.link) ? "page" : undefined}
//                   className={`px-3 py-1.5 text-xs font-semibold uppercase tracking-wide rounded-full transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 ${
//                     isLinkActive(item.link)
//                       ? "bg-black text-white"
//                       : "text-gray-600 hover:bg-gray-100 hover:text-black"
//                   }`}
//                 >
//                   {item.label}
//                 </Link>
//               </li>
//             ))}
//           </ul>
//         </nav>
//       </div>

//       {/* ─── Search Bar ────────────────────────────────────── */}
//       <div
//         className={`overflow-hidden transition-[max-height,opacity] duration-300 ease-in-out ${
//           searchOpen ? "max-h-32 opacity-100 border-t border-gray-200" : "max-h-0 opacity-0"
//         }`}
//       >
//         <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
//           <form onSubmit={handleSearchSubmit} className="relative">
//             <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
//             <input
//               ref={searchInputRef}
//               type="text"
//               value={searchQuery}
//               onChange={(e) => setSearchQuery(e.target.value)}
//               placeholder="Search articles, topics, or keywords..."
//               className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-md transition-colors duration-200 ease-in-out focus:border-black focus:outline-none"
//               aria-label="Search"
//             />
//             {searchQuery && (
//               <button
//                 type="button"
//                 onClick={() => {
//                   setSearchQuery("");
//                   searchInputRef.current?.focus();
//                 }}
//                 aria-label="Clear search"
//                 className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-black transition-colors"
//               >
//                 <FiX size={16} />
//               </button>
//             )}
//           </form>
//           {!searchQuery && categories.length > 0 && (
//             <div className="flex flex-wrap items-center gap-2 mt-2.5">
//               <span className="text-[10px] uppercase tracking-wider text-gray-400 font-semibold">
//                 Popular:
//               </span>
//               {categories.slice(0, 5).map((cat) => (
//                 <button
//                   key={cat}
//                   type="button"
//                   onClick={() => {
//                     navigate(`/news?category=${encodeURIComponent(cat)}`);
//                     setSearchOpen(false);
//                   }}
//                   className="text-xs text-gray-600 hover:text-red-500 transition-colors underline decoration-gray-300 underline-offset-2"
//                 >
//                   {cat}
//                 </button>
//               ))}
//             </div>
//           )}
//         </div>
//       </div>

//       {/* ─── Sidebar (Drawer) ──────────────────────────────── */}
//       <div
//         className={`fixed inset-0 bg-black/40 backdrop-blur-sm z-40 transition-opacity duration-300 ease-in-out ${
//           sidebarOpen ? "opacity-100 block" : "opacity-0 hidden"
//         }`}
//         onClick={closeSidebar}
//         aria-hidden="true"
//       />

//       <div
//         id="sidebar-drawer"
//         ref={sidebarRef}
//         onTouchStart={handleTouchStart}
//         onTouchMove={handleTouchMove}
//         onTouchEnd={handleTouchEnd}
//         className={`fixed top-0 right-0 h-full w-[280px] sm:w-[320px] max-w-[85vw] bg-white z-50 transition-transform duration-300 ease-in-out will-change-transform ${
//           sidebarOpen ? "translate-x-0" : "translate-x-full"
//         }`}
//         role="dialog"
//         aria-modal="true"
//         aria-label="Navigation menu"
//         aria-hidden={!sidebarOpen}
//       >
//         <div className="flex flex-col h-full">
//           {/* Header */}
//           <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gray-50/50">
//             <div className="flex items-center gap-2">
//               <FiFeather className="text-xl text-black" />
//               <span className="font-bold text-sm">Menu</span>
//             </div>
//             <button
//               ref={closeButtonRef}
//               onClick={closeSidebar}
//               className="p-2 hover:bg-gray-200 rounded-full transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
//               aria-label="Close menu"
//             >
//               <FiX size={24} />
//             </button>
//           </div>

//           {/* User Profile */}
//           {user && (
//             <div className="p-4 bg-gradient-to-r from-gray-50 to-white">
//               <Link
//                 to={profileRoute}
//                 onClick={closeSidebar}
//                 className="flex items-center gap-3 group"
//               >
//                 <Avatar className="h-12 w-12 transition-transform duration-200 ease-in-out group-hover:scale-105">
//                   <AvatarImage src={getAvatarUrl(user?.avatar)} />
//                   <AvatarFallback className="bg-gray-200 text-gray-700 text-sm font-bold">
//                     {getUserInitials()}
//                   </AvatarFallback>
//                 </Avatar>
//                 <div className="flex-1 min-w-0">
//                   <p className="text-sm font-semibold text-gray-900 truncate">
//                     {user?.fullname || "User"}
//                   </p>
//                   <p className="text-xs text-gray-500 truncate">{user?.email || ""}</p>
//                   {userRole === "admin" && (
//                     <span className="inline-block mt-0.5 text-[9px] font-bold uppercase bg-black text-white px-2 py-0.5 rounded">
//                       Admin
//                     </span>
//                   )}
//                 </div>
//                 <FiChevronRight className="text-gray-400 group-hover:text-black transition-all duration-200 ease-in-out group-hover:translate-x-0.5" size={18} />
//               </Link>
//             </div>
//           )}

//           {/* Navigation Links (mobile) */}
//           <nav className="flex-1 overflow-y-auto py-2">
//             <ul className="space-y-0.5">
//               {mobileNavItems.map((item) => {
//                 const subItems = item.sub || [];
//                 const hasSub = subItems.length > 0;
//                 const isActive = location.pathname === item.link;

//                 if (hasSub) {
//                   const isOpen = mobileOpenDropdown === item.label;
//                   return (
//                     <li key={item.label} className="border-b border-gray-100 last:border-0">
//                       <button
//                         onClick={() => toggleMobileDropdown(item.label)}
//                         className={`flex items-center w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors duration-200 ease-in-out ${
//                           isActive ? "bg-gray-50" : ""
//                         }`}
//                         aria-expanded={isOpen}
//                       >
//                         <span className="flex-1 font-medium text-gray-700">{item.label}</span>
//                         <FiChevronDown
//                           className={`transform transition-transform duration-300 ease-in-out ${
//                             isOpen ? "rotate-180" : ""
//                           } text-gray-400`}
//                           size={16}
//                         />
//                       </button>
//                       <div
//                         className={`overflow-hidden transition-[max-height] duration-300 ease-in-out ${
//                           isOpen ? "max-h-[500px]" : "max-h-0"
//                         }`}
//                       >
//                         <ul className="bg-gray-50/80 py-1">
//                           {categoriesLoading ? (
//                             <li className="px-8 py-2.5 flex gap-2">
//                               <PillSkeleton w="w-16" />
//                               <PillSkeleton w="w-20" />
//                             </li>
//                           ) : (
//                             subItems.map((sub) => (
//                               <li key={sub.label}>
//                                 <Link
//                                   to={sub.link}
//                                   className="block px-8 py-2.5 text-sm text-gray-600 hover:bg-gray-100 hover:text-black transition-colors duration-200 ease-in-out"
//                                   onClick={closeSidebar}
//                                 >
//                                   {sub.label}
//                                 </Link>
//                               </li>
//                             ))
//                           )}
//                         </ul>
//                       </div>
//                     </li>
//                   );
//                 }

//                 return (
//                   <li key={item.label}>
//                     <Link
//                       to={item.link}
//                       aria-current={isActive ? "page" : undefined}
//                       className={`flex items-center px-4 py-3 hover:bg-gray-50 transition-colors duration-200 ease-in-out ${
//                         isActive ? "bg-gray-50 text-black" : "text-gray-700"
//                       }`}
//                       onClick={closeSidebar}
//                     >
//                       <span className="font-medium">{item.label}</span>
//                       {isActive && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-black" />}
//                     </Link>
//                   </li>
//                 );
//               })}
//             </ul>
//           </nav>

//           {/* Footer */}
//           <div className="border-t border-gray-200 bg-gray-50/50">
//             <div className="flex justify-center gap-2.5 py-4 px-4 border-b border-gray-200">
//               <a
//                 href="#"
//                 aria-label="Facebook"
//                 className="flex items-center justify-center w-9 h-9 rounded-full border border-gray-300 hover:bg-black hover:text-white hover:border-black text-gray-600 transition-all duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
//               >
//                 <FaFacebookF size={16} />
//               </a>
//               <a
//                 href="https://x.com/feathered_pen"
//                 aria-label="Twitter"
//                 className="flex items-center justify-center w-9 h-9 rounded-full border border-gray-300 hover:bg-black hover:text-white hover:border-black text-gray-600 transition-all duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
//               >
//                 <FaXTwitter size={16} />
//               </a>
//               <a
//                 href="#"
//                 aria-label="Instagram"
//                 className="flex items-center justify-center w-9 h-9 rounded-full border border-gray-300 hover:bg-black hover:text-white hover:border-black text-gray-600 transition-all duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
//               >
//                 <FaInstagram size={16} />
//               </a>
//               <a
//                 href="https://youtube.com/@featheredpen1?si=AXxxHTs8adUmQQlo"
//                 aria-label="YouTube"
//                 className="flex items-center justify-center w-9 h-9 rounded-full border border-gray-300 hover:bg-black hover:text-white hover:border-black text-gray-600 transition-all duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
//               >
//                 <FaYoutube size={16} />
//               </a>
//             </div>
//             <div className="p-4">
//               {user ? (
//                 <div className="flex flex-col gap-2">
//                   {userRole === "admin" && (
//                     <Link
//                       to="/admin/dashboard"
//                       className="flex items-center justify-center px-4 py-2.5 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium text-gray-700 transition-colors duration-200 ease-in-out"
//                       onClick={closeSidebar}
//                     >
//                       Admin Panel
//                     </Link>
//                   )}
//                   <button
//                     onClick={logoutHandler}
//                     className="flex items-center justify-center px-4 py-2.5 bg-red-50 hover:bg-red-100 rounded-lg text-sm font-medium text-red-600 hover:text-red-700 transition-colors duration-200 ease-in-out"
//                   >
//                     Sign Out
//                   </button>
//                 </div>
//               ) : (
//                 <div className="flex gap-2">
//                   <Link
//                     to="/login"
//                     className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-black text-white rounded-lg text-sm font-medium hover:bg-gray-800 transition-colors duration-200 ease-in-out"
//                     onClick={closeSidebar}
//                   >
//                     <FiLogIn size={16} />
//                     Log In
//                   </Link>
//                   <Link
//                     to="/signup"
//                     className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium text-gray-700 transition-colors duration-200 ease-in-out"
//                     onClick={closeSidebar}
//                   >
//                     <FiUser size={16} />
//                     Sign Up
//                   </Link>
//                 </div>
//               )}
//             </div>
//           </div>
//         </div>
//       </div>
//     </header>
//   );
// };

// export default Navbar;



















