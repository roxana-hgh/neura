import type { ReactNode } from "react";
import { CheckCircle2, Flame, Languages, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLanguage } from "@/hooks/useLanguage";
import NeuraLogo from "@/layouts/NeuraLogo";

const TASKS = [
  { title: "auth.brand.sampleTask1", done: true },
  { title: "auth.brand.sampleTask2", done: true },
  { title: "auth.brand.sampleTask3", done: false },
] as const;

/** Signed-out visitors have no Settings page, so the switch lives here (same localStorage setting) */
function LanguageSwitch() {
  const { language, setLanguage } = useLanguage();
  const next = language === "fa" ? "en" : "fa";

  return (
    <button
      type="button"
      lang={next}
      onClick={() => setLanguage(next)}
      className="absolute end-4 top-4 z-10 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/10 px-3 py-1 text-xs text-neutral-300 transition-colors hover:bg-white/5 sm:end-6 lg:border-neutral-300 lg:text-neutral-600 lg:hover:bg-neutral-100"
    >
      <Languages className="size-3.5" />
      {next === "fa" ? "فارسی" : "English"}
    </button>
  );
}

type Props = {
  title: string;
  subtitle: string;
  footer: ReactNode;
  children: ReactNode;
};

function LoginSignUpLayout({ title, subtitle, footer, children }: Props) {
  const { t } = useTranslation();
  return (
    <div className="dark grid h-dvh w-full bg-neutral-950 lg:grid-cols-[1.1fr_1fr] lg:bg-neutral-50">
      {/* Brand side (start side on desktop, hidden on mobile) */}
      <aside className="relative hidden overflow-hidden bg-neutral-950 text-white lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-14">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.18]"
          style={{
            backgroundImage: "radial-gradient(#fff 1px, transparent 1px)",
            backgroundSize: "28px 28px",
            maskImage: "radial-gradient(ellipse 70% 60% at 50% 45%, black, transparent)",
          }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/3 size-105 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/10 blur-[110px]"
        />

        <div className="relative flex items-center gap-2.5">
          <NeuraLogo className="size-8 p-1.5" />
          <span className="text-sm font-semibold tracking-[0.2em]">NEURA</span>
        </div>

        <div className="relative mx-auto w-full max-w-md">
          <p className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-neutral-300">
            <Sparkles className="size-3" />
            {t("auth.brand.tagline")}
          </p>
          <h2 className="text-4xl font-semibold leading-[1.1] tracking-tight xl:text-5xl">
            {t("auth.brand.headline")}
            <br />
            <span className="text-neutral-500">{t("auth.brand.headlineMuted")}</span>
          </h2>

          <div className="relative mt-10">
            <div className="rounded-2xl border border-white/10 bg-white/4 p-5 shadow-2xl backdrop-blur">
              <div className="mb-3 flex items-center justify-between text-xs">
                <span className="font-medium text-neutral-200">{t("auth.brand.today")}</span>
                <span className="text-neutral-500">2 / 3</span>
              </div>
              <div className="mb-4 h-1 overflow-hidden rounded-full bg-white/10">
                <div className="h-full w-2/3 rounded-full bg-white" />
              </div>
              <ul className="flex flex-col gap-2.5">
                {TASKS.map((task) => (
                  <li key={task.title} className="flex items-center gap-2.5 text-sm">
                    <CheckCircle2
                      className={`size-4 ${task.done ? "text-white" : "text-neutral-600"}`}
                    />
                    <span className={task.done ? "text-neutral-500 line-through" : "text-neutral-200"}>
                      {t(task.title)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="absolute -end-4 -top-5 hidden items-center gap-2 rounded-full border border-white/10 bg-neutral-900/90 px-3 py-1.5 text-xs text-neutral-200 shadow-xl backdrop-blur xl:flex">
              <Flame className="size-3.5" />
              {t("auth.brand.streak")}
            </div>
            <div className="absolute -bottom-5 -start-4 hidden items-center gap-2 rounded-full border border-white/10 bg-neutral-900/90 px-3 py-1.5 text-xs text-neutral-200 shadow-xl backdrop-blur xl:flex">
              <Sparkles className="size-3.5" />
              {t("auth.brand.planMyDay")}
            </div>
          </div>
        </div>

        <p className="relative text-xs text-neutral-500">{t("auth.brand.modules")}</p>
      </aside>

      {/* Form side: dark on mobile, light on desktop */}
      <main className="relative flex min-h-0 flex-col overflow-y-auto bg-neutral-950 px-6 text-white sm:px-12 lg:bg-neutral-50 lg:text-neutral-900">
        <LanguageSwitch />
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 left-1/2 size-72 -translate-x-1/2 rounded-full bg-white/10 blur-[90px] lg:hidden"
        />

        <div className="relative mx-auto flex w-full max-w-88 flex-1 flex-col justify-center py-6">
          <div className="mb-6 flex items-center gap-2.5 lg:hidden">
            <NeuraLogo className="size-8 p-1.5" />
            <span className="text-sm font-semibold tracking-[0.2em]">NEURA</span>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-neutral-400 lg:text-neutral-500">{subtitle}</p>

          <div className="mt-6">{children}</div>

          <p className="mt-5 text-center text-sm text-neutral-400 lg:text-neutral-500 [&_a]:mx-1.5 [&_a]:font-medium [&_a]:text-white lg:[&_a]:text-neutral-900 [&_a]:hover:underline">
            {footer}
          </p>
        </div>
      </main>
    </div>
  );
}

export default LoginSignUpLayout;