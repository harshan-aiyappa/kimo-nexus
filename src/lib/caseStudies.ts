// Case studies for the six featured projects, condensed from each repo's README,
// docs/ARCHITECTURE.md and docs/FAILURE_SCENARIOS.md.
//
// Rule: design only. The repo READMEs carry headline numbers ("<200 ms", "1 ms", "99%",
// "zero data loss") that were never benchmarked. Those stay out. What's here is the problem,
// the data flow, the decisions with their alternatives, how each failure is handled, and
// configuration values that are facts of the design (a TTL, a beam size), not measurements.

export interface CaseStudy {
  problem: string;
  /** The data path, left to right. */
  flow: string[];
  decisions: { choice: string; over: string; why: string }[];
  failures: { when: string; then: string }[];
  /** Configuration facts, shown as mono chips. */
  params?: string[];
  /** Repo-relative path of the architecture doc. */
  doc: string;
}

export const caseStudies: Record<string, CaseStudy> = {
  "nexus-swarm": {
    problem:
      "A single LLM chain can't research, draft and check its own report, and it can't stop for a person to approve the research before the write-up starts.",
    flow: ["Goal", "Manager", "Researcher", "Human approval", "Writer", "Reviewer", "Report"],
    decisions: [
      { choice: "LangGraph state machine", over: "a linear chain", why: "The Writer ↔ Reviewer loop and the approval pause need cycles and explicit state. A chain has neither." },
      { choice: "Checkpointer + interrupt_before", over: "one long request", why: "The run stops at the approval breakpoint, the UI collects a decision, and the graph resumes where it left off." },
      { choice: "Typed AgentState", over: "free-form messages", why: "goal, iterations, research_notes, draft, revision_notes and next_agent are explicit fields, so every node reads and writes the same contract." },
    ],
    failures: [
      { when: "An agent returns malformed output", then: "Validation catches it and routes the error back to that agent to correct itself." },
      { when: "Writer and Reviewer keep bouncing", then: "The iterations counter caps the loop and hands off to a human or returns a partial result." },
      { when: "The model provider rate-limits", then: "Exponential backoff at the provider layer." },
    ],
    params: ["Manager on GPT-4o-mini", "FastAPI streams agent events", "Next.js dashboard"],
    doc: "docs/ARCHITECTURE.md",
  },

  "vox-agent-neural": {
    problem: "Live captions with no GPU and no cloud speech API, where a bad network shouldn't freeze the audio.",
    flow: ["Mic", "LiveKit SFU (UDP)", "Python agent", "VAD", "Faster-Whisper INT8", "WebSocket (TCP)", "UI"],
    decisions: [
      { choice: "Audio over WebRTC, text over WebSocket", over: "everything over one WebSocket", why: "On a lossy link TCP's head-of-line blocking stalls the audio. UDP can drop a late audio packet; text needs every byte." },
      { choice: "Faster-Whisper on the CPU", over: "a cloud speech API", why: "No network round trip per chunk, audio never leaves the machine, and interim text shows while you talk." },
      { choice: "Inference in its own process", over: "one monolith", why: "If the model runs out of memory, the socket stays up to tell the user it's restarting." },
    ],
    failures: [
      { when: "The CPU saturates", then: "Backpressure: chunks are dropped once the queue is deeper than 3, and the client shows an overload notice." },
      { when: "A long monologue never pauses", then: "After 30 s of continuous speech the Whisper buffer is force-flushed. About 0.5 s of audio is lost; the engine unfreezes." },
      { when: "The WebSocket drops", then: "The client redials every 2 s, up to 5 attempts." },
    ],
    params: ["3 s rolling window", "beam size 1", "temperature 0", "Whisper base, INT8", "UI warns when turnaround passes 2 s"],
    doc: "docs/ARCHITECTURE.md",
  },

  "live-nexus-ai": {
    problem: "Real-time transcription on an ordinary CPU that stays real-time when load spikes, instead of drifting seconds behind the speaker.",
    flow: ["Browser mic", "LiveKit Cloud SFU", "Python worker", "webrtcvad gate", "Faster-Whisper", "DataChannel", "UI"],
    decisions: [
      { choice: "LiveKit", over: "raw WebRTC", why: "NAT traversal, STUN/TURN and SFU scaling are solved problems. I spent the time on inference." },
      { choice: "DataChannel for transcripts", over: "a separate WebSocket", why: "Text rides the same peer connection as the audio, so the two stay in step." },
      { choice: "VAD gate before the model", over: "transcribing every frame", why: "Silence and background noise never reach Whisper, which is where the CPU goes." },
    ],
    failures: [
      { when: "CPU stays above 80% for 5 s", then: "The worker hot-swaps base.en for tiny.en, and swaps back below 40%. Accuracy is traded to stay live." },
      { when: "Fan or keyboard noise gets transcribed", then: "VAD aggressiveness goes to mode 3." },
      { when: "The room connection drops", then: "The client reconnects with exponential backoff; transcription resumes without a reload." },
    ],
    params: ["30 ms VAD frames", "worker joins as a silent participant", "double-buffered transcript: final vs interim"],
    doc: "docs/ARCHITECTURE.md",
  },

  "chronicle-ledge": {
    problem: "A ledger where no balance is ever overwritten, so every number can be explained, audited and replayed to any point in time.",
    flow: ["Write API", "CockroachDB event store", "NATS JetStream", "Projection worker", "PostgreSQL read model", "Query API"],
    decisions: [
      { choice: "Event sourcing", over: "CRUD balances", why: "A ledger has to answer why a balance is what it is. CRUD overwrites that answer." },
      { choice: "CQRS", over: "one API and one database", why: "Reads come from a projected PostgreSQL view and scale on their own; the write path stays an append." },
      { choice: "NATS JetStream", over: "Kafka", why: "Lighter to run for internal event distribution, and still durable: consumers resume from an acknowledged sequence." },
    ],
    failures: [
      { when: "Two withdrawals race", then: "The event table's key is (aggregate_id, version), so only one can write the next version. The other fails and retries against fresh state." },
      { when: "The projection worker is down", then: "Writes keep working and reads go stale. On restart it resumes from its last acked sequence and catches up." },
      { when: "A client retries after a partition", then: "Idempotency keys stop the retry from spending twice." },
    ],
    params: ["append-only events", "optimistic concurrency per account", "balance at time T = replay events up to T"],
    doc: "docs/ARCHITECTURE.md",
  },

  "velocity-edge": {
    problem: "Keep a slow API fast under a traffic spike, and keep it answering when the backend goes down.",
    flow: ["Client", "Varnish 7 (VCL)", "Cache in RAM", "Node.js API on a miss", "PostgreSQL"],
    decisions: [
      { choice: "Varnish", over: "Nginx", why: "VCL is programmable caching logic (cache only if a header is present, strip cookies per route), not config bolted onto a web server." },
      { choice: "Self-hosted edge", over: "CloudFront", why: "The same pattern runs on a laptop, on-prem or in Kubernetes, with no vendor lock-in." },
      { choice: "Strip cookies on public routes", over: "caching per user", why: "Public data becomes cacheable; anything that isn't GET or HEAD passes straight through." },
    ],
    failures: [
      { when: "The backend crashes", then: "Grace mode serves the last good copy for up to an hour. An outage becomes stale data." },
      { when: "A cold key gets a burst of requests", then: "Request coalescing sends one fetch to the backend and holds the rest until it returns." },
      { when: "Varnish itself dies", then: "Compose restarts it (restart: always)." },
    ],
    params: ["TTL 60 s", "grace 1 h", "hit/miss via X-Cache header", "backend simulates a 500 ms service"],
    doc: "docs/ARCHITECTURE.md",
  },

  "data-quarantine": {
    problem: "One malformed record shouldn't stall a Kafka pipeline, and it shouldn't be dropped silently either.",
    flow: ["raw-events", "Validator (Pydantic)", "validated-events", "quarantine-dlq", "Postgres + MinIO", "Review & replay UI"],
    decisions: [
      { choice: "Kafka", over: "RabbitMQ", why: "Replay: I can rerun raw-events against a new schema. RabbitMQ deletes a message once it's consumed." },
      { choice: "Claim check (MinIO + Postgres)", over: "payloads in Postgres", why: "Large JSON blobs would bloat the WAL. Postgres keeps the error metadata and an s3_key; MinIO keeps the payload." },
      { choice: "Three validation layers", over: "schema only", why: "Is it JSON, does it match the model, does it make sense (timestamps in the past, amount > 0)." },
    ],
    failures: [
      { when: "A poison-pill record arrives", then: "Schema and business errors go to the DLQ and the offset is committed. Unexpected system errors don't commit, so Kafka redelivers." },
      { when: "A validator instance dies", then: "The consumer group rebalances and another instance resumes from the last committed offset." },
      { when: "Postgres or MinIO is down", then: "Degraded mode: the validator logs and retries the metadata, payloads fall back to local disk, and the consumer never hangs." },
    ],
    params: ["topics: raw-events · validated-events · quarantine-dlq", "status NEW → REVIEWED → REPLAYED"],
    doc: "docs/ARCHITECTURE.md",
  },
};
