import { useI18n } from "@/i18n/I18nProvider";
import { useMotionSetup } from "@/lib/useMotionSetup";
import { Nav } from "@/components/Nav";
import { Hero } from "@/components/Hero";
import { Workflow } from "@/components/Workflow";
import { Features } from "@/components/Features";
import { Assistant } from "@/components/Assistant";
import { Principles } from "@/components/Principles";
import { Faq } from "@/components/Faq";
import { Cta } from "@/components/Cta";
import { Footer } from "@/components/Footer";
import { cn, FOCUS_RING } from "@/lib/ui";

export function App() {
  const { t } = useI18n();
  useMotionSetup();
  return (
    <>
      <a
        className={cn("fixed start-3 top-3 z-50 -translate-y-[200%] rounded-full bg-accent px-3.5 py-2 text-sm text-accent-ink no-underline focus-visible:translate-y-0", FOCUS_RING)}
        href="#main"
      >
        {t.skip}
      </a>
      <Nav />
      <main id="main">
        <Hero />
        <Workflow />
        <Features />
        <Assistant />
        <Principles />
        <Faq />
        <Cta />
      </main>
      <Footer />
    </>
  );
}
