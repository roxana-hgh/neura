import { Fragment, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { FOCUS_RING } from "@/features/dashboard/utils/styles";

export interface Glance {
  key: string;
  text: string;
  /** What exactly is counted, for the tooltip */
  hint: string;
  to: string;
}

interface Props {
  greeting: string;
  date: string;
  /** Today at a glance. Anything that is zero is left out by the caller */
  glance: Glance[];
  loading: boolean;
  /** Shown instead of the numbers when there are none */
  quiet: string | null;
  actions: ReactNode;
}

/** Who, when, and today in one line of links: the only place with the day's numbers. */
export default function TodayHeader({ greeting, date, glance, loading, quiet, actions }: Props) {
  return (
    <header className="flex flex-col gap-3 px-1 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight text-balance md:text-2xl">{greeting}</h1>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
          <p className="max-sm:basis-full">{date}</p>
          {loading ? (
            <div className="h-3.5 w-40 animate-pulse rounded bg-muted motion-reduce:animate-none" />
          ) : (
            <>
              {glance.map((item, i) => (
                <Fragment key={item.key}>
                  <span aria-hidden="true" className={cn("text-muted-foreground/50", i === 0 && "max-sm:hidden")}>·</span>
                  <Link
                    to={item.to}
                    title={item.hint}
                    className={cn("rounded-sm py-1.5 text-foreground/85 underline-offset-4 hover:text-foreground hover:underline sm:py-0", FOCUS_RING)}
                  >
                    {item.text}
                  </Link>
                </Fragment>
              ))}
              {!glance.length && quiet && (
                <>
                  <span aria-hidden="true" className="text-muted-foreground/50 max-sm:hidden">·</span>
                  <p>{quiet}</p>
                </>
              )}
            </>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">{actions}</div>
    </header>
  );
}
