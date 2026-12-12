import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { addMinutes, differenceInHours } from "date-fns";
import { BellRing, CalendarClock } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "@/lib/toast";
import { useNotificationInbox } from "@/features/notifications/hooks/useNotifications";
import { syncSubscription } from "@/features/notifications/lib/push";
import {
  announceKey, loadAnnounced, reminderSubtitle, saveAnnounced,
} from "@/features/notifications/lib/notificationText";
import { useCompleteReminder, useSnoozeReminder } from "@/features/reminders/hooks/useReminders";
import i18n from "@/i18n/i18n";

/** A reminder that became due longer ago than this isn't toasted (the bell still lists it). */
const TOAST_MAX_AGE_HOURS = 12;
const MAX_TOASTS = 3;

/**
 * Layer 1 (app open): toasts a reminder the moment it's due, with Done / Snooze.
 * Also keeps the inbox fresh: after any successful mutation, and when the service worker
 * reports a push or a button pressed on a notification. Renders nothing.
 */
function NotificationWatcher() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data } = useNotificationInbox();
  const { mutate: completeReminder } = useCompleteReminder();
  const { mutate: snoozeReminder } = useSnoozeReminder();
  const shown = useRef(new Set<string>());

  // this device's push subscription follows the signed-in account
  useEffect(() => {
    void syncSubscription();
  }, []);

  // anything that changes tasks / reminders can change what's due
  useEffect(
    () =>
      qc.getMutationCache().subscribe((event) => {
        // a little later, so a row ticked in the bell plays its "done" animation before it leaves
        if (event.type === "updated" && event.action.type === "success") {
          setTimeout(() => void qc.invalidateQueries({ queryKey: ["notifications", "inbox"] }), 700);
        }
      }),
    [qc],
  );

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const onMessage = (event: MessageEvent) => {
      if (event.data?.source !== "neura-sw") return;
      void qc.invalidateQueries({ queryKey: ["notifications"] });
      void qc.invalidateQueries({ queryKey: ["reminders"] });
      if (event.data.type === "action") void qc.invalidateQueries({ queryKey: ["tasks"] });
      // an event reminder while the app is in front: the service worker skipped the system notification
      if (event.data.kind === "event" && event.data.inApp && event.data.title) {
        const url = typeof event.data.url === "string" ? event.data.url : "/events";
        toast.default(event.data.title, {
          description: event.data.body,
          icon: <CalendarClock className="size-4 text-primary" />,
          duration: 30_000,
          action: { label: i18n.t("notifications.toast.open"), onClick: () => navigate(url) },
        });
      }
    };
    navigator.serviceWorker.addEventListener("message", onMessage);
    return () => navigator.serviceWorker.removeEventListener("message", onMessage);
  }, [qc, navigate]);

  useEffect(() => {
    if (!data) return;
    const due = data.reminders;
    const dueKeys = new Set(due.map(announceKey));

    // done / snoozed elsewhere: take its toast down
    for (const key of shown.current) {
      if (!dueKeys.has(key)) {
        toast.dismiss(key);
        shown.current.delete(key);
      }
    }

    const announced = loadAnnounced();
    const now = new Date();
    const fresh = due.filter(
      (r) => !announced.has(announceKey(r)) && differenceInHours(now, new Date(r.nextAt)) < TOAST_MAX_AGE_HOURS,
    );
    if (!fresh.length) return;

    fresh.slice(0, MAX_TOASTS).forEach((r) => {
      const key = announceKey(r);
      shown.current.add(key);
      toast.default(r.title, {
        id: key,
        description: reminderSubtitle(r, now),
        icon: <BellRing className="size-4 text-primary" />,
        duration: Infinity,
        action: { label: i18n.t("notifications.toast.done"), onClick: () => completeReminder({ id: r.id }) },
        cancel: {
          label: i18n.t("notifications.toast.snooze"),
          onClick: () => snoozeReminder({ id: r.id, until: addMinutes(new Date(), 10) }),
        },
      });
    });
    if (fresh.length > MAX_TOASTS) {
      toast.default(i18n.t("notifications.toast.more", { count: fresh.length - MAX_TOASTS }), {
        description: i18n.t("notifications.toast.moreHint"),
        icon: <BellRing className="size-4 text-primary" />,
      });
    }

    fresh.forEach((r) => announced.add(announceKey(r)));
    saveAnnounced(announced);
  }, [data, completeReminder, snoozeReminder]);

  return null;
}

export default NotificationWatcher;
