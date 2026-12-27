import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FiHome, FiArrowLeft, FiBookOpen, FiSearch, FiX,
  FiCompass, FiMail, FiFeather,
} from "react-icons/fi";

const NotFound = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const inputRef = useRef(null);

  /* ⌘K / "/" focuses the search field */
  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      const typing =
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        document.activeElement?.isContentEditable;
      if (e.key === "/" && !typing) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    if (q) navigate(`/news?search=${encodeURIComponent(q)}`);
  };

  const handleBack = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate("/");
  };

  return (
    <main
      className="relative isolate flex min-h-[100dvh] flex-col items-center
                 justify-center overflow-hidden bg-white px-4 py-16
                 text-zinc-900 dark:bg-zinc-950 dark:text-white
                 sm:px-6 sm:py-20 lg:px-8"
    >
      {/* ── Decorative background ─────────────────────────── */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10
                   [background-image:linear-gradient(to_right,rgba(0,0,0,0.04)_1px,transparent_1px),
                   linear-gradient(to_bottom,rgba(0,0,0,0.04)_1px,transparent_1px)]
                   [background-size:48px_48px]
                   dark:[background-image:linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),
                   linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)]
                   [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -z-10
                   h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2
                   rounded-full bg-gradient-to-br from-zinc-200/70 to-transparent
                   blur-3xl dark:from-zinc-800/70"
      />

      {/* ── Content ───────────────────────────────────────── */}
      <div className="mx-auto w-full max-w-3xl text-center">
        {/* Animated 404 */}
        <div className="relative mb-8 select-none sm:mb-10">
          <h1
            className="font-black leading-none tracking-tighter text-zinc-100
                       dark:text-zinc-800"
            style={{ fontSize: "clamp(6rem, 22vw, 14rem)" }}
          >
            404
          </h1>
          <div className="absolute inset-0 flex items-center justify-center">
            <span
              className="bg-gradient-to-br from-zinc-900 via-zinc-700 to-zinc-500
                         bg-clip-text font-black leading-none tracking-tighter
                         text-transparent dark:from-white dark:via-zinc-300 dark:to-zinc-500"
              style={{ fontSize: "clamp(5rem, 18vw, 11.5rem)" }}
            >
              404
            </span>
          </div>

          {/* Floating compass badge */}
          <div
            className="absolute left-1/2 top-full -translate-x-1/2 -translate-y-1/2
                       grid h-14 w-14 place-items-center rounded-full bg-white
                       shadow-lg ring-1 ring-zinc-200 dark:bg-zinc-900
                       dark:ring-zinc-700 sm:h-16 sm:w-16
                       animate-[float_4s_ease-in-out_infinite]"
          >
            <FiCompass
              size={26}
              className="text-zinc-900 dark:text-white sm:size-7"
            />
          </div>
        </div>

        {/* Headline */}
        <h2
          className="font-black tracking-tight text-zinc-900 dark:text-white"
          style={{ fontSize: "clamp(1.5rem, 4vw, 2.75rem)" }}
        >
          Oops! Page Not Found
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm text-zinc-600 dark:text-zinc-400
                      sm:mt-4 sm:text-base md:text-lg">
          The page you're looking for doesn't exist, has been moved, or is
          temporarily unavailable. Let's get you back on track.
        </p>

        {/* Quick search */}
        <form
          onSubmit={handleSearch}
          role="search"
          className="mx-auto mt-8 flex w-full max-w-md items-center gap-2
                     sm:mt-10"
        >
          <div className="relative flex-1">
            <FiSearch
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2
                         -translate-y-1/2 text-zinc-400"
            />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search articles, topics…"
              aria-label="Search articles"
              className="w-full rounded-xl border border-zinc-200 bg-white py-3
                         pl-10 pr-10 text-sm text-zinc-900 shadow-sm outline-none
                         transition placeholder:text-zinc-400
                         focus:border-black focus:ring-2 focus:ring-black/10
                         dark:border-zinc-700 dark:bg-zinc-900 dark:text-white
                         dark:placeholder:text-zinc-500 dark:focus:border-white
                         dark:focus:ring-white/10"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  inputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 grid h-6 w-6 -translate-y-1/2
                           place-items-center rounded-full text-zinc-400
                           transition-colors hover:bg-zinc-100 hover:text-black
                           dark:hover:bg-zinc-800 dark:hover:text-white"
              >
                <FiX size={14} />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="shrink-0 rounded-xl bg-black px-5 py-3 text-sm font-semibold
                       text-white shadow-sm transition-all hover:bg-zinc-800
                       active:scale-[0.98] dark:bg-white dark:text-black
                       dark:hover:bg-zinc-200"
          >
            Search
          </button>
        </form>

        {/* Primary actions */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:mt-8 sm:grid-cols-2
                        sm:gap-4 sm:max-w-lg sm:mx-auto">
          <Link
            to="/"
            className="group inline-flex items-center justify-center gap-2
                       rounded-xl bg-black px-6 py-3.5 text-sm font-semibold
                       text-white shadow-sm transition-all hover:bg-zinc-800
                       hover:shadow-lg active:scale-[0.98]
                       dark:bg-white dark:text-black dark:hover:bg-zinc-200
                       sm:text-base"
          >
            <FiHome
              size={18}
              className="transition-transform group-hover:-translate-x-0.5"
            />
            Back to Home
          </Link>
          <Link
            to="/news"
            className="group inline-flex items-center justify-center gap-2
                       rounded-xl border border-zinc-200 bg-white px-6 py-3.5
                       text-sm font-semibold text-zinc-800 shadow-sm
                       transition-all hover:border-zinc-300 hover:bg-zinc-50
                       active:scale-[0.98] dark:border-zinc-700 dark:bg-zinc-900
                       dark:text-zinc-100 dark:hover:border-zinc-600
                       dark:hover:bg-zinc-800 sm:text-base"
          >
            <FiBookOpen
              size={18}
              className="transition-transform group-hover:rotate-3"
            />
            Browse Articles
          </Link>
        </div>

        {/* Secondary links */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5
                        gap-y-3 text-sm text-zinc-500 dark:text-zinc-400
                        sm:mt-10">
          <button
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 font-medium
                       transition-colors hover:text-zinc-900
                       dark:hover:text-white focus:outline-none
                       focus-visible:ring-2 focus-visible:ring-black
                       rounded dark:focus-visible:ring-white"
          >
            <FiArrowLeft size={15} />
            Go back
          </button>
          <span className="hidden text-zinc-300 dark:text-zinc-700 sm:inline">•</span>
          <Link
            to="/about"
            className="font-medium transition-colors hover:text-zinc-900
                       dark:hover:text-white"
          >
            About us
          </Link>
          <span className="hidden text-zinc-300 dark:text-zinc-700 sm:inline">•</span>
          <Link
            to="/contact"
            className="inline-flex items-center gap-1.5 font-medium
                       transition-colors hover:text-zinc-900
                       dark:hover:text-white"
          >
            <FiMail size={15} />
            Contact support
          </Link>
        </div>
      </div>

      {/* ── Footer brand strip ────────────────────────────── */}
      <footer
        className="absolute inset-x-0 bottom-5 flex items-center justify-center
                   gap-2 text-xs text-zinc-400 dark:text-zinc-600 sm:bottom-6"
      >
        <FiFeather size={14} />
        <span className="font-light tracking-wide">
          Feathered News — Stories That Soar
        </span>
      </footer>

      {/* Keyframes */}
      <style>{`
        @keyframes float {
          0%, 100% { transform: translate(-50%, -50%) translateY(0); }
          50%      { transform: translate(-50%, -50%) translateY(-6px); }
        }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after {
            animation-duration: .001ms !important;
            transition-duration: .001ms !important;
          }
        }
      `}</style>
    </main>
  );
};

export default NotFound;
