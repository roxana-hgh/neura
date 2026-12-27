import { Outlet, ScrollRestoration, useLocation } from "react-router-dom";
import { SidebarProvider } from "@/components/ui/sidebar";
import SidebarNav from "@/layouts/SidebarNav";
import Header from "@/layouts/Header";
import { Toaster } from "@/components/ui/sonner";
import NotificationWatcher from "@/features/notifications/components/NotificationWatcher";
import GlobalSearch from "@/features/search/components/GlobalSearch";
import MobileDock from "@/layouts/MobileDock";
import CaptureBar from "@/layouts/CaptureBar";
import {
  CAPTURE_SPACE_CLASS, COMPOSER_SPACE_CLASS, DOCK_SPACE_CLASS, hasComposer, hidesDock, showsCaptureBar,
} from "@/layouts/bottomChrome";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/hooks/useLanguage";

// toasts float above the phone dock and the capture bar (both variables are set on the wrapper below)
const TOAST_OFFSET = { bottom: "calc(max(24px, var(--dock-space, 1.25rem)) + var(--capture-space, 0px))" };
const TOAST_MOBILE_OFFSET = { bottom: "calc(max(16px, var(--dock-space, 1.25rem)) + var(--capture-space, 0px))" };

function AppLayout() {
  const { pathname } = useLocation();
  const { dir } = useLanguage();
  const captureBar = showsCaptureBar(pathname);

  return (
    <SidebarProvider>
      <ScrollRestoration />
      <SidebarNav />
      <div
        className={cn(
          "group/app flex min-h-svh w-full min-w-0 flex-col",
          !hidesDock(pathname) && DOCK_SPACE_CLASS,
          captureBar && CAPTURE_SPACE_CLASS,
          hasComposer(pathname) && COMPOSER_SPACE_CLASS,
        )}
      >
        <Header />
        {/* with the capture bar, the bar itself keeps the space above the dock */}
        <main className={cn("container mx-auto w-full flex-1 px-3 pt-5 lg:px-6", captureBar ? "pb-4" : "pb-[var(--dock-space,1.25rem)]")}>
          <Outlet />
        </main>
        <CaptureBar />
        <Toaster
          dir={dir}
          position={dir === "rtl" ? "bottom-left" : "bottom-right"}
          offset={TOAST_OFFSET}
          mobileOffset={TOAST_MOBILE_OFFSET}
        />
        <NotificationWatcher />
        <GlobalSearch />
        <MobileDock />
      </div>
    </SidebarProvider>
  );
}

export default AppLayout;
