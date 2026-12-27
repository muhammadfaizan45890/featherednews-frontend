import React, { useEffect, useState, useCallback } from "react";
import { NavLink, useNavigate, Link } from "react-router-dom";
import {
  LogOut, ChevronLeft, ChevronRight, Feather, Users,
  MousePointerSquareDashed, Sliders, MessagesSquare, AlignEndVertical,
  Globe, Music, DollarSign, X, Menu, Home,
} from "lucide-react";
import { getData } from "@/context/userContext";

const NAVBAR_HEIGHT = 0;

const menuItems = [
  { title: "Users",             icon: Users,                     path: "/admin/dashboard" },
  { title: "Create Posts",      icon: MousePointerSquareDashed,  path: "/admin/create-posts" },
  { title: "Hero Slides",       icon: Sliders,                   path: "/admin/admin-hero" },
  { title: "Messages",          icon: MessagesSquare,            path: "/admin/admin-messages" },
  { title: "Advertise Inquiry", icon: AlignEndVertical,          path: "/admin/admin-advertise" },
  { title: "Featured",          icon: Globe,                     path: "/admin/admin-featured" },
  { title: "Audio",             icon: Music,                     path: "/admin/admin-audio" },
  { title: "Advertisements",    icon: DollarSign,                path: "/admin/advertisements" },
];

