import React, { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";

import {
  Users,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Feather,
  Sliders,
  MousePointerSquareDashed,
  MessagesSquare,
  AlignEndVertical,
  Globe,
  Music,
  DollarSign,
  Menu,
} from "lucide-react";

import { getData } from "@/context/userContext";

/* Floating label shown beside an icon when the rail is collapsed */
const Tooltip = ({ label }) => (
  <span
    role="tooltip"
    className="
      hidden md:block
      absolute left-full top-1/2 -translate-y-1/2 ml-5 px-3 py-1.5
      bg-gray-900 text-white text-xs font-medium
      rounded-lg shadow-xl whitespace-nowrap
      opacity-0 -translate-x-1 pointer-events-none z-50
      transition-all duration-200
      group-hover:opacity-100 group-hover:translate-x-0
      group-focus-visible:opacity-100 group-focus-visible:translate-x-0
      before:absolute before:-left-1 before:top-1/2 before:-translate-y-1/2
      before:h-2 before:w-2 before:rotate-45 before:bg-gray-900
    "
  >
    {label}
  </span>
);

const AdminSidebar = () => {
  const navigate = useNavigate();
  const { setUser } = getData();

  const NAVBAR_HEIGHT = 64;

  // Start in the correct state so the drawer doesn't flash open on small screens
  const [collapsed, setCollapsed] = useState(() => window.innerWidth < 1024);
  const [, setIsMobile] = useState(false);

  // Responsive collapse
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      if (mobile) {
        setCollapsed(true);
      } else {
        setCollapsed(false);
      }
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const menuItems = [
    {
      title: "Users",
      icon: <Users size={20} />,
      path: "/admin/dashboard",
    },
    {
      title: "Create Posts",
      icon: <MousePointerSquareDashed size={20} />,
      path: "/admin/create-posts",
    },
    {
      title: "Hero Slides",
      icon: <Sliders size={20} />,
      path: "/admin/admin-hero",
    },
    {
      title: "Messages",
      icon: <MessagesSquare size={20} />,
      path: "/admin/admin-messages",
    },
    {
      title: "Advertise Inquiry",
      icon: <AlignEndVertical size={20} />,
      path: "/admin/admin-advertise",
    },
    {
      title: "Featured",
      icon: <Globe size={20} />,
      path: "/admin/admin-featured",
    },
    {
      title: "Audio",
      icon: <Music size={20} />,
      path: "/admin/admin-audio",
    },
    {
      title: "Advertisements",
      icon: <DollarSign size={20} />,
      path: "/admin/advertisements",
    },
  ];

  const logoutHandler = () => {
    localStorage.clear();
    setUser(null);
    navigate("/login", { replace: true });
  };

  // On phones and tablets the open sidebar overlays the page, so close it after a tap
  const closeOnSmallScreen = () => {
    if (window.innerWidth < 1024) setCollapsed(true);
  };

  // Tooltips need visible overflow; short screens need scrolling instead
  const menuOverflow = collapsed
    ? "overflow-y-auto md:[@media(min-height:700px)]:overflow-visible"
    : "overflow-y-auto";

  return (
    <>
      {/* ─── Mobile open button ─────────────────────────── */}
      {collapsed && (
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="
            md:hidden fixed left-4 z-40
            bottom-[calc(1rem+env(safe-area-inset-bottom))]
            flex h-14 w-14 items-center justify-center rounded-full
            bg-gray-900 text-white shadow-xl shadow-gray-900/30
            ring-4 ring-white/80 transition-transform active:scale-95
          "
          aria-label="Open admin menu"
        >
          <Menu size={22} />
        </button>
      )}

      {/* ─── Backdrop (phones & tablets) ─────────────────── */}
      <div
        onClick={() => setCollapsed(true)}
        aria-hidden="true"
        style={{ top: NAVBAR_HEIGHT }}
        className={`
          lg:hidden fixed inset-x-0 bottom-0 z-30
          bg-gray-900/40 backdrop-blur-sm
          transition-opacity duration-300
          ${collapsed ? "opacity-0 pointer-events-none" : "opacity-100"}
        `}
      />

      {/* ─── Sidebar ─────────────────────────────────────── */}
      <aside
        style={{
          top: NAVBAR_HEIGHT,
          height: `calc(100dvh - ${NAVBAR_HEIGHT}px)`,
        }}
        className={`
          fixed left-0 z-40
          flex flex-col
          text-gray-900 border-r border-gray-200/80
          bg-gradient-to-b from-white via-white to-gray-50
          transition-all duration-300 ease-in-out
          ${
            collapsed
              ? "w-[280px] max-w-[85vw] md:w-[80px] -translate-x-full md:translate-x-0 max-md:invisible"
              : "w-[280px] max-w-[85vw] translate-x-0 shadow-2xl lg:shadow-none"
          }
        `}
      >
        {/* Header */}
        <div
          className={`
            relative flex shrink-0 items-center
            px-4 py-4 [@media(max-height:500px)]:py-2
            border-b border-gray-100
            ${collapsed ? "justify-center" : "justify-between"}
          `}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative shrink-0 rounded-2xl bg-gradient-to-br from-gray-700 to-black p-2.5 text-white shadow-lg shadow-gray-900/20">
              <Feather size={20} />
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <h1 className="truncate text-sm font-bold tracking-tight text-gray-900">
                  Admin Panel
                </h1>
                <p className="truncate text-xs text-gray-500">Content management</p>
              </div>
            )}
          </div>

          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="shrink-0 rounded-lg border border-gray-200 bg-white p-1.5 text-gray-400 shadow-sm transition-colors hover:border-gray-300 hover:text-gray-900"
              aria-label="Collapse sidebar"
            >
              <ChevronLeft size={18} />
            </button>
          )}

          {collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              className="hidden md:block absolute -right-3 top-1/2 -translate-y-1/2 z-10 rounded-full bg-gray-900 p-1 text-white shadow-md ring-2 ring-white transition-transform hover:scale-110"
              aria-label="Expand sidebar"
            >
              <ChevronRight size={14} />
            </button>
          )}
        </div>

        {/* Menu */}
        <nav
          aria-label="Admin navigation"
          className={`min-h-0 flex-1 space-y-1 overscroll-contain px-3 py-3 ${menuOverflow}`}
        >
          {!collapsed && (
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-widest text-gray-400">
              Manage
            </p>
          )}

          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={closeOnSmallScreen}
              aria-label={collapsed ? item.title : undefined}
              className={({ isActive }) => `
                group relative flex min-h-[44px] items-center gap-3 rounded-xl
                outline-none transition-all duration-200
                focus-visible:ring-2 focus-visible:ring-gray-900
                ${collapsed ? "justify-center px-2" : "justify-start px-3"}
                ${
                  isActive
                    ? "bg-gray-900 text-white shadow-md shadow-gray-900/20"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                }
              `}
            >
              <span className="shrink-0 transition-transform duration-200 group-hover:scale-110">
                {item.icon}
              </span>
              {!collapsed && (
                <>
                  <span className="truncate text-sm font-medium">{item.title}</span>
                  <ChevronRight
                    size={14}
                    className="ml-auto shrink-0 -translate-x-1 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-60"
                  />
                </>
              )}
              {collapsed && <Tooltip label={item.title} />}
            </NavLink>
          ))}
        </nav>

        {/* Footer – Logout */}
        <div className="shrink-0 border-t border-gray-100 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] [@media(max-height:500px)]:py-1.5">
          <button
            type="button"
            onClick={logoutHandler}
            aria-label={collapsed ? "Logout" : undefined}
            className={`
              group relative flex min-h-[44px] w-full items-center gap-3 rounded-xl
              text-red-600 outline-none transition-all duration-200
              hover:bg-red-50 hover:text-red-700
              focus-visible:ring-2 focus-visible:ring-red-500
              ${collapsed ? "justify-center px-2" : "justify-start px-3"}
            `}
          >
            <LogOut
              size={20}
              className="shrink-0 transition-transform duration-200 group-hover:-translate-x-0.5"
            />
            {!collapsed && <span className="text-sm font-medium">Logout</span>}
            {collapsed && <Tooltip label="Logout" />}
          </button>
        </div>
      </aside>

      {/* ─── Spacer – keeps content from hiding behind sidebar ─── */}
      <div
        aria-hidden="true"
        className={`
          shrink-0 transition-all duration-300
          ${collapsed ? "w-0 md:w-[80px]" : "w-0 md:w-[80px] lg:w-[280px]"}
        `}
      />
    </>
  );
};

