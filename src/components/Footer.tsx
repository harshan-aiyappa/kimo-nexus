"use client";

import Link from "next/link";
import { ArrowUp } from "lucide-react";
import { footer, proofPages, site } from "@/lib/content";
import { scrollToId } from "@/lib/scroll";
import { useLocalTime } from "./ui/useLocalTime";
import { Signature } from "./ui/Signature";

const YEAR = new Date().getFullYear();

/** Meta row, then the signature, which writes itself when the footer scrolls into view. */
export function Footer() {
  const time = useLocalTime(site.timeZone);
  return (
    <footer className="kn-footer">
      <div className="kn-wrap">
        <div className="kn-footer-row">
          <span>
            © {YEAR} {site.name} · {site.role}
          </span>
          <span className="kn-mono" suppressHydrationWarning>
            {site.city} {time ?? "--:--"} IST
          </span>
          <span>{footer.builtWith}</span>
          <nav aria-label="Check the work" className="kn-footer-proof">
            {proofPages.map((p) => (
              <Link key={p.href} href={p.href}>
                {p.label}
              </Link>
            ))}
          </nav>
          <button type="button" onClick={() => scrollToId("#hero")}>
            Back to top <ArrowUp size={13} strokeWidth={2} />
          </button>
        </div>
      </div>
      <div className="kn-wrap">
        <Signature />
      </div>
    </footer>
  );
}
