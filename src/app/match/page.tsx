import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/content";
import { JdMatch } from "./JdMatch";

export const metadata: Metadata = {
  title: `JD Match — ${site.name}`,
  description: "Paste a job description and see which requirements Harshan's work shows evidence for, and which it doesn't.",
};

export default function MatchPage() {
  return (
    <main className="kn-evals">
      <div className="kn-wrap">
        <Link href="/" className="kn-evals-back kn-mono">
          ← {site.name}
        </Link>
        <header className="kn-evals-head">
          <p className="kn-mono kn-evals-eyebrow">For recruiters and hiring managers</p>
          <h1>
            JD Match <span className="kn-serif">with the evidence</span>
          </h1>
          <p className="kn-sub">
            Paste a job description. Every skill it names is checked against the projects, roles and skills on this site. Matches link to
            the work that shows them, and the gaps are listed plainly. It runs entirely in your browser: the text isn&apos;t uploaded,
            stored or sent to an AI model, and nothing is generated.
          </p>
        </header>
        <JdMatch />
        <section className="kn-evals-method" aria-label="How it works">
          <h2>How the score works</h2>
          <ul>
            <li>About 100 common technologies and skills are recognised in the text, with their usual aliases (K8s, Postgres, ASR…).</li>
            <li>A skill with a project or a role behind it counts fully; one that&apos;s only listed counts half; one that isn&apos;t on the site counts zero.</li>
            <li>It measures evidence on this site, not ability. Soft skills, domain knowledge and anything not written down aren&apos;t scored.</li>
          </ul>
        </section>
      </div>
    </main>
  );
}