export default AdminSidebar;











// import React, { useEffect, useState } from "react";
// import { NavLink, useNavigate } from "react-router-dom";

// import {
//   LayoutDashboard,
//   User,
//   BookOpen,
//   Heart,
//   Settings,
//   LogOut,
//   ChevronLeft,
//   ChevronRight,
//   ShieldCheck,
//   BookKeyIcon,
//   DollarSignIcon,
//   BookCheck,
//   Book,
//   GraduationCap,
//   CircleDashed,
//   Users,
//   Play,
//   Pencil,
//   Award,
//   BookA,
//   Feather,
//   Sliders,
//   Sheet,
//   MousePointerSquareDashed,
//   MessagesSquare,
//   AlignEndVertical,
//   Globe,
//   Music,
//   DollarSign// ✅ use Globe from lucide-react instead of FaEarthAsia
// } from "lucide-react";

// // If you prefer react-icons/fa6, uncomment this and remove Globe above:
// // import { FaEarthAsia } from "react-icons/fa6";

// import { getData } from "@/context/userContext";

// const AdminSidebar = () => {
//   const navigate = useNavigate();
//   const { setUser } = getData();

//   const NAVBAR_HEIGHT = 64;

//   const [collapsed, setCollapsed] = useState(false);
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
//       path: "/admin/dashboard"
//     },
//     {
//       title: "Create Posts",
//       icon: <MousePointerSquareDashed size={20} />,
//       path: "/admin/create-posts"
//     },
//     {
//       title: "Hero Slides",
//       icon: <Sliders size={20} />,
//       path: "/admin/admin-hero"
//     },
//     {
//       title: "Messages",
//       icon: <MessagesSquare size={20} />,
//       path: "/admin/admin-messages"
//     },
//     {
//       title: "Advertise Inquiry",
//       icon: <AlignEndVertical size={20} />,
//       path: "/admin/admin-advertise"
//     },
//     {
//       title: "Featured",
//       icon: <Globe size={20} />, // ✅ changed from FaEarthAsia to Globe
//       path: "/admin/admin-featured"
//     },
//             {
//       title: "Audio",
//       icon: <Music size={20} />,
//       path: "/admin/admin-audio"
//     },
//         {
//       title: "Advertisements",
//       icon: <DollarSign size={20} />,
//       path: "/admin/advertisements"
//     },
//   ];

