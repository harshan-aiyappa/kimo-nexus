// Single source of truth for all site copy + links, lifted verbatim from the approved
// prototype (Portfolio.dc.html). De-jargonized set. Components read from here — no hardcoded copy.

// Career start = first role (Veriteam, Feb 2021). The timeline is continuous from there
// (freelance bridges Aug–Dec 2022), so years of experience is simply time since this date.
// Computed at build time and floored to the tenth of a year, so it never overstates, matches the
// résumé's "5.8 years" (Dec 2026), and steps up by itself with each deploy.
export const CAREER_START = "2021-02-01";
const BUILT_AT = Number(process.env.KN_BUILD_TS) || Date.parse("2026-11-24");
export const yearsExperience = Math.floor(((BUILT_AT - Date.parse(CAREER_START)) / (365.25 * 24 * 3600 * 1000)) * 10) / 10;
const yrs = `${yearsExperience}`;

export const site = {
  name: "Harshan Aiyappa",
  role: "Full-Stack AI Engineer",
  title: "Harshan Aiyappa — Full-Stack AI Engineer",
  description:
    `I design and ship production systems across the stack — from LLM and voice pipelines to the APIs, infrastructure, and interfaces around them. ${yrs} years turning hard problems into simple, reliable products.`,
  ogDescription: "I build production AI, end to end.",
  tagline: "I build production AI, end to end.",
  url: "https://harshan-aiyappa.vercel.app",
  email: "harshan.aiyappa@gmail.com", // personal contact (canonical)
  location: "Bangalore · Mysore, India · Remote",
  resume: "/resume.pdf",
  photo: "/profile.webp",
  // Live local-time chip in the hero + About bento.
  city: "Bangalore",
  timeZone: "Asia/Kolkata",
  availability: "Open to roles · taking freelance projects",
} as const;

export const socials = [
  { label: "GitHub", href: "https://github.com/harshan-aiyappa" },
  { label: "LinkedIn", href: "https://linkedin.com/in/harshan-aiyappa" },
  { label: "X", href: "https://x.com/HarshanAiyappa" },
] as const;

export const hero = {
  eyebrow: "Full-Stack AI Engineer",
  // Per-line mask reveal; the token {accent} is rendered in the accent color.
  lines: ["I build", "production {accent:AI},", "end to end."],
  lead:
    `I design and ship production systems across the stack — from LLM and voice pipelines to the APIs, infrastructure, and interfaces around them. ${yrs} years turning hard problems into simple, reliable products.`,
  primaryCta: { label: "View Work", href: "#work" },
  // Founders land here too; the contact form is the start of a project.
  projectCta: { label: "Start a project", href: "#contact" },
  stats: [
    { value: yearsExperience, dec: 1, suffix: "", label: "Years experience" },
    { value: 40, dec: 0, suffix: "+", label: "Production apps shipped" },
    { value: 250, dec: 0, suffix: "+", label: "Students & interns mentored" },
  ],
} as const;

export const about = {
  eyebrow: "About",
  headline: ["Engineering that stays", "simple as it scales."],
  paragraphs: [
    "I'm a full-stack engineer working at the intersection of product and applied AI. Day to day that means React/Next.js on the front, Node.js and Python services behind it, and R&D in speech and language tech — TTS, ASR, and NLP — turned into low-latency, production features.",
    `I care about architectural rigor: systems that are understandable, observable, and hold up under load. Over ${yrs} years I've shipped 40+ production apps and mentored 250+ students and interns.`,
  ],
  note: "Currently building AI/voice platforms at Lingotran. Master's in Computer Applications (MCA).",
  stats: [
    { value: yearsExperience, dec: 1, suffix: "", label: "Years shipping" },
    { value: 40, dec: 0, suffix: "+", label: "Production apps" },
    { value: 250, dec: 0, suffix: "+", label: "Mentored" },
  ],
} as const;

