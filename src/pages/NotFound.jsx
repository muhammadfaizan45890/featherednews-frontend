import React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FiHome, FiArrowLeft, FiBookOpen, FiMail, FiFeather,
} from "react-icons/fi";

const NotFound = () => {
  const navigate = useNavigate();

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
        {/* 404 */}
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

        {/* Primary actions */}
        <div className="mx-auto mt-8 grid max-w-lg grid-cols-1 gap-3
                        sm:mt-10 sm:grid-cols-2 sm:gap-4">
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
            className="inline-flex items-center gap-1.5 rounded font-medium
                       transition-colors hover:text-zinc-900
                       focus:outline-none focus-visible:ring-2
                       focus-visible:ring-black dark:hover:text-white
                       dark:focus-visible:ring-white"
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
    </main>
  );
};

export default NotFound;
