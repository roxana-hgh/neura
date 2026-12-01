import { Outlet, ScrollRestoration, useLocation } from "react-router-dom";
import { SidebarProvider } from "@/components/ui/sidebar";
import SidebarNav from "@/layouts/SidebarNav";
import Header from "@/layouts/Header";
import { Toaster } from "@/components/ui/sonner";
import NotificationWatcher from "@/features/notifications/components/NotificationWatcher";
import GlobalSearch from "@/features/search/components/GlobalSearch";
import QuickAccessFab from "@/layouts/QuickAccessFab";
import MobileDock from "@/layouts/MobileDock";
import { DOCK_SPACE_CLASS, hidesDock } from "@/layouts/bottomChrome";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/hooks/useLanguage";

// toasts float above the phone dock (`--dock-space` is set on the wrapper below)
const TOAST_OFFSET = { bottom: "max(24px, var(--dock-space, 1.25rem))" };
const TOAST_MOBILE_OFFSET = { bottom: "max(16px, var(--dock-space, 1.25rem))" };

function AppLayout() {
  const { pathname } = useLocation();
  const { dir } = useLanguage();

  return (
    <SidebarProvider>
      <ScrollRestoration />
      <SidebarNav />
      <div className={cn("w-full", !hidesDock(pathname) && DOCK_SPACE_CLASS)}>
        <Header />
        <main className="container mx-auto w-full px-3 pt-5 pb-[var(--dock-space,1.25rem)] lg:px-6">
          <Outlet />
        </main>
        <Toaster
          dir={dir}
          position={dir === "rtl" ? "bottom-left" : "bottom-right"}
          offset={TOAST_OFFSET}
          mobileOffset={TOAST_MOBILE_OFFSET}
        />
        <NotificationWatcher />
        <GlobalSearch />
        <MobileDock />
        <QuickAccessFab />
      </div>
    </SidebarProvider>
  );
}

export default AppLayout;
