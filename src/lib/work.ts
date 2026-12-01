// Work/projects dataset — new shape lifted from the approved prototype's `P` array.
// (Kept as work.ts during the port so the legacy lib/projects.ts keeps the old page building;
//  consolidated to projects.ts at the final page swap.)

export type WorkGroup =
  | "AI · Agents"
  | "Voice · Audio"
  | "Distributed"
  | "Infra · Security"
  | "Data"
  | "Web · Product";

export type WorkAction = "repo" | "prop" | "acad";

export interface Project {
  id: string;
  title: string;
  category: string;
  group: WorkGroup;
  desc: string;
  tech: string[];
  action: WorkAction;
  url: string;
  featured: boolean;
  img: string;
  alt: string;
}

export const filters = ["All", "AI · Agents", "Voice · Audio", "Distributed", "Infra · Security", "Data", "Web · Product"] as const;

// [id, title, category, group, desc, tech[], action, url, featured, hasImage?]
// hasImage defaults to true; set false for a repo project that has no screenshot yet
// (renders a themed placeholder instead of a broken image).
type Row = [string, string, string, WorkGroup, string, string[], WorkAction, string, boolean, boolean?];

const P: Row[] = [
  ["nexus-swarm", "Nexus Swarm", "AI / Agents", "AI · Agents", "Stateful multi-agent system on LangGraph with human-in-the-loop review for autonomous research synthesis.", ["LangGraph", "Python", "FastAPI", "Next.js"], "repo", "https://github.com/harshan-aiyappa/nexus-swarm", true],
  ["vox-agent-neural", "VoxAgent Neural", "Real-time Transcription", "Voice · Audio", "Real-time transcription engine: audio streams over WebSockets to Faster-Whisper, with LiveKit for transport.", ["FastAPI", "Faster-Whisper", "LiveKit", "React"], "repo", "https://github.com/harshan-aiyappa/vox-agent-neural", true],
  ["live-nexus-ai", "LiveNexus AI", "Hybrid Audio AI", "Voice · Audio", "Real-time hybrid audio platform pairing CPU inference nodes with LiveKit cloud transport.", ["Next.js", "LiveKit", "Faster-Whisper", "Docker"], "repo", "https://github.com/harshan-aiyappa/live-nexus-ai", true],
  ["chronicle-ledge", "ChronicleLedger", "Event Sourcing", "Distributed", "Event-sourcing ledger on CockroachDB, with NATS distributing events to consumers.", ["Node.js", "CockroachDB", "NATS", "Docker"], "repo", "https://github.com/harshan-aiyappa/chronicle-ledger", true],
  ["velocity-edge", "VelocityEdge", "Edge Caching", "Distributed", "Edge-cached API: Varnish in front of a Node.js service, with a React dashboard.", ["Varnish", "Node.js", "React", "Vite"], "repo", "https://github.com/harshan-aiyappa/velocity-edge", true],
  ["data-quarantine", "DataQuarantine", "Data Pipeline", "Data", "Kafka pipeline that quarantines malformed records on a dead-letter topic instead of stalling the stream.", ["Python", "FastAPI", "Kafka", "Next.js"], "repo", "https://github.com/harshan-aiyappa/data-quarantine", true],
  ["route-master", "RouteMaster", "AI Cost Routing", "AI · Agents", "Cost-optimized LLM router that scores each prompt's complexity and routes to the cheapest capable model, with measured savings.", ["TypeScript", "Node.js", "LLM", "Docker"], "repo", "https://github.com/harshan-aiyappa/route-master", true],
  ["driftwatch-pro", "DriftWatch Pro", "MLOps · Drift", "Data", "Statistical data-drift detection with a two-sample KS-test and PSI, per-feature baselines, and severity-graded alerts.", ["Python", "NumPy", "MLOps", "Docker"], "repo", "https://github.com/harshan-aiyappa/driftwatch-pro", true],
  ["event-replay", "EventReplay", "Event Sourcing", "Distributed", "Event-sourced state reconstruction with deterministic replay, time-travel to any sequence, and snapshots.", ["TypeScript", "Node.js", "Event Sourcing", "Docker"], "repo", "https://github.com/harshan-aiyappa/event-replay", true],
  ["chrono-sync", "ChronoSync", "Distributed Time", "Distributed", "Vector clocks in Rust for distributed causal ordering — detects happens-before and truly concurrent events.", ["Rust", "Vector Clocks", "Distributed Systems"], "repo", "https://github.com/harshan-aiyappa/chrono-sync", true],
  ["docmind-ai", "DocMind AI", "RAG", "AI · Agents", "PDF question answering over ChromaDB, with switchable cloud (OpenAI) and local (Ollama) models for embeddings and generation.", ["Python", "FastAPI", "LangChain", "ChromaDB", "Ollama"], "repo", "https://github.com/harshan-aiyappa/docmind-ai", false],
  ["agent-core", "Agent Core", "Agent Framework", "AI · Agents", "ReAct agent on LangGraph with tool use and Redis-backed persistent memory, running on local models.", ["Python", "LangGraph", "Ollama", "Redis"], "repo", "https://github.com/harshan-aiyappa/agent-core", false],
  ["inference-hub", "InferenceHub", "Inference Gateway", "AI · Agents", "Polyglot inference gateway: a Node.js edge service calls a Python model service over gRPC with shared Protobuf contracts.", ["Node.js", "Express", "Python", "gRPC", "Protobuf"], "repo", "https://github.com/harshan-aiyappa/inference-hub", false],
  ["voicesync-ai", "VoiceSync AI", "Private / Offline", "Voice · Audio", "Offline transcription: the browser uploads to MinIO via a pre-signed URL and FastAPI transcribes locally with Faster-Whisper. No external services.", ["React", "FastAPI", "Faster-Whisper", "MinIO"], "repo", "https://github.com/harshan-aiyappa/voicesync-ai", false],
  ["speak-flow", "SpeakFlow", "Speech Practice", "Voice · Audio", "Pronunciation practice that scores Web Speech API transcripts against a target phrase by edit distance.", ["React", "Web Speech API", "Vite"], "repo", "https://github.com/harshan-aiyappa/speak-flow", false],
  ["order-saga", "OrderSaga", "Saga Pattern", "Distributed", "Reference distributed saga with compensating transactions across microservices.", ["Node.js", "RabbitMQ", "PostgreSQL", "Next.js"], "repo", "https://github.com/harshan-aiyappa/order-saga", false],
  ["ring-route", "RingRoute", "Request Routing", "Distributed", "Request router using a consistent-hashing ring to keep stateful workloads on the same node.", ["Go (Fiber)", "Consistent Hashing"], "repo", "https://github.com/harshan-aiyappa/ring-route", false],
  ["logstream-ai", "LogStream AI", "Observability", "Infra · Security", "Log ingestion service in TypeScript, backed by Redis and MongoDB.", ["TypeScript", "Node.js", "Redis", "MongoDB"], "repo", "https://github.com/harshan-aiyappa/logstream-ai", false],
  ["limit-guard", "LimitGuard", "Rate Limiting", "Infra · Security", "Distributed rate limiter: fixed-window counters enforced atomically in Redis Lua scripts.", ["Redis/Lua", "Node.js"], "repo", "https://github.com/harshan-aiyappa/limit-guard", false],
  ["token-forge", "TokenForge", "Identity / Auth", "Infra · Security", "OIDC-compliant identity provider with MFA hooks and automated key rotation.", ["NestJS", "OIDC/OAuth2", "Redis", "Docker"], "repo", "https://github.com/harshan-aiyappa/token-forge", false],
  ["nexus-shield", "Nexus Shield", "AI Security · PII", "Infra · Security", "AI security gateway that masks PII in real time before requests reach downstream models.", ["NestJS", "Presidio", "Node.js", "Docker"], "repo", "https://github.com/harshan-aiyappa/nexus-shield", false],
  ["lakehouse-pro", "Lakehouse Pro", "Big Data", "Data", "Real-time IoT lakehouse on the medallion architecture with Kafka and ClickHouse.", ["TypeScript", "Kafka", "ClickHouse"], "repo", "https://github.com/harshan-aiyappa/lakehouse-pro", false],
  ["spec-lens", "SpecLens", "NLP · Specs", "Data", "Spec analysis: NLP pulls requirements out of specification documents into a knowledge graph you can explore.", ["Python", "NLP", "Next.js"], "repo", "https://github.com/harshan-aiyappa/spec-lens", false],
  ["tabedaar", "Tabedaar Service", "Logistics Platform", "Web · Product", "All-in-one service platform with admin, merchant, rider, and real-time order modules.", ["React", "Java", "MSSQL"], "prop", "", false],
  ["canada-bizzsp", "Canada Bizzsp", "Media App", "Web · Product", "Short-video business app ecosystem with a full content-management backend.", ["React", "React Native", "Java", "MSSQL"], "prop", "", false],
  ["zeus-biotech", "Zeus Biotech", "Enterprise Platform", "Web · Product", "Full-stack biotech ops platform — Next.js web admin, React Native mobile, Node.js REST API, and MSSQL — unifying orders, distributors, and internal workflows.", ["Next.js", "React Native", "Node.js", "MSSQL"], "prop", "", false],
  ["chit-fund-sys", "Chit Fund System", "FinTech · Legacy", "Web · Product", "Standalone ledger for chit-fund schemes with an accurate interest-calculation engine.", ["JSP/Servlets", "SQL Server", "MVC"], "prop", "", false],
  ["graphical-captcha", "Graphical Captcha Auth", "Research · MCA", "Web · Product", "Graphical-captcha authentication mechanism for high-integrity login flows.", ["C#", "ASP.NET", "MySQL"], "acad", "", false],
  ["early-reviewer-predict", "Early Reviewer Prediction", "Research · BCA", "Data", "System predicting early product reviewers to optimize marketing spend.", ["C#", "MySQL", "Data Mining"], "acad", "", false],
];

export const projects: Project[] = P.map((r) => ({
  id: r[0],
  title: r[1],
  category: r[2],
  group: r[3],
  desc: r[4],
  tech: r[5], // full stack: cards preview the first 3, the modal shows everything
  action: r[6],
  url: r[7],
  featured: r[8],
  img: r[9] === false ? "" : `/projects/${r[0]}.webp`,
  alt: `${r[1]} project thumbnail`,
})).sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));

export const featuredProjects = projects.filter((p) => p.featured);
