export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-8 px-6 py-16">
      <header className="flex flex-col gap-3">
        <p className="text-sm font-semibold tracking-wide text-acm-blue-strong uppercase">
          Association for Computing Machinery
        </p>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">ACM CIT Student Chapter</h1>
        <p className="text-lg text-ink-muted">
          The ACM Student Chapter of Coimbatore Institute of Technology.
        </p>
      </header>

      <section
        aria-labelledby="site-status"
        className="rounded-lg border-l-4 border-acm-blue bg-surface-muted p-6"
      >
        <h2 id="site-status" className="text-lg font-semibold">
          This website is being rebuilt
        </h2>
        <p className="mt-2 text-ink-muted">
          The chapter website is moving to a new platform. Event archives, chapter people and
          contact details will return here as they are migrated.
        </p>
      </section>

      <footer className="text-sm text-ink-muted">
        <a
          href="https://www.acm.org/"
          className="font-medium text-acm-blue-strong underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acm-blue-strong"
        >
          About ACM (acm.org)
        </a>
      </footer>
    </main>
  );
}