//   const logoutHandler = () => {
//     localStorage.clear();
//     setUser(null);
//     navigate("/login", { replace: true });
//     // ✅ remove window.location.reload() – navigation already handles redirect
//   };

//   return (
//     <>
//       {/* ─── Sidebar ─────────────────────────────────────── */}
//       <aside
//         style={{
//           top: NAVBAR_HEIGHT,
//           height: `calc(100vh - ${NAVBAR_HEIGHT}px)`,
//         }}
//         className={`
//           fixed left-0
//           text-gray-900
//           border-r border-gray-200
//           flex flex-col
//           transition-all duration-300 ease-in-out
//           bg-white
//           ${collapsed ? "w-[80px]" : "w-[280px]"}
//         `}
//       >
//         {/* Header */}
//         <div
//           className={`
//             flex items-center
//             px-4 py-5
//             border-b border-gray-200
//             ${collapsed ? "justify-center" : "justify-between"}
//           `}
//         >
//           <div className="flex items-center gap-3">
//             <div className="bg-black text-white p-2 rounded-full">
//               <Feather size={20} />
//             </div>
//             {!collapsed && (
//               <div>
//                 <h1 className="font-bold text-sm text-gray-900">Admin Panel</h1>
//               </div>
//             )}
//           </div>

//           {!collapsed && (
//             <button
//               onClick={() => setCollapsed(true)}
//               className="text-gray-400 hover:text-gray-700 transition-colors"
//               aria-label="Collapse sidebar"
//             >
//               <ChevronLeft size={18} />
//             </button>
//           )}

