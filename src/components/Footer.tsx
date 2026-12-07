"use client";

import { ArrowUp } from "lucide-react";
import { footer, site } from "@/lib/content";
import { scrollToId } from "@/lib/scroll";
import { useLocalTime } from "./ui/useLocalTime";
import DecryptedText from "./reactbits/DecryptedText";

// The name resolves out of static as the footer comes into view, the way a signal locks on;
// afterwards, letters under the cursor break back into noise. Light shade blocks only (solid ones
// read as slabs), clipped to each letter's box in CSS so the static fills the letter's footprint. Decorative: the
// name is in the meta row above, so the wordmark stays aria-hidden.
const NOISE = "░▒";

const YEAR = new Date().getFullYear();

/** Meta row + a wordmark that bleeds off the bottom edge and decodes from the signal motif. */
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
          <button type="button" onClick={() => scrollToId("#hero")}>
            Back to top <ArrowUp size={13} strokeWidth={2} />
          </button>
        </div>
      </div>
      <span className="kn-wordmark" aria-hidden="true">
        <DecryptedText
          text="Harshan"
          animateOn="inViewHover"
          sequential
          revealDirection="center"
          speed={70}
          maxIterations={14}
          characters={NOISE}
          hoverRadius={220}
          encryptedClassName="kn-wordmark-enc"
        />
      </span>
    </footer>
  );
}
