import { projects, type Project } from "@/lib/work";

// A small line drawing per domain, so a cover says what kind of system it is instead of
// repeating the title printed under it. Each domain has two drawings; projects alternate
// between them in archive order, so neighbours in one domain never look alike. A seeded
// random walk from the project id varies the details and keeps server and client markup equal.
//
//   Voice · Audio     waveform with a VAD-gated speech window  |  oscilloscope trace
//   AI · Agents       agent graph with a feedback loop         |  router fanning out to models
//   Distributed       event log with a consumer offset         |  ring of nodes
//   Data              record lanes with one quarantined record |  baseline vs drifted distribution
//   Infra · Security  layered gate around a core               |  rate-limit grid under a cap

const W = 240;
const H = 120;
const r1 = (n: number) => Math.round(n * 10) / 10;

function rng(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

const variantOf = (p: Project) => {
  const same = projects.filter((x) => x.group === p.group);
  return Math.max(0, same.findIndex((x) => x.id === p.id)) % 2;
};

function Bars({ seed }: { seed: string }) {
  const r = rng(seed); // per render: Strict Mode renders twice, a shared stream would drift
  const n = 36;
  const a = 9 + Math.floor(r() * 12);
  const b = a + 9;
  const step = (W - 12) / (n - 1);
  return (
    <>
      <path className="g-acc" d={`M${r1(6 + a * step - 3)} 10 v-4 H${r1(6 + b * step + 3)} v4`} />
      {Array.from({ length: n }, (_, i) => {
        const env = Math.sin((Math.PI * (i + 0.5)) / n) ** 0.7;
        const speech = i >= a && i <= b;
        const h = Math.max(4, env * (speech ? 0.6 + 0.4 * r() : 0.12 + 0.3 * r()) * 92);
        return <rect key={i} className={speech ? "g-acc-fill" : "g-ink-fill g-dim"} x={r1(6 + i * step - 1.5)} y={r1(62 - h / 2)} width={3} height={r1(h)} rx={1.5} />;
      })}
    </>
  );
}

function Scope({ seed }: { seed: string }) {
  const r = rng(seed); // per render: Strict Mode renders twice, a shared stream would drift
  const f1 = 0.06 + r() * 0.05;
  const f2 = 0.17 + r() * 0.08;
  const c = 80 + r() * 80;
  const pts: string[] = [];
  const hot: string[] = [];
  for (let x = 4; x <= W - 4; x += 2) {
    const env = Math.exp(-(((x - c) / 46) ** 2));
    const y = 62 + (Math.sin(x * f1) * 0.65 + Math.sin(x * f2) * 0.35) * (6 + env * 44);
    const pt = `${x},${r1(y)}`;
    pts.push(pt);
    if (env > 0.45) hot.push(pt);
  }
  return (
    <>
      <path className="g-ink g-faint" d={`M4 62 H${W - 4}`} strokeDasharray="2 5" />
      <polyline className="g-ink g-dim" points={pts.join(" ")} />
      <polyline className="g-acc g-thick" points={hot.join(" ")} />
    </>
  );
}

function AgentGraph({ seed }: { seed: string }) {
  const r = rng(seed); // per render: Strict Mode renders twice, a shared stream would drift
  const j = () => (r() - 0.5) * 14;
  const m = { x: 58, y: 62 };
  const ws = [
    { x: 122, y: 24 + j() },
    { x: 122, y: 62 + j() },
    { x: 122, y: 100 + j() },
  ];
  const o = { x: 210, y: 62 };
  const loop = Math.floor(r() * 3);
  const w = ws[loop];
  return (
    <>
      <path className="g-ink g-dim" d={`M14 62 H${m.x - 8}`} />
      {ws.map((n, i) => (
        <path key={i} className="g-ink g-dim" d={`M${m.x + 8} ${m.y} L${n.x - 8} ${r1(n.y)} M${n.x + 8} ${r1(n.y)} L${o.x - 9} ${o.y}`} />
      ))}
      <path className="g-acc" strokeDasharray="3 4" d={`M${w.x + 6} ${r1(w.y - 6)} C ${w.x + 40} ${r1(w.y - 34)}, ${w.x - 40} ${r1(w.y - 34)}, ${w.x - 6} ${r1(w.y - 6)}`} />
      <circle className="g-ink g-node" cx={m.x} cy={m.y} r={8} />
      {ws.map((n, i) => (
        <circle key={i} className={i === loop ? "g-acc g-node" : "g-ink g-node"} cx={n.x} cy={r1(n.y)} r={7} />
      ))}
      <rect className="g-ink g-node" x={o.x - 9} y={o.y - 9} width={18} height={18} rx={3} />
      <circle className="g-ink-fill" cx={14} cy={62} r={3} />
    </>
  );
}

function Router({ seed }: { seed: string }) {
  const r = rng(seed); // per render: Strict Mode renders twice, a shared stream would drift
  const sizes = [5, 7, 9, 12];
  for (let i = sizes.length - 1; i > 0; i--) {
    const k = Math.floor(r() * (i + 1));
    [sizes[i], sizes[k]] = [sizes[k], sizes[i]];
  }
  const pick = sizes.indexOf(Math.min(...sizes));
  const ys = [20, 48, 76, 104];
  return (
    <>
      <circle className="g-ink g-node" cx={34} cy={62} r={9} />
      {ys.map((y, i) => (
        <path key={i} className={i === pick ? "g-acc g-thick" : "g-ink g-faint"} d={`M43 62 C 110 62, 120 ${y}, ${196 - sizes[i]} ${y}`} />
      ))}
      {ys.map((y, i) => (
        <circle key={i} className={i === pick ? "g-acc g-node" : "g-ink g-node"} cx={200} cy={y} r={sizes[i]} />
      ))}
    </>
  );
}

function EventLog({ seed }: { seed: string }) {
  const r = rng(seed); // per render: Strict Mode renders twice, a shared stream would drift
  const n = 13;
  const cur = 5 + Math.floor(r() * 5);
  const bw = 14;
  const gap = 3.5;
  const x0 = (W - (n * bw + (n - 1) * gap)) / 2;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const x = x0 + i * (bw + gap);
        return <rect key={i} className={i < cur ? "g-ink-fill g-dim" : "g-ink g-node"} x={r1(x)} y={46} width={bw} height={32} rx={2.5} />;
      })}
      <path className="g-acc g-thick" d={`M${r1(x0 + cur * (bw + gap) - gap / 2)} 34 V90`} />
      <path className="g-acc-fill" d={`M${r1(x0 + cur * (bw + gap) - gap / 2 - 5)} 28 h10 l-5 6 z`} />
      <path className="g-ink g-faint" d={`M${r1(x0)} 100 H${r1(x0 + n * (bw + gap) - gap)}`} strokeDasharray="2 4" />
    </>
  );
}

