import type { ReactNode } from "react";
import { BellOff, BellRing, CalendarCheck, Moon, Send, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import SettingsSection from "@/features/settings/components/SettingsSection";
import {
  useDisablePush, useEnablePush, useNotificationSettings, usePushState, useSendTestNotification,
  useUpdateNotificationSettings,
} from "@/features/notifications/hooks/useNotifications";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n/i18n";

const hourLabel = (h: number) =>
  i18n.t("notifications.hour", { hour: h % 12 || 12, meridiem: i18n.t(h < 12 ? "common.am" : "common.pm") });
const MORNING_HOURS = [5, 6, 7, 8, 9, 10, 11, 12];
const EVENING_HOURS = [15, 16, 17, 18, 19, 20, 21, 22];

interface RowProps {
  icon: ReactNode;
  title: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
  hour?: { value: number; options: number[]; onChange: (h: number) => void };
}

function PreferenceRow({ icon, title, description, checked, disabled, onChange, hour }: RowProps) {
  return (
    <div className={cn("flex items-start gap-3 py-3", disabled && "opacity-60")}>
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
        {hour && checked && (
          <Select value={String(hour.value)} onValueChange={(v) => hour.onChange(Number(v))} disabled={disabled}>
            <SelectTrigger size="sm" className="mt-2 w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {hour.options.map((h) => (
                <SelectItem key={h} value={String(h)}>{hourLabel(h)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>
      <Switch checked={checked} onCheckedChange={onChange} disabled={disabled} aria-label={title} className="mt-1" />
    </div>
  );
}

function DeviceStatus() {
  const { t } = useTranslation();
  const { data: push } = usePushState();
  const { data: settings } = useNotificationSettings();
  const enable = useEnablePush();
  const disable = useDisablePush();
  const sendTest = useSendTestNotification();

  if (!push) return <div className="h-16 animate-pulse rounded-lg bg-muted" />;

  if (!push.supported || settings?.pushAvailable === false) {
    return (
      <StatusBox tone="muted" icon={<BellOff className="size-4" />} title={t("notifications.settings.unavailable")}>
        {push.supported
          ? t("notifications.settings.noServer")
          : t("notifications.settings.noBrowser")}
      </StatusBox>
    );
  }

  if (push.permission === "denied") {
    return (
      <StatusBox tone="danger" icon={<BellOff className="size-4" />} title={t("notifications.settings.blocked")}>
        {t("notifications.settings.blockedHint")}
      </StatusBox>
    );
  }

  if (!push.enabled) {
    return (
      <StatusBox
        tone="muted"
        icon={<BellRing className="size-4" />}
        title={t("notifications.settings.off")}
        action={
          <Button size="sm" onClick={() => enable.mutate()} disabled={enable.isPending}>
            {t("notifications.settings.turnOn")}
          </Button>
        }
      >
        {t("notifications.settings.offHint")}
      </StatusBox>
    );
  }

  return (
    <StatusBox
      tone="success"
      icon={<BellRing className="size-4" />}
      title={t("notifications.settings.on")}
      action={
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => sendTest.mutate()} disabled={sendTest.isPending}>
            <Send className="size-3.5" /> {t("notifications.settings.test")}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => disable.mutate()} disabled={disable.isPending}>
            {t("notifications.settings.turnOff")}
          </Button>
        </div>
      }
    >
      {settings && settings.devices > 1 ? t("notifications.settings.otherDevices", { count: settings.devices - 1 }) : t("notifications.settings.onlyWhenMatters")}
    </StatusBox>
  );
}

function StatusBox({ tone, icon, title, action, children }: {
  tone: "success" | "danger" | "muted"; icon: ReactNode; title: string; action?: ReactNode; children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border p-3 sm:flex-row sm:items-center">
      <span className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full",
        tone === "success" && "bg-green-500/10 text-green-600 dark:text-green-400",
        tone === "danger" && "bg-rose-500/10 text-rose-600 dark:text-rose-400",
        tone === "muted" && "bg-muted text-muted-foreground",
      )}>
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{children}</p>
      </div>
      {action}
    </div>
  );
}

function NotificationsSection() {
  const { t } = useTranslation();
  const { data: settings } = useNotificationSettings();
  const update = useUpdateNotificationSettings();
  const disabled = !settings;

  return (
    <SettingsSection
      title={t("notifications.settings.title")}
      description={t("notifications.settings.description")}
    >
      <DeviceStatus />

      <div className="mt-2 divide-y divide-border">
        <PreferenceRow
          icon={<BellRing className="size-4" />}
          title={t("notifications.settings.reminders")}
          description={t("notifications.settings.remindersHint")}
          checked={settings?.reminders ?? true}
          disabled={disabled}
          onChange={(v) => update.mutate({ reminders: v })}
        />
        <PreferenceRow
          icon={<Sun className="size-4" />}
          title={t("notifications.settings.morning")}
          description={t("notifications.settings.morningHint")}
          checked={settings?.taskDigest ?? true}
          disabled={disabled}
          onChange={(v) => update.mutate({ task_digest: v })}
          hour={{
            value: settings?.taskDigestHour ?? 9,
            options: MORNING_HOURS,
            onChange: (h) => update.mutate({ task_digest_hour: h, time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
          }}
        />
        <PreferenceRow
          icon={<Moon className="size-4" />}
          title={t("notifications.settings.evening")}
          description={t("notifications.settings.eveningHint")}
          checked={settings?.taskNudge ?? true}
          disabled={disabled}
          onChange={(v) => update.mutate({ task_nudge: v })}
          hour={{
            value: settings?.taskNudgeHour ?? 19,
            options: EVENING_HOURS,
            onChange: (h) => update.mutate({ task_nudge_hour: h, time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
          }}
        />
      </div>

      <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
        <CalendarCheck className="size-3.5" />
        {t("notifications.settings.timeZone", { zone: settings ? ` (${settings.timeZone})` : "" })}
      </p>
    </SettingsSection>
  );
}

export default NotificationsSection;
