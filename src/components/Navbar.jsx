import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  FiSearch, FiMenu, FiChevronDown, FiX, FiUser, FiFeather,
  FiLogIn, FiChevronRight, FiArrowUpRight,
} from "react-icons/fi";
import { FaFacebookF, FaInstagram, FaYoutube } from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getData } from "@/context/userContext";
import axios from "axios";
import { toast } from "sonner";
import API from "@/utils/api";
import { User } from "lucide-react";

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

/* ─── Helpers ──────────────────────────────────────────── */
const getAvatarUrl = (avatarPath) => {
  if (!avatarPath) return null;
  if (/^https?:\/\//.test(avatarPath)) return avatarPath;
  const base = typeof API === "string" ? API.replace(/\/+$/, "") : "";
  return base ? `${base}/${avatarPath.replace(/^\/+/, "")}` : null;
};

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

const PillSkeleton = ({ w = "w-16" }) => (
  <div className={`h-6 ${w} shrink-0 animate-pulse rounded-full bg-gray-100`} />
);

const Navbar = () => {
  const { user, setUser } = getData();
  const navigate = useNavigate();
  const location = useLocation();

  /* ─── State ──────────────────────────────────────────── */
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileOpenDropdown, setMobileOpenDropdown] = useState(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [desktopCatOpen, setDesktopCatOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  /* ─── Refs ───────────────────────────────────────────── */
  const sidebarRef = useRef(null);
  const menuButtonRef = useRef(null);
  const closeButtonRef = useRef(null);
  const searchInputRef = useRef(null);
  const searchPanelRef = useRef(null);
  const touchStartX = useRef(0);
  const touchEndX = useRef(0);
  const categoryFetched = useRef(false);
  const catMenuRef = useRef(null);

  const accessToken = localStorage.getItem("accessToken");
  const userRole = user?.role || "user";
  const profileRoute = userRole === "admin" ? "/admin/profile" : "/profile";

  /* ─── Fetch categories (once) ────────────────────────── */
  useEffect(() => {
    if (categoryFetched.current) return;
    categoryFetched.current = true;

    (async () => {
      try {
        setCategoriesLoading(true);
        const res = await api.get("/api/posts", { params: { limit: 100, page: 1 } });
        const posts = res.data?.data || [];
        const unique = [...new Set(posts.map((p) => p.category).filter(Boolean))];
        setCategories(unique);
      } catch (error) {
        console.error("Failed to fetch categories:", error);
        setCategories(["Travel", "Food", "Lifestyle", "News", "Business", "Fashion"]);
      } finally {
        setCategoriesLoading(false);
      }
    })();
  }, []);

  /* ─── Nav items ──────────────────────────────────────── */
  const navItems = useMemo(
    () => [
      { label: "Home", link: "/" },
      { label: "News", link: "/news" },
      { label: "Listen", link: "/audio" },
      { label: "Advertise", link: "/advertise" },
      { label: "About", link: "/about" },
      { label: "Contact", link: "/contact" },
      { label: "Privacy", link: "/privacy" },
    ],
    []
  );

  const mobileNavItems = useMemo(
    () =>
      [
        { label: "Home", link: "/" },
        { label: "News", link: "/news" },
        { label: "Listen", link: "/audio" },
        {
          label: "Categories",
          sub: categories.map((cat) => ({
            label: cat,
            link: `/news?category=${encodeURIComponent(cat)}`,
          })),
        },
        { label: "Advertise", link: "/advertise" },
        { label: "Privacy", link: "/privacy" },
        { label: "Contact", link: "/contact" },
        { label: "About", link: "/about" },
      ].filter((item) => item.sub?.length > 0 || item.link),
    [categories]
  );

  /* ─── Close on route change ──────────────────────────── */
  useEffect(() => {
    setSidebarOpen(false);
    setMobileOpenDropdown(null);
    setSearchOpen(false);
    setDesktopCatOpen(false);
    setActiveIndex(-1);
  }, [location.pathname, location.search]);

  /* ─── Auto‑close sidebar if viewport grows to desktop ── */
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = (e) => {
      if (e.matches) setSidebarOpen(false);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  /* ─── Outside click for sidebar ──────────────────────── */
  useEffect(() => {
    const onDown = (e) => {
      if (
        sidebarOpen &&
        sidebarRef.current &&
        !sidebarRef.current.contains(e.target) &&
        !menuButtonRef.current?.contains(e.target)
      )
        setSidebarOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [sidebarOpen]);

  /* ─── Outside click for desktop category menu ────────── */
  useEffect(() => {
    if (!desktopCatOpen) return;
    const onDown = (e) => {
      if (catMenuRef.current && !catMenuRef.current.contains(e.target)) {
        setDesktopCatOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [desktopCatOpen]);

  /* ─── ESC closes everything ──────────────────────────── */
  useEffect(() => {
    const onEsc = (e) => {
      if (e.key === "Escape") {
        setSidebarOpen(false);
        setMobileOpenDropdown(null);
        setSearchOpen(false);
        setDesktopCatOpen(false);
      }
    };
    document.addEventListener("keydown", onEsc);
    return () => document.removeEventListener("keydown", onEsc);
  }, []);

  /* ─── "/" opens search ───────────────────────────────── */
  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      const typing =
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        document.activeElement?.isContentEditable;
      const slash = e.key === "/" && !typing;
      if (slash) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  /* ─── Focus trap for sidebar ─────────────────────────── */
  useEffect(() => {
    if (!sidebarOpen) return;
    closeButtonRef.current?.focus();

    const trap = (e) => {
      if (e.key !== "Tab" || !sidebarRef.current) return;
      const focusable = sidebarRef.current.querySelectorAll(
        'a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", trap);
    return () => document.removeEventListener("keydown", trap);
  }, [sidebarOpen]);

  /* ─── Focus trap for search palette ──────────────────── */
  useEffect(() => {
    if (!searchOpen) return;
    const t = setTimeout(() => searchInputRef.current?.focus(), 60);

    const trap = (e) => {
      if (e.key !== "Tab" || !searchPanelRef.current) return;
      const focusable = searchPanelRef.current.querySelectorAll(
        'a[href], button:not([disabled]), input'
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", trap);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", trap);
    };
  }, [searchOpen]);

  /* ─── Scroll state ───────────────────────────────────── */
  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* ─── Body scroll lock ───────────────────────────────── */
  useEffect(() => {
    const lock = sidebarOpen || searchOpen;
    const prev = document.body.style.overflow;
    document.body.style.overflow = lock ? "hidden" : prev;
    return () => {
      document.body.style.overflow = prev;
    };
  }, [sidebarOpen, searchOpen]);

  /* ─── Search suggestions + keyboard nav ──────────────── */
  const searchSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base = categories.map((cat) => ({
      type: "category",
      label: cat,
      link: `/news?category=${encodeURIComponent(cat)}`,
    }));
    if (!q) return base.slice(0, 6);
    return base.filter((c) => c.label.toLowerCase().includes(q)).slice(0, 6);
  }, [categories, searchQuery]);

  useEffect(() => {
    if (!searchOpen) return;
    const onKey = (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((i) => Math.min(i + 1, searchSuggestions.length - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === "Enter") {
        if (activeIndex >= 0 && searchSuggestions[activeIndex]) {
          e.preventDefault();
          navigate(searchSuggestions[activeIndex].link);
          setSearchOpen(false);
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [searchOpen, searchSuggestions, activeIndex, navigate]);

  /* ─── Handlers ───────────────────────────────────────── */
  const toggleSidebar = useCallback(() => {
    setSidebarOpen((p) => !p);
    setMobileOpenDropdown(null);
  }, []);

  const toggleMobileDropdown = useCallback((label) => {
    setMobileOpenDropdown((p) => (p === label ? null : label));
  }, []);

  const closeSidebar = useCallback(() => {
    setSidebarOpen(false);
    setMobileOpenDropdown(null);
  }, []);

  const handleSearchSubmit = useCallback(
    (e) => {
      e.preventDefault();
      const q = searchQuery.trim();
      if (q) {
        navigate(`/news?search=${encodeURIComponent(q)}`);
        setSearchOpen(false);
        setSearchQuery("");
        setActiveIndex(-1);
      }
    },
    [searchQuery, navigate]
  );

  /* ─── Swipe-to-close (mobile drawer) ─────────────────── */
  const onTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
    touchEndX.current = e.touches[0].clientX;
  };
  const onTouchMove = (e) => {
    touchEndX.current = e.touches[0].clientX;
  };
  const onTouchEnd = () => {
    if (touchStartX.current - touchEndX.current > 75) closeSidebar();
    touchStartX.current = 0;
    touchEndX.current = 0;
  };

  /* ─── Auth helpers ───────────────────────────────────── */
  const getUserInitials = () => {
    if (user?.fullname) {
      return user.fullname
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);
    }
    if (user?.email) return user.email[0].toUpperCase();
    return "U";
  };

  const logoutHandler = useCallback(async () => {
    try {
      const res = await api.post(
        "/user/logout",
        {},
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (res.data.success) {
        setUser(null);
        toast.success(res.data.message);
        localStorage.clear();
        navigate("/");
        closeSidebar();
      }
    } catch {
      toast.error("Logout failed");
    }
  }, [accessToken, setUser, navigate, closeSidebar]);

  const isLinkActive = (link) =>
    link === "/" ? location.pathname === "/" : location.pathname.startsWith(link);

  /* ─── Render ─────────────────────────────────────────── */
  return (
    <header
      className={`sticky top-0 z-50 w-full max-w-full border-b transition-all duration-300 ${
        isScrolled
          ? "border-gray-200/80 bg-white/85 shadow-[0_2px_20px_-8px_rgba(0,0,0,0.12)] backdrop-blur-xl supports-[backdrop-filter]:bg-white/70"
          : "border-transparent bg-white"
      }`}
    >
      <style>{`
        @keyframes navFadeIn { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes drawerIn  { from { opacity: 0; } to { opacity: 1; } }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after {
            animation-duration: .001ms !important;
            transition-duration: .001ms !important;
          }
        }
        html, body { overflow-x: hidden; }
      `}</style>

      <div className="mx-auto w-full max-w-[1400px] px-3 sm:px-5 lg:px-8">
        {/* ─── Top bar (safe 3-column grid) ── */}
        <div
          className={`grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 transition-[padding] duration-300 ${
            isScrolled ? "py-2.5 sm:py-3" : "py-3 sm:py-4 md:py-4"
          }`}
        >
          {/* Left: menu (mobile/tablet) + search */}
          <div className="flex min-w-0 items-center justify-start gap-0.5 sm:gap-2.5">
            <button
              ref={menuButtonRef}
              onClick={toggleSidebar}
              aria-label={sidebarOpen ? "Close menu" : "Open menu"}
              aria-expanded={sidebarOpen}
              aria-controls="sidebar-drawer"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-gray-700
                         transition-colors hover:bg-gray-100 hover:text-black
                         focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500
                         lg:hidden"
            >
              <span className="grid place-items-center">
                {sidebarOpen ? <FiX size={22} /> : <FiMenu size={22} />}
              </span>
            </button>

            <button
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              title="Search"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-none text-gray-700
                         transition-colors hover:bg-gray-100 hover:text-black
                         focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500
                         lg:hidden"
            >
              <FiSearch size={19} />
            </button>

            <button
              onClick={() => setSearchOpen(true)}
              className="hidden items-center gap-2 rounded-none border border-gray-200 bg-gray-50/60
                         px-3.5 py-2 text-xs text-gray-500 transition-colors
                         hover:border-gray-300 hover:bg-white lg:flex"
            >
              <FiSearch size={15} />
              <span>Search…</span>
            </button>
          </div>

          {/* Center: logo */}
          <Link
            to="/"
            aria-label="Feathered News — Home"
            className="min-w-0 max-w-full justify-self-center rounded text-center
                       focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black
                       transition-opacity hover:opacity-80"
          >
            <div className="flex items-center justify-center gap-1 sm:gap-1.5">
              <FiFeather
                className="shrink-0 text-black"
                style={{
                  width: "clamp(18px, 4.5vw, 28px)",
                  height: "clamp(18px, 4.5vw, 28px)",
                }}
              />
              <h1
                className="truncate whitespace-nowrap font-black leading-none tracking-tight"
                style={{ fontSize: "clamp(1rem, 4.2vw, 1.65rem)" }}
              >
                <span className="font-light text-gray-800">𝙵𝙴𝙰𝚃𝙷𝙴𝚁𝙴𝙳</span>
                <span className="font-extrabold text-black">NEWS</span>
              </h1>
            </div>
            <p className="mt-0.5 truncate text-[7px] font-light uppercase tracking-[0.22em] text-gray-400
                          sm:mt-1 sm:text-[9px] sm:tracking-[0.38em]">
              Stories That Soar
            </p>
          </Link>

          {/* Right: socials + auth */}
          <div className="flex min-w-0 items-center justify-end gap-1.5 sm:gap-2">
            <div className="hidden items-center gap-1.5 xl:flex">
              {[
                { href: "#", label: "Facebook", icon: FaFacebookF },
                { href: "https://x.com/feathered_pen", label: "Twitter", icon: FaXTwitter },
                { href: "#", label: "Instagram", icon: FaInstagram },
                { href: "https://youtube.com/@featheredpen1?si=AXxxHTs8adUmQQlo", label: "YouTube", icon: FaYoutube },
              ].map(({ href, label, icon: Icon }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  target={href.startsWith("http") ? "_blank" : undefined}
                  rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
                  className="grid h-9 w-9 place-items-center rounded-full border border-gray-200
                             text-gray-600 transition-all hover:border-black hover:bg-black hover:text-white
                             focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                >
                  <Icon size={15} />
                </a>
              ))}
            </div>

            {user ? (
              <Link
                to={profileRoute}
                className="group flex min-w-0 items-center gap-2 rounded-full p-0.5 pr-1 transition-colors
                           hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500
                           sm:pr-2.5"
              >
                <Avatar className="h-9 w-9 shrink-0 ring-2 ring-white transition-transform group-hover:scale-105">
                  <AvatarImage src={getAvatarUrl(user?.avatar)} />
                  <AvatarFallback className="bg-gray-200 text-xs font-bold text-gray-700">
                    {getUserInitials()}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden min-w-0 flex-col leading-tight lg:flex">
                  <span className="max-w-[120px] truncate text-xs font-semibold text-gray-900">
                    {user?.fullname || "Account"}
                  </span>
                  {userRole === "admin" && (
                    <span className="text-[10px] font-bold uppercase tracking-wide text-purple-600">
                      Admin
                    </span>
                  )}
                </div>
              </Link>
            ) : (
              <Link
                to="/login"
                aria-label="Log in"
                title="Log in"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-gray-800
                           transition-colors hover:bg-gray-100 hover:text-black
                           focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
              >
                <User size={21} strokeWidth={1.75} className="sm:size-[22px]" />
              </Link>
            )}
          </div>
        </div>

        {/* ─── Desktop primary nav (lg+) ── */}
        <nav aria-label="Primary" className="relative hidden lg:block">
          <ul className="flex items-center justify-center gap-1 pb-2">
            {navItems.map((item) => {
              const active = isLinkActive(item.link);
              return (
                <li key={item.label}>
                  <Link
                    to={item.link}
                    aria-current={active ? "page" : undefined}
                    className={`group relative px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider
                                transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500
                                ${active ? "text-black" : "text-gray-600 hover:text-black"}`}
                  >
                    {item.label}
                    <span
                      className={`absolute bottom-0 left-3.5 right-3.5 h-[2px] rounded-full transition-all duration-300 ${
                        active
                          ? "bg-black scale-x-100"
                          : "bg-transparent scale-x-0 group-hover:bg-gray-300 group-hover:scale-x-100"
                      }`}
                    />
                  </Link>
                </li>
              );
            })}

            <li ref={catMenuRef} className="relative">
              <button
                onClick={() => setDesktopCatOpen((v) => !v)}
                aria-expanded={desktopCatOpen}
                aria-haspopup="true"
                className={`group relative inline-flex items-center gap-1 px-3.5 py-1.5 text-[11px] font-semibold
                            uppercase tracking-wider transition-colors focus:outline-none
                            focus-visible:ring-2 focus-visible:ring-red-500
                            ${desktopCatOpen ? "text-black" : "text-gray-600 hover:text-black"}`}
              >
                Categories
                <FiChevronDown
                  size={13}
                  className={`transition-transform duration-300 ${desktopCatOpen ? "rotate-180" : ""}`}
                />
                <span
                  className={`absolute bottom-0 left-3.5 right-3.5 h-[2px] rounded-full transition-all duration-300 ${
                    desktopCatOpen
                      ? "bg-black scale-x-100"
                      : "bg-transparent scale-x-0 group-hover:bg-gray-300 group-hover:scale-x-100"
                  }`}
                />
              </button>

              <div
                className={`absolute left-1/2 top-full z-50 mt-2 w-[min(640px,90vw)] -translate-x-1/2
                            origin-top rounded-2xl border border-gray-200 bg-white p-4 shadow-2xl
                            transition-all duration-200
                            ${
                              desktopCatOpen
                                ? "pointer-events-auto visible scale-100 opacity-100"
                                : "pointer-events-none invisible scale-95 opacity-0"
                            }`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                    Browse beats
                  </p>
                  <Link
                    to="/news"
                    onClick={() => setDesktopCatOpen(false)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:underline"
                  >
                    All news <FiArrowUpRight size={12} />
                  </Link>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {categoriesLoading
                    ? [...Array(6)].map((_, i) => (
                        <div key={i} className="h-10 animate-pulse rounded-lg bg-gray-100" />
                      ))
                    : categories.map((cat) => {
                        const c = beatColor(cat);
                        return (
                          <Link
                            key={cat}
                            to={`/news?category=${encodeURIComponent(cat)}`}
                            onClick={() => setDesktopCatOpen(false)}
                            className="group flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-all"
                            style={{ background: c.bg, color: c.fg, borderColor: c.ring }}
                          >
                            <span className="truncate">{cat}</span>
                            <FiArrowUpRight
                              size={14}
                              className="opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100"
                            />
                          </Link>
                        );
                      })}
                </div>
              </div>
            </li>
          </ul>
        </nav>
      </div>

      {/* ─── Search command palette ────── */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-start justify-center overflow-x-hidden bg-black/40 p-3 backdrop-blur-sm sm:p-8"
          onClick={() => setSearchOpen(false)}
          style={{ animation: "drawerIn .18s ease-out" }}
        >
          <form
            onSubmit={handleSearchSubmit}
            ref={searchPanelRef}
            onClick={(e) => e.stopPropagation()}
            className="mt-[8vh] w-full max-w-2xl overflow-hidden rounded-none border border-gray-200 bg-white shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-label="Search"
          >
            <div className="relative border-b border-gray-100">
              <FiSearch
                size={18}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setActiveIndex(-1);
                }}
                placeholder="Search articles, topics, or keywords…"
                className="w-full bg-transparent py-4 pl-12 pr-24 text-base text-gray-900
                           placeholder:text-gray-400 focus:outline-none"
                aria-label="Search query"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="absolute right-14 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center
                             rounded-none text-gray-400 transition-colors hover:bg-gray-100 hover:text-black"
                >
                  <FiX size={15} />
                </button>
              ) : null}
              <kbd className="absolute right-4 top-1/2 hidden -translate-y-1/2 rounded-none border border-gray-200
                              bg-gray-50 px-1.5 py-0.5 font-mono text-[10px] text-gray-400 sm:inline-block">
                ESC
              </kbd>
            </div>

            <div className="max-h-[55vh] overflow-y-auto p-2">
              {searchSuggestions.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-gray-400">No suggestions</p>
              ) : (
                <>
                  <p className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-widest text-gray-400">
                    {searchQuery ? "Matching beats" : "Popular beats"}
                  </p>
                  <ul>
                    {searchSuggestions.map((s, idx) => {
                      const c = beatColor(s.label);
                      const active = idx === activeIndex;
                      return (
                        <li key={s.label}>
                          <button
                            type="button"
                            onMouseEnter={() => setActiveIndex(idx)}
                            onClick={() => {
                              navigate(s.link);
                              setSearchOpen(false);
                              setSearchQuery("");
                            }}
                            className={`flex w-full items-center justify-between gap-3 rounded-none px-3 py-2.5
                                        text-left text-sm transition-colors
                                        ${active ? "bg-gray-100 text-black" : "text-gray-700 hover:bg-gray-50"}`}
                          >
                            <span className="flex min-w-0 items-center gap-2.5">
                              <span
                                className="h-2 w-2 shrink-0 rounded-full"
                                style={{ background: c.fg }}
                              />
                              <span className="truncate">{s.label}</span>
                            </span>
                            <FiChevronRight size={14} className="shrink-0 text-gray-400" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-gray-100 bg-gray-50/60 px-4 py-2 text-[11px] text-gray-500">
              <span className="hidden sm:inline">
                Navigate <kbd className="rounded-none border border-gray-200 bg-white px-1">↑</kbd>{" "}
                <kbd className="rounded-none border border-gray-200 bg-white px-1">↓</kbd> · Enter to search
              </span>
              <button
                type="submit"
                className="ml-auto inline-flex items-center gap-1.5 rounded-none bg-black px-3 py-1.5
                           text-[11px] font-semibold text-white transition-colors hover:bg-gray-800"
              >
                <FiSearch size={12} /> Search
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ─── Sidebar backdrop (mobile/tablet only) ──────── */}
      <div
        onClick={closeSidebar}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-black/45 backdrop-blur-sm transition-opacity duration-300 lg:hidden
                    ${sidebarOpen ? "visible opacity-100" : "invisible opacity-0"}`}
      />

      {/* ─── Sidebar drawer (mobile/tablet only) ────────── */}
      <aside
        id="sidebar-drawer"
        ref={sidebarRef}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        aria-hidden={!sidebarOpen}
        className={`fixed right-0 top-0 z-50 flex h-[100dvh] w-[min(320px,86vw)] max-w-[86vw]
                    flex-col overflow-x-hidden bg-white shadow-2xl
                    transition-transform duration-300 ease-out will-change-transform
                    lg:hidden
                    ${sidebarOpen ? "translate-x-0" : "translate-x-full"}`}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-gray-200 px-4 py-3.5
                        bg-gradient-to-r from-gray-50 to-white">
          <div className="flex min-w-0 items-center gap-2">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-black text-white">
              <FiFeather size={16} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold leading-tight text-gray-900">Menu</p>
              <p className="truncate text-[10px] uppercase tracking-wider text-gray-400">
                Feathered News
              </p>
            </div>
          </div>
          <button
            ref={closeButtonRef}
            onClick={closeSidebar}
            aria-label="Close menu"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-gray-600 transition-colors
                       hover:bg-gray-200 hover:text-black focus:outline-none
                       focus-visible:ring-2 focus-visible:ring-red-500"
          >
            <FiX size={20} />
          </button>
        </div>

        {/* User card */}
        {user && (
          <div className="shrink-0 border-b border-gray-100 p-4">
            <Link
              to={profileRoute}
              onClick={closeSidebar}
              className="group flex min-w-0 items-center gap-3 rounded-xl p-2 transition-colors hover:bg-gray-50"
            >
              <Avatar className="h-12 w-12 shrink-0 ring-2 ring-white transition-transform group-hover:scale-105">
                <AvatarImage src={getAvatarUrl(user?.avatar)} />
                <AvatarFallback className="bg-gray-200 text-sm font-bold text-gray-700">
                  {getUserInitials()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-gray-900">
                  {user?.fullname || "User"}
                </p>
                <p className="truncate text-xs text-gray-500">{user?.email || ""}</p>
                {userRole === "admin" && (
                  <span className="mt-1 inline-block rounded bg-black px-2 py-0.5 text-[9px]
                                   font-bold uppercase text-white">
                    Admin
                  </span>
                )}
              </div>
              <FiChevronRight
                size={18}
                className="shrink-0 text-gray-400 transition-transform group-hover:translate-x-0.5"
              />
            </Link>
          </div>
        )}

        {/* Nav */}
        <nav className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden py-2 [scrollbar-width:thin]
                        [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full
                        [&::-webkit-scrollbar-thumb]:bg-gray-300">
          <ul className="space-y-0.5">
            {mobileNavItems.map((item) => {
              const subItems = item.sub || [];
              const hasSub = subItems.length > 0;
              const active = location.pathname === item.link;

              if (hasSub) {
                const open = mobileOpenDropdown === item.label;
                return (
                  <li key={item.label} className="border-b border-gray-100 last:border-0">
                    <button
                      onClick={() => toggleMobileDropdown(item.label)}
                      aria-expanded={open}
                      className={`flex w-full items-center px-4 py-3 text-left transition-colors
                                  hover:bg-gray-50 ${active ? "bg-gray-50" : ""}`}
                    >
                      <span className="min-w-0 flex-1 truncate text-sm font-medium text-gray-800">
                        {item.label}
                      </span>
                      <FiChevronDown
                        size={16}
                        className={`shrink-0 text-gray-400 transition-transform duration-300 ${
                          open ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    <div
                      className={`overflow-hidden transition-[max-height] duration-300 ease-in-out ${
                        open ? "max-h-[600px]" : "max-h-0"
                      }`}
                    >
                      <ul className="bg-gray-50/80 py-1">
                        {categoriesLoading ? (
                          <li className="flex gap-2 px-8 py-2.5">
                            <PillSkeleton w="w-16" />
                            <PillSkeleton w="w-20" />
                          </li>
                        ) : (
                          subItems.map((sub) => {
                            const c = beatColor(sub.label);
                            return (
                              <li key={sub.label}>
                                <Link
                                  to={sub.link}
                                  onClick={closeSidebar}
                                  className="flex min-w-0 items-center gap-2.5 px-8 py-2.5 text-sm
                                             text-gray-600 transition-colors hover:bg-gray-100 hover:text-black"
                                >
                                  <span
                                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                                    style={{ background: c.fg }}
                                  />
                                  <span className="truncate">{sub.label}</span>
                                </Link>
                              </li>
                            );
                          })
                        )}
                      </ul>
                    </div>
                  </li>
                );
              }

              return (
                <li key={item.label}>
                  <Link
                    to={item.link}
                    aria-current={active ? "page" : undefined}
                    onClick={closeSidebar}
                    className={`flex items-center px-4 py-3 text-sm font-medium transition-colors
                                hover:bg-gray-50 ${active ? "bg-gray-50 text-black" : "text-gray-700"}`}
                  >
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    {active && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-black" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Footer */}
        <div className="shrink-0 border-t border-gray-200 bg-gray-50/60">
          <div className="flex items-center justify-center gap-2 border-b border-gray-200 px-3 py-3">
            {[
              { href: "#", label: "Facebook", icon: FaFacebookF },
              { href: "https://x.com/feathered_pen", label: "Twitter", icon: FaXTwitter },
              { href: "#", label: "Instagram", icon: FaInstagram },
              { href: "https://youtube.com/@featheredpen1?si=AXxxHTs8adUmQQlo", label: "YouTube", icon: FaYoutube },
            ].map(({ href, label, icon: Icon }) => (
              <a
                key={label}
                href={href}
                aria-label={label}
                target={href.startsWith("http") ? "_blank" : undefined}
                rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-gray-300
                           text-gray-600 transition-all hover:border-black hover:bg-black hover:text-white"
              >
                <Icon size={15} />
              </a>
            ))}
          </div>

          <div className="p-3.5">
            {user ? (
              <div className="flex flex-col gap-2">
                {userRole === "admin" && (
                  <Link
                    to="/admin/dashboard"
                    onClick={closeSidebar}
                    className="flex items-center justify-center rounded-lg bg-gray-100 px-4 py-2.5
                               text-sm font-medium text-gray-700 transition-colors hover:bg-gray-200"
                  >
                    Admin Panel
                  </Link>
                )}
                <button
                  onClick={logoutHandler}
                  className="flex items-center justify-center rounded-lg bg-red-50 px-4 py-2.5
                             text-sm font-medium text-red-600 transition-colors hover:bg-red-100"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Link
                  to="/login"
                  onClick={closeSidebar}
                  className="flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg bg-black
                             px-3 py-2.5 text-sm font-medium text-white transition-colors hover:bg-gray-800"
                >
                  <FiLogIn size={15} className="shrink-0" /> Log In
                </Link>
                <Link
                  to="/signup"
                  onClick={closeSidebar}
                  className="flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg bg-gray-100
                             px-3 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-200"
                >
                  <FiUser size={15} className="shrink-0" /> Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      </aside>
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



















