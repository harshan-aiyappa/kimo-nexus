import { Cpu, Layers, Network, Server } from "lucide-react";
import type { ComponentType } from "react";
import { services, site } from "@/lib/content";
import { Reveal } from "../ui/Reveal";
import { SectionHead } from "../ui/SectionHead";

const ICONS: Record<string, ComponentType<{ size?: number; strokeWidth?: number }>> = { cpu: Cpu, network: Network, layers: Layers, server: Server };

/** Editorial numbered index — big titles, the description sits beside, a signal wash on hover. */
export function Services() {
  return (
    // Full-bleed inverted band: the one section in the opposite theme, for rhythm.
    <div className="kn-band">
    <section id="services" className="kn-sec kn-wrap" aria-labelledby="services-title">
      <SectionHead id="services" label={services.eyebrow} lines={services.headline} />
      <ol className="kn-svc-list">
        {services.items.map((s, i) => {
          const Icon = ICONS[s.icon] ?? Layers;
          return (
            <Reveal key={s.title} as="li" className="kn-svc">
                <span className="kn-svc-no">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="kn-svc-title">
                  <span className="kn-svc-icon" aria-hidden="true">
                    <Icon size={22} strokeWidth={1.6} />
                  </span>
                  {s.title}
                </h3>
                <p className="kn-svc-desc">{s.desc}</p>
            </Reveal>
          );
        })}
      </ol>
      <Reveal className="kn-hire" as="div">
        <div className="kn-hire-head">
          <h3 className="kn-hire-title">{services.hire.title}</h3>
          <p className="kn-hire-lead">{services.hire.lead}</p>
        </div>
        <ol className="kn-hire-steps">
          {services.hire.steps.map((st, i) => (
            <li key={st.title}>
              <span className="kn-hire-step-no">{String(i + 1).padStart(2, "0")}</span>
              <b>{st.title}</b>
              <span>{st.desc}</span>
            </li>
          ))}
        </ol>
        <ul className="kn-hire-offers">
          {services.hire.offers.map((o) => (
            <li key={o.title}>
              <b>{o.title}</b>
              <span>{o.desc}</span>
            </li>
          ))}
        </ul>
        <div className="kn-hire-foot">
          <p className="kn-hire-note">{services.hire.note}</p>
          <a className="kn-btn kn-btn--accent" href={`mailto:${site.email}?subject=${encodeURIComponent(services.hire.subject)}`} data-ph-freelance="services">
            {services.hire.cta}
          </a>
        </div>
      </Reveal>
    </section>
    </div>
  );
}
