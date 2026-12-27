import { User, LogOut, CircleUser, SettingsIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { authClient } from "@/lib/auth-client";
import { forgetDailyBriefing } from "@/features/assistant/hooks/useDailyBriefing";
import { detachPushOnSignOut } from "@/features/notifications/lib/push";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

function ProfileMenu() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: session } = authClient.useSession();  

  const handleLogout = async () => {
    await detachPushOnSignOut();
    await authClient.signOut();
    forgetDailyBriefing();
    navigate("/login");
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t("accountMenu.label")} className="size-8">
          <CircleUser className="size-4.5 sm:size-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>
          <div className="flex gap-2 items-center">
            <Avatar size="sm">
              {/* <AvatarImage src="https://github.com/shadcn.png" /> */}
              <AvatarFallback className="text-xs">{session?.user?.name.slice(0,2)}</AvatarFallback>
            </Avatar>
            <span dir="auto" className="text-sm">{session?.user?.name}</span>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => navigate("/settings")}>
          <User className="me-px h-4 w-4" />
          <span className="text-sm">{t("accountMenu.account")}</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => navigate("/settings")}>
          <SettingsIcon className="me-px h-4 w-4" />
          <span className="text-sm">{t("accountMenu.settings")}</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={handleLogout}
          className="text-red-500 focus:text-red-600"
        >
          <LogOut className="me-px h-4 w-4 text-red-500" />
          <span className="text-sm">{t("accountMenu.logout")}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default ProfileMenu;