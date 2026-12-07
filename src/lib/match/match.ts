// JD Match: compares a pasted job description with the evidence on this site. Deterministic and
// client-side by design: the text never leaves the browser, nothing is generated, and every
// "match" points at a real project, role or skill entry. A model may summarise; it may not
// decide what counts as evidence.

import { experience, hero, skills, yearsExperience } from "@/lib/content";
import { projects } from "@/lib/work";

type Term = { name: string; aliases: RegExp; area: string };

// Terms a job description commonly asks for. Each alias regex is word-bounded and case-insensitive.
// Coverage matters more than elegance: a term missing here can't count as a match OR as a gap.
const pattern = (alts: string[]) => `(?<![\\w.+#-])(?:${alts.map((a) => a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?![\\w+#-])`;
const t = (name: string, area: string, ...alts: string[]): Term => ({ name, area, aliases: new RegExp(pattern([name, ...alts]), "i") });
/** Case-sensitive: for names that are also everyday words ("go live", "express interest", "spring"). */
const cs = (name: string, area: string, ...alts: string[]): Term => ({ name, area, aliases: new RegExp(pattern([name, ...alts])) });

export const CATALOG: Term[] = [
  // AI / LLM
  t("LLM", "AI", "LLMs", "large language model", "large language models", "GenAI", "generative AI"),
  t("RAG", "AI", "retrieval-augmented generation", "retrieval augmented generation"),
  t("AI agents", "AI", "agentic", "AI agents", "AI agent", "LLM agents", "multi-agent", "autonomous agents"),
  t("LangGraph", "AI"),
  t("LangChain", "AI"),
  t("MCP", "AI", "Model Context Protocol"),
  t("OpenAI", "AI", "GPT-4", "GPT"),
  t("Ollama", "AI"),
  t("vLLM", "AI"),
  t("Vector databases", "AI", "vector database", "vector DB", "vector store", "pgvector", "ChromaDB", "Pinecone", "Weaviate", "Qdrant", "Milvus"),
  t("Embeddings", "AI", "embedding"),
  t("Prompt engineering", "AI", "prompting"),
  t("LLM evaluation", "AI", "evals", "LLM evals", "evaluation frameworks"),
  t("NLP", "AI", "natural language processing", "spaCy"),
  t("PyTorch", "AI"),
  t("TensorFlow", "AI"),
  t("Hugging Face", "AI", "HuggingFace", "transformers"),
  t("Fine-tuning", "AI", "fine tuning", "finetuning", "LoRA"),
  t("MLOps", "AI", "model monitoring", "data drift"),
  t("Computer vision", "AI", "OpenCV", "image recognition"),
  // Voice / realtime
  t("Speech recognition", "Voice", "ASR", "speech-to-text", "speech to text", "STT", "Whisper", "Faster-Whisper", "Deepgram"),
  t("Text-to-speech", "Voice", "TTS", "text to speech", "ElevenLabs", "speech synthesis"),
  t("LiveKit", "Voice"),
  t("WebRTC", "Voice"),
  t("WebSockets", "Voice", "WebSocket", "Socket.IO", "socket.io"),
  // Languages
  t("Python", "Languages"),
  t("TypeScript", "Languages"),
  t("JavaScript", "Languages", "ES6"),
  t("Java", "Languages"),
  cs("Go", "Languages", "Golang", "golang"),
  cs("Rust", "Languages"),
  t("C#", "Languages", ".NET", "dotnet", "ASP.NET"),
  t("C++", "Languages"),
  t("Kotlin", "Languages"),
  cs("Swift", "Languages"),
  t("Scala", "Languages"),
  t("PHP", "Languages"),
  t("Ruby", "Languages", "Rails"),
  // Web / backend
  t("React", "Web", "React.js", "ReactJS"),
  t("Next.js", "Web", "NextJS"),
  t("React Native", "Web"),
  t("Vue", "Web", "Vue.js"),
  t("Angular", "Web"),
  t("Node.js", "Web", "NodeJS", "Node"),
  cs("Express", "Web", "Express.js", "express.js", "ExpressJS"),
  t("NestJS", "Web"),
  t("FastAPI", "Web"),
  t("Django", "Web"),
  cs("Flask", "Web"),
  cs("Spring", "Web", "Spring Boot"),
  t("GraphQL", "Web"),
  t("gRPC", "Web", "Protobuf", "protocol buffers"),
  t("REST APIs", "Web", "REST", "RESTful"),
  t("Tailwind", "Web", "Tailwind CSS"),
  // Data
  t("PostgreSQL", "Data", "Postgres"),
  t("MySQL", "Data"),
  t("SQL Server", "Data", "MSSQL"),
  t("MongoDB", "Data", "Mongo"),
  t("Redis", "Data"),
  t("Kafka", "Data", "Apache Kafka"),
  t("RabbitMQ", "Data"),
  t("NATS", "Data"),
  t("ClickHouse", "Data"),
  t("CockroachDB", "Data"),
  t("Elasticsearch", "Data", "OpenSearch"),
  cs("Spark", "Data", "PySpark", "Apache Spark"),
  t("Airflow", "Data", "Apache Airflow"),
  t("dbt", "Data"),
  t("Snowflake", "Data"),
  t("BigQuery", "Data"),
  t("DynamoDB", "Data"),
  t("Cassandra", "Data"),
  t("Neo4j", "Data", "graph database", "knowledge graph"),
  t("Data pipelines", "Data", "ETL", "ELT", "data pipeline", "streaming pipelines"),
  // Infra / cloud
  t("Docker", "Infra", "containers", "containerization"),
  t("Kubernetes", "Infra", "K8s", "EKS", "GKE", "AKS"),
  t("Terraform", "Infra", "infrastructure as code", "IaC"),
  t("AWS", "Infra", "Amazon Web Services", "Lambda", "S3", "EC2"),
  t("Azure", "Infra"),
  t("GCP", "Infra", "Google Cloud"),
  t("CI/CD", "Infra", "continuous integration", "continuous delivery", "GitHub Actions", "Jenkins", "GitLab CI"),
  t("Observability", "Infra", "monitoring", "Prometheus", "Grafana", "OpenTelemetry", "Datadog"),
  t("Linux", "Infra"),
  t("Nginx", "Infra"),
  // Architecture
  t("Microservices", "Architecture", "microservice"),
  t("Distributed systems", "Architecture", "distributed system"),
  t("Event-driven architecture", "Architecture", "event-driven", "event driven", "event sourcing", "CQRS"),
  t("System design", "Architecture", "scalable systems", "scalability", "high availability"),
  t("Rate limiting", "Architecture", "rate limiter"),
  t("OAuth / OIDC", "Architecture", "OAuth", "OAuth2", "OIDC", "OpenID Connect", "SSO", "Keycloak"),
  t("Security", "Architecture", "PII", "data privacy", "GDPR"),
  t("Mentoring", "Leadership", "mentor", "mentored", "mentoring", "mentorship", "coaching"),
];