function Ring({ seed }: { seed: string }) {
  const r = rng(seed); // per render: Strict Mode renders twice, a shared stream would drift
  const n = 8;
  const off = r() * Math.PI;
  const lead = Math.floor(r() * n);
  const pts = Array.from({ length: n }, (_, i) => {
    const a = off + (i / n) * Math.PI * 2;
    return { x: r1(120 + Math.cos(a) * 64), y: r1(62 + Math.sin(a) * 46) };
  });
  return (
    <>
      <ellipse className="g-ink g-faint" cx={120} cy={62} rx={64} ry={46} />
      {pts.map((p, i) => (i % 3 === 0 ? <path key={`c${i}`} className="g-ink g-faint" d={`M${p.x} ${p.y} L${pts[(i + 3) % n].x} ${pts[(i + 3) % n].y}`} /> : null))}
      {pts.map((p, i) => (
        <circle key={i} className={i === lead ? "g-acc g-node g-thick" : "g-ink g-node"} cx={p.x} cy={p.y} r={i === lead ? 7 : 5} />
      ))}
    </>
  );
}

function Lanes({ seed }: { seed: string }) {
  const r = rng(seed); // per render: Strict Mode renders twice, a shared stream would drift
  const lanes = [22, 42, 62, 82];
  const bad = Math.floor(r() * lanes.length);
  const bx = 92 + Math.floor(r() * 5) * 12;
  return (
    <>
      {lanes.map((y) => (
        <path key={y} className="g-ink g-faint" d={`M8 ${y} H${W - 8}`} />
      ))}
      {lanes.flatMap((y, li) =>
        Array.from({ length: 9 }, (_, k) => {
          const x = 16 + k * 25 + ((li * 7) % 12);
          if (li === bad && Math.abs(x - bx) < 13) return null;
          return <circle key={`${li}-${k}`} className="g-ink-fill g-dim" cx={x} cy={y} r={2.6} />;
        }),
      )}
      <path className="g-acc" d={`M${bx} ${lanes[bad]} C ${bx + 30} ${lanes[bad]}, ${bx + 14} 108, ${bx + 52} 108 H${W - 30}`} />
      <rect className="g-acc-fill" x={W - 30} y={103} width={10} height={10} rx={2} />
      <circle className="g-acc-fill" cx={bx} cy={lanes[bad]} r={3.4} />
    </>
  );
}