const AdminSidebar = () => {
  const navigate = useNavigate();
  const { setUser } = getData();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  /* ── Responsive detection ───────────────────────────── */
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const apply = () => {
      setIsMobile(mq.matches);
      if (mq.matches) setCollapsed(false);
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  /* ── Lock body scroll when mobile drawer open ───────── */
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  /* ── Close drawer on Escape ─────────────────────────── */
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && setMobileOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const closeMobile = useCallback(() => setMobileOpen(false), []);

  const logoutHandler = () => {
    localStorage.clear();
    setUser(null);
    navigate("/login", { replace: true });
  };

  /* ── Sidebar width ──────────────────────────────────── */
  const width = isMobile ? 280 : collapsed ? 84 : 280;
  const isCollapsedDesktop = collapsed && !isMobile;

  return (
    <>
      {/* ── Mobile hamburger (floating, bottom-left) ───── */}
      {isMobile && !mobileOpen && (
        <button
          onClick={() => setMobileOpen(true)}
          aria-label="Open admin menu"
          className="fixed bottom-5 left-5 z-40 grid h-12 w-12 place-items-center
                     rounded-full bg-black text-white shadow-xl shadow-black/25
                     active:scale-95 transition-transform"
        >
          <Menu size={22} />
        </button>
      )}

      {/* ── Backdrop ───────────────────────────────────── */}
      <div
        onClick={closeMobile}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-black/50 backdrop-blur-sm transition-opacity duration-300
                    ${mobileOpen ? "opacity-100 visible" : "opacity-0 invisible"}`}
      />

      {/* ── Sidebar ────────────────────────────────────── */}
      <aside
        style={{
          top: isMobile ? 0 : NAVBAR_HEIGHT,
          height: isMobile ? "100dvh" : `calc(100dvh - ${NAVBAR_HEIGHT}px)`,
          width,
        }}
        className={`
          fixed left-0 z-50 flex flex-col
          border-r border-gray-200 bg-white
          transition-[transform,width] duration-300 ease-in-out
          ${isMobile && !mobileOpen ? "-translate-x-full" : "translate-x-0"}
        `}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-gray-200 px-4 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-black text-white">
              <Feather size={20} />
            </div>
            {(!collapsed || isMobile) && (
              <div className="min-w-0">
                <h1 className="truncate text-sm font-bold text-gray-900">Admin Panel</h1>
                <p className="truncate text-[11px] text-gray-500">Manage your platform</p>
              </div>
            )}
          </div>

          {isMobile ? (
            <button
              onClick={closeMobile}
              aria-label="Close menu"
              className="grid h-9 w-9 place-items-center rounded-xl text-gray-500
                         hover:bg-gray-100 hover:text-gray-900 transition-colors"
            >
              <X size={18} />
            </button>
          ) : collapsed ? (
            <button
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              className="absolute -right-3 top-7 grid h-7 w-7 place-items-center rounded-full
                         bg-black text-white shadow-lg hover:bg-gray-800 transition-colors"
            >
              <ChevronRight size={16} />
            </button>
          ) : (
            <button
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              className="grid h-9 w-9 place-items-center rounded-xl text-gray-400
                         hover:bg-gray-100 hover:text-gray-700 transition-colors"
            >
              <ChevronLeft size={18} />
            </button>
          )}
        </div>

        {/* Menu */}
        <nav
          aria-label="Admin navigation"
          className="flex-1 space-y-1 overflow-y-auto px-3 py-4
                     [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5
                     [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-gray-300"
        >
          {menuItems.map(({ title, icon: Icon, path }) => (
            <NavLink
              key={path}
              to={path}
              onClick={closeMobile}
              className={({ isActive }) => `
                group relative flex items-center gap-3 rounded-xl px-3.5 py-3
                text-sm font-medium transition-all duration-200
                ${isCollapsedDesktop ? "justify-center" : ""}
                ${isActive
                  ? "bg-gray-900 text-white shadow-sm"
                  : "text-gray-600 hover:bg-gray-100 hover:text-black"}
              `}
            >
              <Icon size={20} className="shrink-0" />
              {!isCollapsedDesktop && <span className="truncate">{title}</span>}

              {isCollapsedDesktop && (
                <span
                  role="tooltip"
                  className="pointer-events-none absolute left-full z-50 ml-3 whitespace-nowrap
                             rounded-lg bg-gray-900 px-3 py-1.5 text-xs font-medium text-white
                             opacity-0 shadow-lg transition-opacity duration-200
                             group-hover:opacity-100 group-focus-visible:opacity-100"
                >
                  {title}
                </span>
              )}
            </NavLink>
          ))}

          {/* Divider */}
          <div className="my-2 border-t border-gray-100" />

          {/* Go to Home Page */}
          <Link
            to="/"
            onClick={closeMobile}
            className={`
              group relative flex items-center gap-3 rounded-xl px-3.5 py-3
              text-sm font-medium text-gray-600 transition-all duration-200
              hover:bg-gray-100 hover:text-black
              ${isCollapsedDesktop ? "justify-center" : ""}
            `}
          >
            <Home size={20} className="shrink-0" />
            {!isCollapsedDesktop && <span className="truncate">Go to Home</span>}

            {isCollapsedDesktop && (
              <span
                role="tooltip"
                className="pointer-events-none absolute left-full z-50 ml-3 whitespace-nowrap
                           rounded-lg bg-gray-900 px-3 py-1.5 text-xs font-medium text-white
                           opacity-0 shadow-lg transition-opacity duration-200
                           group-hover:opacity-100 group-focus-visible:opacity-100"
              >
                Go to Home
              </span>
            )}
          </Link>
        </nav>

        {/* Footer / Actions */}
        <div className="space-y-1 border-t border-gray-200 p-3">
          {/* Quick Home button in footer */}
          <Link
            to="/"
            onClick={closeMobile}
            className={`
              group relative flex w-full items-center gap-3 rounded-xl px-3.5 py-3
              text-sm font-medium text-gray-600 transition-all duration-200
              hover:bg-gray-100 hover:text-black
              ${isCollapsedDesktop ? "justify-center" : ""}
            `}
          >
            <Home size={20} className="shrink-0" />
            {!isCollapsedDesktop && <span>Back to Home</span>}
            {isCollapsedDesktop && (
              <span className="pointer-events-none absolute left-full z-50 ml-3 whitespace-nowrap
                               rounded-lg bg-gray-900 px-3 py-1.5 text-xs font-medium text-white
                               opacity-0 shadow-lg transition-opacity duration-200
                               group-hover:opacity-100">
                Back to Home
              </span>
            )}
          </Link>

          {/* Logout */}
          <button
            onClick={logoutHandler}
            className={`
              group relative flex w-full items-center gap-3 rounded-xl px-3.5 py-3
              text-sm font-medium text-red-600 transition-all duration-200
              hover:bg-red-50 hover:text-red-700
              ${isCollapsedDesktop ? "justify-center" : ""}
            `}
          >
            <LogOut size={20} className="shrink-0" />
            {!isCollapsedDesktop && <span>Logout</span>}
            {isCollapsedDesktop && (
              <span className="pointer-events-none absolute left-full z-50 ml-3 whitespace-nowrap
                               rounded-lg bg-gray-900 px-3 py-1.5 text-xs font-medium text-white
                               opacity-0 shadow-lg transition-opacity duration-200
                               group-hover:opacity-100">
                Logout
              </span>
            )}
          </button>
        </div>
      </aside>

      {/* ── Spacer for desktop layout ──────────────────── */}
      {!isMobile && (
        <div
          aria-hidden="true"
          style={{ width }}
          className="shrink-0 transition-[width] duration-300 ease-in-out"
        />
      )}
    </>
  );
};

export default AdminSidebar;








// import React, { useEffect, useState } from "react";
// import { NavLink, useNavigate } from "react-router-dom";

// import {
//   Users,
//   LogOut,
//   ChevronLeft,
//   ChevronRight,
//   Feather,
//   Sliders,
//   MousePointerSquareDashed,
//   MessagesSquare,
//   AlignEndVertical,
//   Globe,
//   Music,
//   DollarSign,
//   Menu,
// } from "lucide-react";

// import { getData } from "@/context/userContext";

// /* Floating label shown beside an icon when the rail is collapsed */
// const Tooltip = ({ label }) => (
//   <span
//     role="tooltip"
//     className="
//       hidden md:block
//       absolute left-full top-1/2 -translate-y-1/2 ml-5 px-3 py-1.5
//       bg-gray-900 text-white text-xs font-medium
//       rounded-lg shadow-xl whitespace-nowrap
//       opacity-0 -translate-x-1 pointer-events-none z-50
//       transition-all duration-200
//       group-hover:opacity-100 group-hover:translate-x-0
//       group-focus-visible:opacity-100 group-focus-visible:translate-x-0
//       before:absolute before:-left-1 before:top-1/2 before:-translate-y-1/2
//       before:h-2 before:w-2 before:rotate-45 before:bg-gray-900
//     "
//   >
//     {label}
//   </span>
// );

// const AdminSidebar = () => {
//   const navigate = useNavigate();
//   const { setUser } = getData();

//   const NAVBAR_HEIGHT = 64;

//   // Start in the correct state so the drawer doesn't flash open on small screens
//   const [collapsed, setCollapsed] = useState(() => window.innerWidth < 1024);
//   const [, setIsMobile] = useState(false);

//   // Responsive collapse
//   useEffect(() => {
//     const handleResize = () => {
//       const mobile = window.innerWidth < 1024;
//       setIsMobile(mobile);
//       if (mobile) {
//         setCollapsed(true);
//       } else {
//         setCollapsed(false);
//       }
//     };

//     handleResize();
//     window.addEventListener("resize", handleResize);
//     return () => window.removeEventListener("resize", handleResize);
//   }, []);

//   const menuItems = [
//     {
//       title: "Users",
//       icon: <Users size={20} />,
//       path: "/admin/dashboard",
//     },
//     {
//       title: "Create Posts",
//       icon: <MousePointerSquareDashed size={20} />,
//       path: "/admin/create-posts",
//     },
//     {
//       title: "Hero Slides",
//       icon: <Sliders size={20} />,
//       path: "/admin/admin-hero",
//     },
//     {
//       title: "Messages",
//       icon: <MessagesSquare size={20} />,
//       path: "/admin/admin-messages",
//     },
//     {
//       title: "Advertise Inquiry",
//       icon: <AlignEndVertical size={20} />,
//       path: "/admin/admin-advertise",
//     },
//     {
//       title: "Featured",
//       icon: <Globe size={20} />,
//       path: "/admin/admin-featured",
//     },
//     {
//       title: "Audio",
//       icon: <Music size={20} />,
//       path: "/admin/admin-audio",
//     },
//     {
//       title: "Advertisements",
//       icon: <DollarSign size={20} />,
//       path: "/admin/advertisements",
//     },
//   ];

//   const logoutHandler = () => {
//     localStorage.clear();
//     setUser(null);
//     navigate("/login", { replace: true });
//   };

//   // On phones and tablets the open sidebar overlays the page, so close it after a tap
//   const closeOnSmallScreen = () => {
//     if (window.innerWidth < 1024) setCollapsed(true);
//   };

//   // Tooltips need visible overflow; short screens need scrolling instead
//   const menuOverflow = collapsed
//     ? "overflow-y-auto md:[@media(min-height:700px)]:overflow-visible"
//     : "overflow-y-auto";

//   return (
//     <>
//       {/* ─── Mobile open button ─────────────────────────── */}
//       {collapsed && (
//         <button
//           type="button"
//           onClick={() => setCollapsed(false)}
//           className="
//             md:hidden fixed left-4 z-40
//             bottom-[calc(1rem+env(safe-area-inset-bottom))]
//             flex h-14 w-14 items-center justify-center rounded-full
//             bg-gray-900 text-white shadow-xl shadow-gray-900/30
//             ring-4 ring-white/80 transition-transform active:scale-95
//           "
//           aria-label="Open admin menu"
//         >
//           <Menu size={22} />
//         </button>
//       )}

//       {/* ─── Backdrop (phones & tablets) ─────────────────── */}
//       <div
//         onClick={() => setCollapsed(true)}
//         aria-hidden="true"
//         style={{ top: NAVBAR_HEIGHT }}
//         className={`
//           lg:hidden fixed inset-x-0 bottom-0 z-30
//           bg-gray-900/40 backdrop-blur-sm
//           transition-opacity duration-300
//           ${collapsed ? "opacity-0 pointer-events-none" : "opacity-100"}
//         `}
//       />

//       {/* ─── Sidebar ─────────────────────────────────────── */}
//       <aside
//         style={{
//           top: NAVBAR_HEIGHT,
//           height: `calc(100dvh - ${NAVBAR_HEIGHT}px)`,
//         }}
//         className={`
//           fixed left-0 z-40
//           flex flex-col
//           text-gray-900 border-r border-gray-200/80
//           bg-gradient-to-b from-white via-white to-gray-50
//           transition-all duration-300 ease-in-out
//           ${
//             collapsed
//               ? "w-[280px] max-w-[85vw] md:w-[80px] -translate-x-full md:translate-x-0 max-md:invisible"
//               : "w-[280px] max-w-[85vw] translate-x-0 shadow-2xl lg:shadow-none"
//           }
//         `}
//       >
//         {/* Header */}
//         <div
//           className={`
//             relative flex shrink-0 items-center
//             px-4 py-4 [@media(max-height:500px)]:py-2
//             border-b border-gray-100
//             ${collapsed ? "justify-center" : "justify-between"}
//           `}
//         >
//           <div className="flex min-w-0 items-center gap-3">
//             <div className="relative shrink-0 rounded-2xl bg-gradient-to-br from-gray-700 to-black p-2.5 text-white shadow-lg shadow-gray-900/20">
//               <Feather size={20} />
//               <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
//             </div>
//             {!collapsed && (
//               <div className="min-w-0">
//                 <h1 className="truncate text-sm font-bold tracking-tight text-gray-900">
//                   Admin Panel
//                 </h1>
//                 <p className="truncate text-xs text-gray-500">Content management</p>
//               </div>
//             )}
//           </div>

//           {!collapsed && (
//             <button
//               type="button"
//               onClick={() => setCollapsed(true)}
//               className="shrink-0 rounded-lg border border-gray-200 bg-white p-1.5 text-gray-400 shadow-sm transition-colors hover:border-gray-300 hover:text-gray-900"
//               aria-label="Collapse sidebar"
//             >
//               <ChevronLeft size={18} />
//             </button>
//           )}

//           {collapsed && (
//             <button
//               type="button"
//               onClick={() => setCollapsed(false)}
//               className="hidden md:block absolute -right-3 top-1/2 -translate-y-1/2 z-10 rounded-full bg-gray-900 p-1 text-white shadow-md ring-2 ring-white transition-transform hover:scale-110"
//               aria-label="Expand sidebar"
//             >
//               <ChevronRight size={14} />
//             </button>
//           )}
//         </div>

//         {/* Menu */}
//         <nav
//           aria-label="Admin navigation"
//           className={`min-h-0 flex-1 space-y-1 overscroll-contain px-3 py-3 ${menuOverflow}`}
//         >
//           {!collapsed && (
//             <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-widest text-gray-400">
//               Manage
//             </p>
//           )}

//           {menuItems.map((item) => (
//             <NavLink
//               key={item.path}
//               to={item.path}
//               onClick={closeOnSmallScreen}
//               aria-label={collapsed ? item.title : undefined}
//               className={({ isActive }) => `
//                 group relative flex min-h-[44px] items-center gap-3 rounded-xl
//                 outline-none transition-all duration-200
//                 focus-visible:ring-2 focus-visible:ring-gray-900
//                 ${collapsed ? "justify-center px-2" : "justify-start px-3"}
//                 ${
//                   isActive
//                     ? "bg-gray-900 text-white shadow-md shadow-gray-900/20"
//                     : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
//                 }
//               `}
//             >
//               <span className="shrink-0 transition-transform duration-200 group-hover:scale-110">
//                 {item.icon}
//               </span>
//               {!collapsed && (
//                 <>
//                   <span className="truncate text-sm font-medium">{item.title}</span>
//                   <ChevronRight
//                     size={14}
//                     className="ml-auto shrink-0 -translate-x-1 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-60"
//                   />
//                 </>
//               )}
//               {collapsed && <Tooltip label={item.title} />}
//             </NavLink>
//           ))}
//         </nav>

//         {/* Footer – Logout */}
//         <div className="shrink-0 border-t border-gray-100 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] [@media(max-height:500px)]:py-1.5">
//           <button
//             type="button"
//             onClick={logoutHandler}
//             aria-label={collapsed ? "Logout" : undefined}
//             className={`
//               group relative flex min-h-[44px] w-full items-center gap-3 rounded-xl
//               text-red-600 outline-none transition-all duration-200
//               hover:bg-red-50 hover:text-red-700
//               focus-visible:ring-2 focus-visible:ring-red-500
//               ${collapsed ? "justify-center px-2" : "justify-start px-3"}
//             `}
//           >
//             <LogOut
//               size={20}
//               className="shrink-0 transition-transform duration-200 group-hover:-translate-x-0.5"
//             />
//             {!collapsed && <span className="text-sm font-medium">Logout</span>}
//             {collapsed && <Tooltip label="Logout" />}
//           </button>
//         </div>
//       </aside>

//       {/* ─── Spacer – keeps content from hiding behind sidebar ─── */}
//       <div
//         aria-hidden="true"
//         className={`
//           shrink-0 transition-all duration-300
//           ${collapsed ? "w-0 md:w-[80px]" : "w-0 md:w-[80px] lg:w-[280px]"}
//         `}
//       />
//     </>
//   );
// };

// export default AdminSidebar;











// // import React, { useEffect, useState } from "react";
// // import { NavLink, useNavigate } from "react-router-dom";

// // import {
// //   LayoutDashboard,
// //   User,
// //   BookOpen,
// //   Heart,
// //   Settings,
// //   LogOut,
// //   ChevronLeft,
// //   ChevronRight,
// //   ShieldCheck,
// //   BookKeyIcon,
// //   DollarSignIcon,
// //   BookCheck,
// //   Book,
// //   GraduationCap,
// //   CircleDashed,
// //   Users,
// //   Play,
// //   Pencil,
// //   Award,
// //   BookA,
// //   Feather,
// //   Sliders,
// //   Sheet,
// //   MousePointerSquareDashed,
// //   MessagesSquare,
// //   AlignEndVertical,
// //   Globe,
// //   Music,
// //   DollarSign// ✅ use Globe from lucide-react instead of FaEarthAsia
// // } from "lucide-react";

// // // If you prefer react-icons/fa6, uncomment this and remove Globe above:
// // // import { FaEarthAsia } from "react-icons/fa6";

// // import { getData } from "@/context/userContext";

// // const AdminSidebar = () => {
// //   const navigate = useNavigate();
// //   const { setUser } = getData();

// //   const NAVBAR_HEIGHT = 64;

// //   const [collapsed, setCollapsed] = useState(false);
// //   const [, setIsMobile] = useState(false);

// //   // Responsive collapse
// //   useEffect(() => {
// //     const handleResize = () => {
// //       const mobile = window.innerWidth < 1024;
// //       setIsMobile(mobile);
// //       if (mobile) {
// //         setCollapsed(true);
// //       } else {
// //         setCollapsed(false);
// //       }
// //     };

// //     handleResize();
// //     window.addEventListener("resize", handleResize);
// //     return () => window.removeEventListener("resize", handleResize);
// //   }, []);

// //   const menuItems = [
// //     {
// //       title: "Users",
// //       icon: <Users size={20} />,
// //       path: "/admin/dashboard"
// //     },
// //     {
// //       title: "Create Posts",
// //       icon: <MousePointerSquareDashed size={20} />,
// //       path: "/admin/create-posts"
// //     },
// //     {
// //       title: "Hero Slides",
// //       icon: <Sliders size={20} />,
// //       path: "/admin/admin-hero"
// //     },
// //     {
// //       title: "Messages",
// //       icon: <MessagesSquare size={20} />,
// //       path: "/admin/admin-messages"
// //     },
// //     {
// //       title: "Advertise Inquiry",
// //       icon: <AlignEndVertical size={20} />,
// //       path: "/admin/admin-advertise"
// //     },
// //     {
// //       title: "Featured",
// //       icon: <Globe size={20} />, // ✅ changed from FaEarthAsia to Globe
// //       path: "/admin/admin-featured"
// //     },
// //             {
// //       title: "Audio",
// //       icon: <Music size={20} />,
// //       path: "/admin/admin-audio"
// //     },
// //         {
// //       title: "Advertisements",
// //       icon: <DollarSign size={20} />,
// //       path: "/admin/advertisements"
// //     },
// //   ];

// //   const logoutHandler = () => {
// //     localStorage.clear();
// //     setUser(null);
// //     navigate("/login", { replace: true });
// //     // ✅ remove window.location.reload() – navigation already handles redirect
// //   };

// //   return (
// //     <>
// //       {/* ─── Sidebar ─────────────────────────────────────── */}
// //       <aside
// //         style={{
// //           top: NAVBAR_HEIGHT,
// //           height: `calc(100vh - ${NAVBAR_HEIGHT}px)`,
// //         }}
// //         className={`
// //           fixed left-0
// //           text-gray-900
// //           border-r border-gray-200
// //           flex flex-col
// //           transition-all duration-300 ease-in-out
// //           bg-white
// //           ${collapsed ? "w-[80px]" : "w-[280px]"}
// //         `}
// //       >
// //         {/* Header */}
// //         <div
// //           className={`
// //             flex items-center
// //             px-4 py-5
// //             border-b border-gray-200
// //             ${collapsed ? "justify-center" : "justify-between"}
// //           `}
// //         >
// //           <div className="flex items-center gap-3">
// //             <div className="bg-black text-white p-2 rounded-full">
// //               <Feather size={20} />
// //             </div>
// //             {!collapsed && (
// //               <div>
// //                 <h1 className="font-bold text-sm text-gray-900">Admin Panel</h1>
// //               </div>
// //             )}
// //           </div>

// //           {!collapsed && (
// //             <button
// //               onClick={() => setCollapsed(true)}
// //               className="text-gray-400 hover:text-gray-700 transition-colors"
// //               aria-label="Collapse sidebar"
// //             >
// //               <ChevronLeft size={18} />
// //             </button>
// //           )}

// //           {collapsed && (
// //             <button
// //               onClick={() => setCollapsed(false)}
// //               className="absolute -right-3 top-6 bg-black text-white rounded-full p-1 hover:bg-gray-800 transition-colors"
// //               aria-label="Expand sidebar"
// //             >
// //               <ChevronRight size={16} />
// //             </button>
// //           )}
// //         </div>

// //         {/* Menu */}
// //         <div
// //           className={`
// //             flex-1 px-3 py-4 space-y-1
// //             ${collapsed ? "overflow-hidden" : "overflow-y-auto"}
// //           `}
// //         >
// //           {menuItems.map((item) => (
// //             <NavLink
// //               key={item.path}
// //               to={item.path}
// //               className={({ isActive }) => `
// //                 flex items-center
// //                 ${collapsed ? "justify-center" : "justify-start"}
// //                 gap-3
// //                 px-4 py-3
// //                 rounded-xl
// //                 transition-all duration-200
// //                 ${isActive
// //                   ? "bg-gray-100 text-black"
// //                   : "text-gray-700 hover:bg-gray-50 hover:text-black"
// //                 }
// //                 ${collapsed ? "relative group" : ""}
// //               `}
// //             >
// //               <span className="flex-shrink-0">{item.icon}</span>
// //               {!collapsed && (
// //                 <span className="text-sm font-medium">{item.title}</span>
// //               )}
// //               {collapsed && (
// //                 <span className="
// //                   absolute left-full ml-4 px-3 py-1.5
// //                   bg-gray-900 text-white text-xs font-medium
// //                   rounded-lg shadow-lg
// //                   opacity-0 group-hover:opacity-100
// //                   transition-opacity duration-200
// //                   whitespace-nowrap
// //                   pointer-events-none
// //                   z-50
// //                 ">
// //                   {item.title}
// //                 </span>
// //               )}
// //             </NavLink>
// //           ))}
// //         </div>

// //         {/* Footer – Logout */}
// //         <div className="border-t border-gray-200 p-3">
// //           <button
// //             onClick={logoutHandler}
// //             className={`
// //               w-full flex items-center
// //               ${collapsed ? "justify-center" : "justify-start"}
// //               gap-3
// //               px-4 py-3
// //               rounded-xl
// //               text-red-600 hover:text-red-700
// //               hover:bg-red-50
// //               transition-all duration-200
// //               ${collapsed ? "relative group" : ""}
// //             `}
// //           >
// //             <LogOut size={20} />
// //             {!collapsed && <span className="text-sm font-medium">Logout</span>}
// //             {collapsed && (
// //               <span className="
// //                 absolute left-full ml-4 px-3 py-1.5
// //                 bg-gray-900 text-white text-xs font-medium
// //                 rounded-lg shadow-lg
// //                 opacity-0 group-hover:opacity-100
// //                 transition-opacity duration-200
// //                 whitespace-nowrap
// //                 pointer-events-none
// //                 z-50
// //               ">
// //                 Logout
// //               </span>
// //             )}
// //           </button>
// //         </div>
// //       </aside>

// //       {/* ─── Spacer – keeps content from hiding behind sidebar ─── */}
// //       <div
// //         className={`
// //           transition-all duration-300
// //           ${collapsed ? "w-[80px]" : "w-[280px]"}
// //         `}
// //       />
// //     </>
// //   );
// // };

// // export default AdminSidebar;
