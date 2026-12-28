import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";

export type LegalHighlight = {
  label: string;
  value: string;
};

export type LegalSection = {
  id: string;
  title: string;
  paragraphs: readonly string[];
  bullets?: readonly string[];
  highlights?: readonly LegalHighlight[];
};

export type LegalDocumentProps = {
  eyebrow: string;
  titleLead: string;
  titleAccent: string;
  description: string;
  updatedLabel: string;
  updatedIso: string;
  navLabel: string;
  summaryFacts: readonly LegalHighlight[];
  sections: readonly LegalSection[];
  companionHref: "/privacy" | "/terms";
  companionLabel: string;
  ctaEyebrow: string;
  ctaTitle: string;
  ctaBody: string;
};

export function LegalDocument({
  eyebrow,
  titleLead,
  titleAccent,
  description,
  updatedLabel,
  updatedIso,
  navLabel,
  summaryFacts,
  sections,
  companionHref,
  companionLabel,
  ctaEyebrow,
  ctaTitle,
  ctaBody,
}: LegalDocumentProps) {
  return (
    <main className="mt-16 w-full overflow-x-clip">
      <div className="mx-auto w-full max-w-7xl px-5 pt-10 pb-16 sm:px-8 lg:px-12 lg:pt-16 lg:pb-24">
        {/* Header */}
        <header className="mb-14">
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
              CTRL-CAFE // {eyebrow}
            </span>
            <span
              aria-hidden="true"
              className="size-1 rounded-full bg-muted-foreground/60"
            />
            <time
              dateTime={updatedIso}
              className="font-mono text-xs font-semibold text-yellow-800 dark:text-yellow-400"
            >
              Updated {updatedLabel}
            </time>
          </div>

          <h1 className="font-heading text-4xl leading-tight font-black tracking-tight text-balance sm:text-6xl lg:text-7xl">
            {titleLead}{" "}
            <span className="relative inline-block">
              {titleAccent}
              <svg
                aria-hidden="true"
                viewBox="0 0 300 14"
                preserveAspectRatio="none"
                className="absolute -bottom-2 left-0 h-3 w-full text-accent"
              >
                <path
                  d="M2 9C30 2 55 14 85 7S140 3 170 8 230 13 260 6 290 4 298 8"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="5"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            </span>
            .
          </h1>

          <p className="mt-8 max-w-prose font-sans text-lg leading-relaxed text-pretty text-muted-foreground sm:text-xl">
            {description}
          </p>

          <dl className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {summaryFacts.map((fact) => (
              <div
                key={fact.label}
                className="rounded-xl border border-border bg-muted/40 px-5 py-4"
              >
                <dt className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                  {fact.label}
                </dt>
                <dd className="mt-1 font-heading text-base font-bold text-foreground">
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
        </header>

        {/* Body */}
        <div className="grid grid-cols-1 gap-12 border-t-2 border-border pt-12 lg:grid-cols-12 lg:gap-14 lg:pt-16">
          <aside className="lg:col-span-4">
            <nav
              aria-label={navLabel}
              className="rounded-2xl border border-border bg-muted/40 p-6 lg:sticky lg:top-28"
            >
              <p className="border-b border-dashed border-border pb-3 font-mono text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                On this page
              </p>

              <ol className="mt-4 space-y-1">
                {sections.map((section, index) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="flex min-h-9 items-center gap-3 rounded-lg px-2 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-background hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
                    >
                      <span className="font-mono text-xs font-bold tabular-nums text-yellow-800 dark:text-yellow-400">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="font-medium">{section.title}</span>
                    </a>
                  </li>
                ))}
              </ol>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-border pt-4">
                <Link
                  href={companionHref}
                  className="inline-flex min-h-9 items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-foreground transition-colors hover:text-yellow-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground dark:hover:text-yellow-400"
                >
                  <span>{companionLabel}</span>
                  <ArrowUpRight aria-hidden="true" className="size-3.5" />
                </Link>
                <Link
                  href="/book"
                  className="inline-flex min-h-9 items-center gap-1 font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
                >
                  <span>Book a seat</span>
                  <ArrowUpRight aria-hidden="true" className="size-3.5" />
                </Link>
              </div>
            </nav>
          </aside>

          <article className="divide-y divide-border lg:col-span-8">
            {sections.map((section, index) => (
              <section
                key={section.id}
                id={section.id}
                className="scroll-mt-28 py-8 first:pt-0 last:pb-0"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="rounded bg-accent px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-accent-foreground"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h2 className="font-heading text-2xl font-extrabold tracking-tight text-balance sm:text-3xl">
                    {section.title}
                  </h2>
                </div>

                <div className="mt-4 max-w-prose space-y-4 font-sans text-base leading-relaxed text-muted-foreground">
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph} className="text-pretty">
                      {paragraph}
                    </p>
                  ))}
                </div>

                {section.bullets && (
                  <ul className="mt-5 max-w-prose list-disc space-y-2.5 pl-5 font-sans text-sm leading-relaxed text-foreground/90 marker:text-yellow-700 sm:text-base dark:marker:text-accent">
                    {section.bullets.map((item) => (
                      <li key={item} className="text-pretty">
                        {item}
                      </li>
                    ))}
                  </ul>
                )}

                {section.highlights && (
                  <dl className="mt-6 grid max-w-prose grid-cols-1 gap-3 sm:grid-cols-2">
                    {section.highlights.map((item) => (
                      <div
                        key={item.label}
                        className="rounded-xl border border-border bg-muted/30 px-4 py-3"
                      >
                        <dt className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                          {item.label}
                        </dt>
                        <dd className="mt-1 text-sm font-medium text-foreground">
                          {item.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </section>
            ))}
          </article>
        </div>
      </div>

      {/* Bottom CTA Band */}
      <section className="bg-accent text-accent-foreground">
        <div className="mx-auto flex w-full max-w-7xl flex-col justify-between gap-8 px-5 py-14 sm:px-8 lg:flex-row lg:items-end lg:px-12 lg:py-20">
          <div>
            <p className="mb-2 font-mono text-xs uppercase tracking-widest opacity-80">
              {ctaEyebrow}
            </p>
            <h2 className="font-heading text-3xl leading-none font-black tracking-tight text-balance sm:text-5xl lg:text-6xl">
              {ctaTitle}
            </h2>
            <p className="mt-4 max-w-prose text-base leading-relaxed text-pretty opacity-90 sm:text-lg">
              {ctaBody}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto">
            <Link
              href={companionHref}
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-accent-foreground px-7 py-3.5 font-heading text-sm font-bold text-accent transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-foreground motion-safe:hover:scale-105 motion-safe:active:scale-95 sm:text-base"
            >
              <span>{companionLabel}</span>
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
            <Link
              href="/book"
              className="inline-flex shrink-0 items-center gap-2 rounded-full border-2 border-accent-foreground px-6 py-3 font-heading text-sm font-bold text-accent-foreground transition-colors hover:bg-accent-foreground/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-foreground sm:text-base"
            >
              <span>Book a seat</span>
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