function Drift({ seed }: { seed: string }) {
  const r = rng(seed); // per render: Strict Mode renders twice, a shared stream would drift
  const shift = 30 + r() * 30;
  const curve = (mu: number, sd: number, amp: number) => {
    const pts: string[] = [];
    for (let x = 6; x <= W - 6; x += 3) pts.push(`${x},${r1(106 - amp * Math.exp(-(((x - mu) / sd) ** 2) / 2))}`);
    return pts.join(" ");
  };
  return (
    <>
      <path className="g-ink g-faint" d={`M6 106 H${W - 6}`} />
      <polyline className="g-ink g-dim" strokeDasharray="3 4" points={curve(92, 24, 80)} />
      <polyline className="g-acc g-thick" points={curve(92 + shift, 30, 66)} />
      <path className="g-ink g-faint" d={`M92 18 V106 M${r1(92 + shift)} 30 V106`} strokeDasharray="1 4" />
    </>
  );
}

function Gate({ seed }: { seed: string }) {
  const r = rng(seed); // per render: Strict Mode renders twice, a shared stream would drift
  const n = 3;
  const gy = 50 + Math.floor(r() * 3) * 4; // the gap must sit inside the inner wall (46..78)
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const w = 150 - i * 44;
        const h = 104 - i * 30;
        const x = 120 - w / 2;
        const y = 62 - h / 2;
        // Each layer has a gap on the left wall: requests pass layer by layer.
        return <path key={i} className={i === n - 1 ? "g-acc g-thick" : "g-ink g-dim"} d={`M${x} ${gy} V${y + 6} q0 -6 6 -6 H${x + w - 6} q6 0 6 6 V${y + h - 6} q0 6 -6 6 H${x + 6} q-6 0 -6 -6 V${gy + 14}`} />;
      })}
      {[10, 22, 34].map((x) => (
        <circle key={x} className="g-ink-fill g-dim" cx={x} cy={gy + 7} r={2.6} />
      ))}
      <circle className="g-acc-fill" cx={120} cy={62} r={5} />
    </>
  );
}

function Limit({ seed }: { seed: string }) {
  const r = rng(seed); // per render: Strict Mode renders twice, a shared stream would drift
  const cols = 18;
  const cap = 4;
  const step = (W - 16) / cols;
  return (
    <>
      {Array.from({ length: cols }, (_, c) => {
        const want = 1 + Math.floor(r() * 7);
        return Array.from({ length: Math.min(want, 7) }, (_, k) => {
          const over = k >= cap;
          return <rect key={`${c}-${k}`} className={over ? "g-ink g-faint" : "g-ink-fill g-dim"} x={r1(8 + c * step + 1.5)} y={r1(104 - (k + 1) * 12.5)} width={r1(step - 3)} height={10} rx={1.5} />;
        });
      })}
      <path className="g-acc g-thick" d={`M4 ${104 - cap * 12.5 - 1.5} H${W - 4}`} strokeDasharray="5 4" />
    </>
  );
}

const DRAW: Record<Project["group"], [typeof Bars, typeof Bars]> = {
  "Voice · Audio": [Bars, Scope],
  "AI · Agents": [AgentGraph, Router],
  Distributed: [EventLog, Ring],
  Data: [Lanes, Drift],
  "Infra · Security": [Gate, Limit],
  "Web · Product": [Lanes, Gate],
};

export function CoverGlyph({ project: p }: { project: Project }) {
  const Draw = DRAW[p.group][variantOf(p)];
  return (
    <svg className="kn-glyph" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMinYMid meet" aria-hidden="true" focusable="false">
      <Draw seed={p.id} />
    </svg>
  );
}
