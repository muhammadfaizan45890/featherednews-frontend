import React, { useEffect, useState } from "react";
import { Outlet, useLocation, NavLink } from "react-router-dom";
import { ChevronRight, Home } from "lucide-react";
import AdminSidebar from "./AdminSidebar";

const PAGE_TITLES = {
  "/admin/dashboard": "Users Dashboard",
  "/admin/profile": "Admin Profile",
  "/admin/users": "Manage Users",
  "/admin/create-posts": "Create Posts",
  "/admin/admin-hero": "Hero Slides",
  "/admin/admin-messages": "Messages",
  "/admin/admin-advertise": "Advertise Inquiries",
  "/admin/admin-featured": "Featured Content",
  "/admin/admin-audio": "Audio Library",
  "/admin/advertisements": "Advertisements",
};

const AdminLayout = () => {
  const { pathname } = useLocation();
  const [online, setOnline] = useState(navigator.onLine);

  /* Scroll to top on route change */
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [pathname]);

  /* Online/offline indicator */
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  const title = PAGE_TITLES[pathname] || "Admin";

  return (
    <div className="flex min-h-dvh bg-gray-50 text-gray-900 antialiased">
      <AdminSidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* ── Sticky sub-header ─────────────────────────── */}
        <header
          className="sticky top-0 z-30 border-b border-gray-200 bg-white/85
                     backdrop-blur supports-[backdrop-filter]:bg-white/70"
        >
          <div className="mx-auto flex w-full max-w-[1600px] items-center gap-3
                          px-4 py-3 sm:px-6 lg:px-8">
            {/* Breadcrumb */}
            <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
              <ol className="flex items-center gap-1.5 text-sm">
                <li className="hidden sm:flex">
                  <NavLink
                    to="/"
                    className="grid h-7 w-7 place-items-center rounded-lg text-gray-400
                               hover:bg-gray-100 hover:text-gray-700 transition-colors"
                    aria-label="Home"
                  >
                    <Home size={15} />
                  </NavLink>
                </li>
                <li className="hidden text-gray-300 sm:block">
                  <ChevronRight size={14} />
                </li>
                <li className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-gray-900 sm:text-base">
                    {title}
                  </span>
                </li>
              </ol>
            </nav>

            {/* Live status pill */}
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1
                          text-[11px] font-medium ring-1 ring-inset transition-colors
                          ${online
                            ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                            : "bg-red-50 text-red-700 ring-red-200"}`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${online ? "bg-emerald-500" : "bg-red-500"}`}
              />
              {online ? "Online" : "Offline"}
            </span>
          </div>
        </header>

        {/* ── Main content ──────────────────────────────── */}
        <main className="flex-1">
          <div
            className="mx-auto w-full max-w-[1600px]
                       px-4 pb-28 pt-4
                       sm:px-6 sm:pb-8 sm:pt-6
                       lg:px-8 lg:pt-8
                       transition-[padding] duration-300 ease-in-out"
          >
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;





// import React, { useEffect } from 'react';
// import { Outlet, useLocation } from 'react-router-dom';
// import AdminSidebar from './AdminSidebar';

// const AdminLayout = () => {
//   const { pathname } = useLocation();

//   // ─── Scroll the content area back to top on every navigation ──
//   // Without this, switching admin pages keeps the previous page's
//   // scroll position, which feels broken on long tables/forms.
//   useEffect(() => {
//     window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
//   }, [pathname]);

//   return (
//     <div className="flex min-h-screen border-t-2 border-gray-200 bg-gray-50">
//       <AdminSidebar />

//       <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden">
//         {/* ─── Content wrapper ─────────────────────────────
//             Responsive padding that scales up with viewport size,
//             plus extra bottom padding on mobile so content never
//             sits underneath the floating menu button. ── */}
//         <div className="px-3 py-4 pb-24 xs:px-4 sm:px-6 sm:py-6 sm:pb-6 lg:px-8 lg:py-8 max-w-[1600px] mx-auto w-full transition-[padding] duration-300 ease-in-out">
//           <Outlet />
//         </div>
//       </main>
//     </div>
//   );
// };

// export default AdminLayout;