export const services = {
  eyebrow: "What I do",
  headline: ["Four things, done to a", "production standard."],
  items: [
    { icon: "cpu", title: "AI & Agents", desc: "LangGraph and agentic pipelines, RAG, LLM integration, and voice (TTS/ASR) and NLP built for production." },
    { icon: "network", title: "Distributed Systems", desc: "Event-driven services, Kafka, gRPC, sagas, and high-throughput data flows that stay consistent under load." },
    { icon: "layers", title: "Full-Stack Product", desc: "React, Next.js, TypeScript with Node/FastAPI behind — from design system to deployed product." },
    { icon: "server", title: "Infra & Cloud", desc: "Docker, Azure and Vercel, CI/CD, and the observability that keeps it all honest in production." },
  ],
  // Freelance / client work, written as capabilities. Each offer is backed by work elsewhere on this
  // site (projects, Experience), so nothing here claims more than the rest of the page shows.
  hire: {
    title: "Freelance & client projects",
    lead: "Have a requirement or a problem worth solving? Bring it to me. I take on freelance and client projects for startups, businesses and teams (AI features, web and mobile apps, backends), from a first prototype to a production launch.",
    steps: [
      { title: "Talk it through", desc: "Over coffee or a call. You bring the requirement; I ask the questions that shape it." },
      { title: "Propose a solution", desc: "The approach, scope and plan, in plain words, before any code." },
      { title: "Build and hand over", desc: "Built to production standard, shipped, and handed over with docs." },
    ],
    // Not rendered: the service rows above the panel say the same. Kept for the assistant (knowledge.ts, localAnswer.ts).
    offers: [
      { title: "AI solutions", desc: "Assistants and RAG over your own documents, voice agents, LLM features inside an existing product, and workflow automation." },
      { title: "Web apps", desc: "Next.js and React front ends with a Node.js or FastAPI backend, from dashboards to customer-facing products." },
      { title: "Mobile apps", desc: "Cross-platform React Native apps for iOS and Android, sharing one backend and one API with the web app." },
      { title: "Backend & cloud", desc: "APIs, data pipelines, and Docker and Azure deployments, with the monitoring to run them." },
    ],
    note: "In Bangalore or Mysore, coffee works. Anywhere else, a video call does.",
    cta: "Let's talk over coffee",
    subject: "Project enquiry: let's talk",
  },
} as const;

// Every tool here is on the résumé or proven in a linked repo's code (audit 2026-11-24).
export const skills = {
  eyebrow: "Stack",
  headline: ["Tools I reach for."],
  groups: [
    { label: "Frontend", items: ["React", "Next.js", "TypeScript", "Tailwind", "shadcn/ui", "Framer Motion", "Zustand", "ECharts", "Vite"] },
    { label: "Backend", items: ["Node.js", "Express", "NestJS", "Python", "FastAPI", "Java", "Rust", "gRPC", "Protobuf"] },
    { label: "AI / LLM", items: ["LangGraph", "LangChain", "PydanticAI", "MCP", "RAG", "OpenAI", "Claude", "Gemini", "Ollama", "vLLM", "ChromaDB", "SpaCy", "Presidio", "NumPy"] },
    { label: "Voice & Realtime", items: ["Faster-Whisper", "LiveKit", "Deepgram", "ElevenLabs", "Kokoro", "WebRTC", "Web Speech API", "WebSockets", "SSE"] },
    { label: "Data", items: ["PostgreSQL", "pgvector", "TimescaleDB", "MongoDB", "MySQL", "Redis", "Kafka", "ClickHouse", "CockroachDB", "Neo4j", "NATS", "RabbitMQ", "MinIO", "Airflow"] },
    { label: "DevOps / Cloud", items: ["Docker", "Azure", "GitHub Actions", "Git", "Keycloak", "Varnish", "Grafana", "Prometheus", "OpenTelemetry", "Go · GraphQL"] },
  ],
  marquee: ["React", "Next.js", "TypeScript", "Node.js", "Python", "FastAPI", "LangChain", "Claude", "Faster-Whisper", "Kafka", "Docker", "Azure", "PostgreSQL", "Redis", "Go", "gRPC", "LangGraph", "LiveKit"],
} as const;

export const experience = {
  eyebrow: "Experience",
  headline: ["The path so far."],
  items: [
    { role: "Full-Stack AI Engineer", org: "Lingotran Pvt Ltd", period: "Oct 2026 — Present", current: true, desc: "Build and ship AI/voice platforms end to end — real-time TTS/ASR/NLP pipelines, agentic RAG, and the APIs and dashboards around them. Design resilient services for high-throughput data and guide junior engineers on architecture." },
    { role: "Software Engineer — Full Stack", org: "Lingotran Pvt Ltd", period: "Jan 2023 — Oct 2026", current: false, desc: "Joined as a full-stack engineer and built the AI and voice platforms above; promoted to Full-Stack AI Engineer in October 2026." },
    // Bridges Veriteam to Lingotran — without it the timeline shows a Sep–Dec 2022 gap that isn't real.
    { role: "Freelance Software Developer", org: "Independent", period: "Aug 2022 — Dec 2022", current: false, desc: "Delivered full-stack applications, dashboards, and legacy-system improvements for clients end to end, up to joining Lingotran." },
    { role: "Software Engineer", org: "Veriteam Software Solutions", period: "Feb 2021 — Aug 2022", current: false, desc: "Delivered 40+ production apps for clients, including the Tabedaar logistics platform and Zeus Biotech — Next.js web, React Native mobile, Node.js API, and MSSQL with layered RBAC. Owned delivery lifecycles and mentored 250+ students and interns." },
    { role: "MCA — Computer Applications", org: "NIE Institute of Technology, Mysore", period: "2017 — 2020", current: false, desc: "Master's, 8.2 CGPA. Focus on algorithms, distributed systems, and concurrency." },
    { role: "BCA — Computer Applications", org: "Vidya Vikas College, University of Mysore", period: "2014 — 2017", current: false, desc: "Bachelor's, 71%. Foundations in computational logic, databases, and the software lifecycle." },
  ],
} as const;

