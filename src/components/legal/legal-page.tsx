import type { ComponentProps, ReactNode } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { GlassCard } from "@/components/ui/glass-card";
import { ThreadDivider } from "@/components/ui/thread-divider";

interface LegalPageProps {
  eyebrow: string;
  title: string;
  effectiveDate: string;
  intro: ReactNode;
  sections: ReadonlyArray<{ id: string; title: string }>;
  callout?: ReactNode;
  footnote: ReactNode;
  children: ReactNode;
}

const indexLabel = (index: number) => String(index).padStart(2, "0");

/**
 * Shared layout for the legal documents: header with the effective date, an
 * "On this page" contents list that sticks beside the text on desktop, and a
 * body held to a 70ch reading width.
 */
export function LegalPage({
  eyebrow,
  title,
  effectiveDate,
  intro,
  sections,
  callout,
  footnote,
  children,
}: LegalPageProps) {
  return (
    <AppShell bare>
      <div className="relative mx-auto max-w-6xl px-4 py-14 sm:py-20">
        <header className="max-w-[70ch]">
          <p className="text-copper text-p2 font-semibold tracking-[0.18em] uppercase">
            {eyebrow}
          </p>
          <h1 className="text-display text-h1 mt-2 leading-tight font-semibold tracking-tight">
            {title}
          </h1>
          <p className="text-muted-foreground text-p1 mt-3 tabular-nums">
            Effective {effectiveDate}
          </p>
          <p className="text-muted-foreground text-p3 mt-4">{intro}</p>
        </header>

        <div className="mt-8 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-12">
          <nav
            aria-label="On this page"
            className="lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto"
          >
            <GlassCard variant="solid" className="p-5 lg:p-3">
              <p className="text-muted-foreground text-p2 font-semibold tracking-[0.18em] uppercase lg:px-2">
                On this page
              </p>
              <ol className="text-p1 mt-3 grid sm:grid-cols-2 lg:grid-cols-1">
                {sections.map((section, index) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="text-foreground/80 hover:text-copper focus-visible:ring-ring flex min-h-11 items-baseline gap-2 rounded-lg px-2 py-2.5 transition-colors outline-none focus-visible:ring-2"
                    >
                      <span className="text-copper text-p2 font-semibold tabular-nums">
                        {indexLabel(index + 1)}
                      </span>
                      <span className="truncate">{section.title}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </GlassCard>
          </nav>

          <div className="mt-6 max-w-[70ch] lg:mt-0">
            {callout}
            <ThreadDivider className={callout ? "mt-10" : "mt-4 lg:hidden"} />
            <article className="text-foreground/85 text-p3 mt-10 space-y-12 leading-7 lg:mt-0">
              {children}
            </article>
            <ThreadDivider className="mt-12" />
            <p className="text-muted-foreground text-p2 mt-6 italic">
              {footnote}
            </p>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

interface LegalSectionProps {
  id: string;
  index: number;
  title: string;
  children: ReactNode;
}

/** A numbered legal section whose id is the target of a contents link. */
export function LegalSection({
  id,
  index,
  title,
  children,
}: LegalSectionProps) {
  return (
    <section id={id} className="scroll-mt-24">
      <p className="text-copper text-p2 font-semibold tracking-[0.18em] uppercase tabular-nums">
        {indexLabel(index)}
      </p>
      <h2 className="text-display text-h2 mt-1.5 font-semibold tracking-tight">
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

interface LegalTableProps {
  head?: string[];
  rows: string[][];
  tag?: {
    label: string;
    variant?: ComponentProps<typeof Badge>["variant"];
  };
}

/** A bordered data table for legal pages, optionally captioned with a tag. */
export function LegalTable({ head, rows, tag }: LegalTableProps) {
  const headers = head ?? ["Data", "Purpose"];
  return (
    <div className="mt-3">
      {tag && (
        <Badge variant={tag.variant ?? "neutral"} className="mb-2">
          {tag.label}
        </Badge>
      )}
      <div className="border-border/60 overflow-x-auto rounded-lg border">
        <table className="text-p1 w-full border-collapse text-left">
          <thead className="bg-muted/40">
            <tr>
              {headers.map((h) => (
                <th
                  key={h}
                  className="text-foreground/80 text-p2 px-4 py-2.5 font-semibold tracking-wide whitespace-nowrap uppercase"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr
                key={i}
                className="border-border/40 even:bg-muted/20 border-t"
              >
                {row.map((cell, j) => (
                  <td
                    key={j}
                    className="text-foreground/85 px-4 py-2.5 align-top"
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
