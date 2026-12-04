import Checker from "@/components/Checker";

// Read the env var at request time so the mode badge always reflects the deployment.
export const dynamic = "force-dynamic";

export default function Home() {
  const mode = process.env.XAI_API_KEY ? "grok" : "demo";
  return (
    <div className="shell">
      <main className="wrap">
        <header className="hero">
          <div className="logo" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3l8 3v6c0 4.5-3.2 8.2-8 9-4.8-.8-8-4.5-8-9V6l8-3z" />
              <path d="M9 12l2 2 4-4" />
            </svg>
          </div>
          <h1>Scam Checker</h1>
          <p className="lede">
            Got a message that feels off? Paste it below and find out why. You get a verdict, the exact phrases that
            raised flags, and what to do next.
          </p>
        </header>

        <Checker initialMode={mode} />
      </main>

      <footer className="footer">
        <p>
          Built with Grok by{" "}
          <a href="https://x.com/AndresToledoUS" target="_blank" rel="noopener noreferrer">
            @AndresToledoUS
          </a>
        </p>
      </footer>
    </div>
  );
}