export const testimonials = {
  eyebrow: "Peers",
  headline: ["Endorsed by the people", "I've built with."],
  // Quotes are whole sentences, word for word, from each person's recommendation. `relation`
  // is how they worked with him, as their LinkedIn recommendation states it. Dhanya, Anushri
  // and Keerthana (LinkedIn, Jun–Aug 2026) replaced SEO, market-research and HR quotes
  // (persona review, round 3: no stated relationship, not engineers). The other three have
  // no recorded source or relationship yet.
  linkedin: "https://www.linkedin.com/in/harshan-aiyappa/details/recommendations/",
  items: [
    { name: "Dhanya Chinivar", role: "GenAI & Full-Stack Engineer", relation: "Worked with him on the same team", quote: "He is dependable, quick to learn, and consistently takes ownership of his work. His ability to handle challenges calmly and work effectively with the team makes him a great colleague." },
    { name: "Aniruddha Bagal", role: "SDE @ Examic EdTech · GitHub Campus Expert", quote: "He translates complex business requirements into scalable solutions. His greatest strength is mentorship — code reviews were always learning opportunities, and he foresees bottlenecks before they become issues." },
    { name: "Anushri Ranade", role: "AI/ML Engineering Student @ NMIMS", relation: "Reported to him as an intern at Graylinx", quote: "His guidance played a crucial role in helping me understand industrial HVAC systems, IoT architectures, and the practical application of AI in real-world engineering problems." },
    { name: "S Kumar Dhananjaya", role: "Associate SW Engineer @ Examic EdTech", quote: "A rare combination of technical brilliance and a positive, solution-driven mindset. His depth as a full-stack developer and eagerness to take ownership made him an incredible asset to the team." },
    { name: "Keerthana N", role: "MERN Stack Developer", relation: "Reported to him as a full-stack intern", quote: "He had a remarkable ability to break down complex full-stack development concepts into clear, practical explanations, making it easier to understand both frontend and backend development challenges." },
    { name: "Kaushik N D", role: "Database Developer & ETL Engineer", quote: "Exceptional full-stack developer who proved invaluable to our success. He architects scalable solutions and moves seamlessly between frontend and backend. A true team player with excellent communication." },
  ],
} as const;

export const contact = {
  headline: ["Let's build", "{accent:something}."],
  sub: "Open to senior full-stack / AI engineering roles, and to freelance projects: AI solutions, web and mobile apps. The fastest way to reach me is email.",
  email: site.email,
} as const;

// The two pages that let a hiring manager check the claims themselves. Linked from the hero,
// the ⌘K palette and the footer (persona review: they were reachable only from inside Ask).
export const proofPages = [
  { href: "/match", label: "JD Match", hint: "Check a job description against his work", keywords: "job description jd hiring role requirements match fit gaps" },
  { href: "/evals", label: "Ask AI evals", hint: "How the assistant is tested, every run", keywords: "evals evaluation tests quality accuracy latency assistant" },
] as const;

export const footer = {
  builtWith: "Built with Next.js · Tailwind · Framer Motion",
} as const;

// Copy for the in-page assistant (⌘K → Ask). Grounded strictly in the data above,
// so the wording promises nothing the assistant can't deliver.
export const assistant = {
  tabs: { jump: "Jump", ask: "Ask" },
  placeholder: "Ask about the work, the stack, the experience…",
  intro: "Ask anything about his work. Answers come from this page's own data — if it isn't here, it says so.",
  suggestions: [
    "What's his experience with Kafka?",
    "Show me his voice and audio work",
    "What has he built with LangGraph?",
    "Is he a fit for a senior AI engineering role?",
  ],
  micHint: "Dictation uses your browser's built-in speech service.",
  micDenied: "Microphone blocked — allow access in your browser, or just type.",
  micError: "Dictation didn't catch that. Try again, or type.",
  listening: "Listening…",
  thinking: "Thinking…",
  send: "Send question",
  clear: "Clear conversation",
  networkError: "Couldn't reach the assistant. Check your connection and try again.",
  freeLabel: "cost $0",
  localLabel: "local mode",
} as const;

// Section nav order (rail + mobile menu + scroll-spy).
// Work sits straight after About: visitors come for proof (docs/design/REVAMP_2027.md).
export const sections = [
  { id: "hero", label: "Home" },
  { id: "about", label: "About" },
  { id: "work", label: "Work" },
  { id: "services", label: "Services" },
  { id: "skills", label: "Stack" },
  { id: "experience", label: "Experience" },
  { id: "testimonials", label: "Peers" },
  { id: "contact", label: "Contact" },
] as const;

// The island nav shows only the destinations people actually jump to; ⌘K reaches the rest.
export const navLinks = ["work", "about", "experience", "contact"] as const;

// Section index labels — "(02) About" — in page order.
export const sectionIndex = (id: string) => {
  const i = sections.findIndex((s) => s.id === id);
  return i < 0 ? "" : String(i).padStart(2, "0");
};
