import { Link, useLocation } from "react-router-dom";
import { SidebarTrigger } from "@/components/ui/sidebar";

import ProfileMenu from "@/layouts/UserProfileMenu";
import NeuraLogo from "@/layouts/NeuraLogo";
import NotificationCenter from "@/features/notifications/components/NotificationCenter";
import SearchTrigger from "@/features/search/components/SearchTrigger";
import { hidesDock } from "@/layouts/bottomChrome";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

// App bar: brand at the start (phones), actions at the end.
// On phones the dock's Menu slot opens the sidebar, so the trigger only shows where there is no dock.
function Header() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const hasDock = !hidesDock(pathname);

  return (
    <header
      className={cn(
        "flex h-12 w-full items-center justify-between gap-2 border-b pe-2 md:px-3",
        hasDock ? "ps-3" : "ps-2",
      )}
    >
      <div className="flex min-w-0 items-center gap-1.5">
        <SidebarTrigger className={cn("size-8", hasDock && "max-md:hidden")} />
        <Link to="/" className="flex items-center gap-2 md:hidden" aria-label={t("nav.homeLink")}>
          <NeuraLogo />
          <span className="text-[17px] font-bold tracking-tight">Neura</span>
        </Link>
      </div>

      {/* Search bar on md+ (icon on phones), then same-size ghost icon buttons */}
      <div className="flex items-center gap-1">
        <SearchTrigger variant="bar" className="me-1 hidden w-56 md:flex lg:w-64" />
        <SearchTrigger variant="icon" className="md:hidden" />
        <NotificationCenter />
        <ProfileMenu />
      </div>
    </header>
  );
}

export default Header;