export type Evidence = { kind: "project" | "role" | "skill"; label: string; href?: string };
export type TermMatch = { term: string; area: string; evidence: Evidence[]; strength: "strong" | "listed" };

function evidenceFor(term: Term): Evidence[] {
  const out: Evidence[] = [];
  for (const p of projects) {
    const raw = `${p.title} ${p.category} ${p.desc} ${p.tech.join(" ")}`; // category: DocMind AI is "RAG" there
    const hay = `${raw} ${raw.replace(/-/g, " ")}`; // "Event-sourcing" should match "event sourcing"
    if (term.aliases.test(hay)) out.push({ kind: "project", label: p.title, href: p.url || undefined });
  }
  for (const e of experience.items) {
    const text = `${e.role} ${e.desc}`;
    if (term.aliases.test(`${text} ${text.replace(/-/g, " ")}`)) out.push({ kind: "role", label: `${e.role}, ${e.org}` });
  }
  // Headline stats are claims the site makes (e.g. "250+ Students & interns mentored").
  for (const st of hero.stats) {
    if (term.aliases.test(st.label)) out.push({ kind: "role", label: `${st.value}${st.suffix} ${st.label.toLowerCase()}` });
  }
  for (const g of skills.groups) {
    for (const item of g.items) if (term.aliases.test(item)) out.push({ kind: "skill", label: `${item} (${g.label})` });
  }
  return out;
}

export type MatchResult = {
  score: number;
  matched: TermMatch[];
  gaps: { term: string; area: string }[];
  years: { required: number | null; have: number; meets: boolean | null };
  termsFound: number;
};

export function matchJD(jd: string): MatchResult {
  const text = jd.slice(0, 20_000);
  const found = CATALOG.filter((term) => term.aliases.test(text));
  const matched: TermMatch[] = [];
  const gaps: { term: string; area: string }[] = [];
  for (const term of found) {
    const evidence = evidenceFor(term);
    if (!evidence.length) gaps.push({ term: term.name, area: term.area });
    else matched.push({ term: term.name, area: term.area, evidence, strength: evidence.some((e) => e.kind !== "skill") ? "strong" : "listed" });
  }
  // A skill that's only listed counts half: a project or a role is the stronger proof.
  const points = matched.reduce((s, m) => s + (m.strength === "strong" ? 1 : 0.5), 0);
  const score = found.length ? Math.round((points / found.length) * 100) : 0;

  const yearsMatch = [...text.matchAll(/(\d{1,2})\s*\+?\s*(?:-|–|to)?\s*(?:\d{1,2}\s*)?\+?\s*years?/gi)].map((m) => Number(m[1])).filter((n) => n > 0 && n < 30);
  const required = yearsMatch.length ? Math.min(...yearsMatch) : null;

  return {
    score,
    matched: matched.sort((a, b) => (a.strength === b.strength ? 0 : a.strength === "strong" ? -1 : 1)),
    gaps,
    years: { required, have: yearsExperience, meets: required === null ? null : yearsExperience >= required },
    termsFound: found.length,
  };
}