//           {collapsed && (
//             <button
//               onClick={() => setCollapsed(false)}
//               className="absolute -right-3 top-6 bg-black text-white rounded-full p-1 hover:bg-gray-800 transition-colors"
//               aria-label="Expand sidebar"
//             >
//               <ChevronRight size={16} />
//             </button>
//           )}
//         </div>

//         {/* Menu */}
//         <div
//           className={`
//             flex-1 px-3 py-4 space-y-1
//             ${collapsed ? "overflow-hidden" : "overflow-y-auto"}
//           `}
//         >
//           {menuItems.map((item) => (
//             <NavLink
//               key={item.path}
//               to={item.path}
//               className={({ isActive }) => `
//                 flex items-center
//                 ${collapsed ? "justify-center" : "justify-start"}
//                 gap-3
//                 px-4 py-3
//                 rounded-xl
//                 transition-all duration-200
//                 ${isActive
//                   ? "bg-gray-100 text-black"
//                   : "text-gray-700 hover:bg-gray-50 hover:text-black"
//                 }
//                 ${collapsed ? "relative group" : ""}
//               `}
//             >
//               <span className="flex-shrink-0">{item.icon}</span>
//               {!collapsed && (
//                 <span className="text-sm font-medium">{item.title}</span>
//               )}
//               {collapsed && (
//                 <span className="
//                   absolute left-full ml-4 px-3 py-1.5
//                   bg-gray-900 text-white text-xs font-medium
//                   rounded-lg shadow-lg
//                   opacity-0 group-hover:opacity-100
//                   transition-opacity duration-200
//                   whitespace-nowrap
//                   pointer-events-none
//                   z-50
//                 ">
//                   {item.title}
//                 </span>
//               )}
//             </NavLink>
//           ))}
//         </div>

//         {/* Footer – Logout */}
//         <div className="border-t border-gray-200 p-3">
//           <button
//             onClick={logoutHandler}
//             className={`
//               w-full flex items-center
//               ${collapsed ? "justify-center" : "justify-start"}
//               gap-3
//               px-4 py-3
//               rounded-xl
//               text-red-600 hover:text-red-700
//               hover:bg-red-50
//               transition-all duration-200
//               ${collapsed ? "relative group" : ""}
//             `}
//           >
//             <LogOut size={20} />
//             {!collapsed && <span className="text-sm font-medium">Logout</span>}
//             {collapsed && (
//               <span className="
//                 absolute left-full ml-4 px-3 py-1.5
//                 bg-gray-900 text-white text-xs font-medium
//                 rounded-lg shadow-lg
//                 opacity-0 group-hover:opacity-100
//                 transition-opacity duration-200
//                 whitespace-nowrap
//                 pointer-events-none
//                 z-50
//               ">
//                 Logout
//               </span>
//             )}
//           </button>
//         </div>
//       </aside>

//       {/* ─── Spacer – keeps content from hiding behind sidebar ─── */}
//       <div
//         className={`
//           transition-all duration-300
//           ${collapsed ? "w-[80px]" : "w-[280px]"}
//         `}
//       />
//     </>
//   );
// };

// export default AdminSidebar;
