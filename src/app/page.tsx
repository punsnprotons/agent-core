import Link from "next/link";

export default function HomePage() {
  return (
    <main className="shell">
      <section className="panel stack">
        <p className="muted">Agent Core</p>
        <h1>Life Coach Orchestrator</h1>
        <p>
          Private daily execution coach with Telegram intake, approval-gated actions, durable memory, and admin review.
        </p>
        <div className="row">
          <Link className="button" href="/admin">
            Open Admin
          </Link>
          <Link className="button secondary" href="/api/health">
            Health
          </Link>
        </div>
      </section>
    </main>
  );
}
