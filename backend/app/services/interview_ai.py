import base64
import json
import logging
import re
from typing import Any, Optional

import httpx

from app.config import settings

logger = logging.getLogger("hireready.interview_ai")


INTERVIEW_QUESTION_BANK: dict[str, dict[str, list[dict[str, Any]]]] = {
    "Beginner": {
        "Software Development Engineer": [
            {
                "topic": "Introduction & Projects",
                "question": "Tell me about yourself and walk me through one technical project you are proud of.",
                "keywords": ["project", "built", "backend", "frontend", "database", "api", "react", "python", "java", "challenge", "result"],
            },
            {
                "topic": "Core Data Structures",
                "question": "What is the difference between an Array and a Linked List, and when would you choose one over the other?",
                "keywords": ["memory", "contiguous", "o(1)", "o(n)", "index", "insertion", "deletion", "pointer", "cache"],
            },
            {
                "topic": "Databases & SQL",
                "question": "Explain the difference between a Primary Key and a Foreign Key in relational databases, and what an index does.",
                "keywords": ["unique", "null", "reference", "relationship", "table", "index", "lookup", "query", "join"],
            },
            {
                "topic": "Web & APIs",
                "question": "What happens when a user submits a form in a React app that calls a REST API? Mention HTTP methods and status codes.",
                "keywords": ["post", "get", "json", "http", "200", "201", "400", "401", "server", "response", "validation"],
            },
            {
                "topic": "Behavioral & Growth",
                "question": "Describe a time you got stuck on a bug or tight deadline. How did you debug and resolve it?",
                "keywords": ["debug", "logs", "reproduce", "test", "team", "learned", "fixed", "root cause"],
            },
        ],
        "Full Stack Engineer": [
            {
                "topic": "Full Stack Overview",
                "question": "Tell me about a full-stack application you built and how the frontend, backend, and database communicated.",
                "keywords": ["react", "api", "rest", "database", "state", "auth", "jwt", "deployed"],
            },
            {
                "topic": "Frontend State & Performance",
                "question": "How do you manage state and prevent unnecessary re-renders or slow loading in a React application?",
                "keywords": ["state", "props", "hook", "useeffect", "usememo", "loading", "pagination", "debounce"],
            },
            {
                "topic": "Authentication & Security",
                "question": "How does JWT authentication work between a React frontend and a FastAPI/Node backend?",
                "keywords": ["token", "header", "bearer", "signature", "secret", "expiry", "hash", "password"],
            },
            {
                "topic": "Database Modeling",
                "question": "When would you choose MongoDB (NoSQL) versus PostgreSQL (SQL) for a web product?",
                "keywords": ["schema", "flexible", "document", "relation", "acid", "join", "scale", "transaction"],
            },
            {
                "topic": "Collaboration",
                "question": "How do you handle feedback during code reviews or differing technical opinions in a team project?",
                "keywords": ["review", "feedback", "trade-off", "communicate", "listen", "improve", "test"],
            },
        ],
    },
    "Intermediate": {
        "Software Development Engineer": [
            {
                "topic": "System & Project Architecture",
                "question": "Walk me through your strongest engineering project. What architectural bottleneck did you face and how did you solve it?",
                "keywords": ["latency", "cache", "index", "bottleneck", "architecture", "database", "scale", "async", "metric"],
            },
            {
                "topic": "Algorithms & Complexity",
                "question": "How would you find the top K frequent elements in a stream of millions of events? Discuss time and space complexity.",
                "keywords": ["hashmap", "frequency", "heap", "min-heap", "priority queue", "n log k", "bucket", "space"],
            },
            {
                "topic": "Concurrency & OS",
                "question": "Explain the difference between threads, processes, and async I/O. Which is best for an I/O-heavy API server?",
                "keywords": ["memory", "context switch", "gil", "event loop", "async", "await", "non-blocking", "thread"],
            },
            {
                "topic": "Database Reliability",
                "question": "What are ACID properties, and how do database indexes speed up reads while affecting writes?",
                "keywords": ["atomicity", "consistency", "isolation", "durability", "b-tree", "read", "write", "overhead"],
            },
            {
                "topic": "Behavioral (STAR)",
                "question": "Tell me about a time you took ownership of an ambiguous requirement or disagreed with a teammate's approach.",
                "keywords": ["situation", "task", "action", "result", "data", "compromise", "ownership", "outcome"],
            },
        ],
        "Full Stack Engineer": [
            {
                "topic": "API & Latency Optimization",
                "question": "A dashboard endpoint takes 3 seconds to load under concurrent users. How do you diagnose and optimize it end-to-end?",
                "keywords": ["profiler", "query", "index", "n+1", "cache", "redis", "pagination", "lazy", "bundle"],
            },
            {
                "topic": "Idempotency & Payments/Forms",
                "question": "How do you prevent duplicate submissions or double charges when a user clicks Submit twice on a slow network?",
                "keywords": ["disable", "debounce", "idempotency", "key", "unique", "constraint", "retry", "transaction"],
            },
            {
                "topic": "Frontend Architecture",
                "question": "How do you structure protected routes, token expiration handling, and error boundaries in a production SPA?",
                "keywords": ["interceptor", "401", "refresh", "guard", "route", "error boundary", "fallback", "state"],
            },
            {
                "topic": "Backend Scaling",
                "question": "How would you design rate limiting for a public REST API to protect against abuse?",
                "keywords": ["token bucket", "sliding window", "redis", "429", "ip", "user", "ttl", "middleware"],
            },
            {
                "topic": "Product Thinking",
                "question": "Describe a feature you built where user feedback caused you to redesign the UI or API contract.",
                "keywords": ["feedback", "user", "iterate", "ux", "metric", "redesign", "improved"],
            },
        ],
    },
    "Hard": {
        "Software Development Engineer": [
            {
                "topic": "Deep Algorithmic Optimization",
                "question": "Design an LRU Cache supporting O(1) get and O(1) put operations. Walk through the exact data structures and edge cases.",
                "keywords": ["hashmap", "doubly linked list", "o(1)", "evict", "capacity", "head", "tail", "update"],
            },
            {
                "topic": "Distributed Systems",
                "question": "How would you design a URL shortener or notification service handling 50,000 requests/second with high availability?",
                "keywords": ["hash", "base62", "cache", "redis", "shard", "load balancer", "replica", "queue", "throughput"],
            },
            {
                "topic": "Data Consistency & Locking",
                "question": "Two users try to book the last seat simultaneously. How do you prevent race conditions at the database and API layers?",
                "keywords": ["race condition", "lock", "optimistic", "pessimistic", "transaction", "isolation", "version", "atomic"],
            },
            {
                "topic": "Debugging Production Incidents",
                "question": "Memory usage on your production FastAPI/microservice grows steadily until OOMKill every 6 hours. How do you isolate the leak?",
                "keywords": ["profiler", "heap", "snapshot", "connection pool", "cache", "unbounded", "gc", "metrics", "logs"],
            },
            {
                "topic": "Bar-Raiser Leadership",
                "question": "Tell me about a high-stakes technical mistake or failure you made, what trade-offs led to it, and how you changed team processes afterward.",
                "keywords": ["mistake", "postmortem", "root cause", "monitoring", "alert", "test", "learned", "process"],
            },
        ],
    },
}

DEFAULT_ROLE_FALLBACK = "Software Development Engineer"
FILLER_WORDS = {"um", "uh", "like", "basically", "actually", "literally", "sort of", "kind of", "you know"}

COMPANY_INTERVIEW_QUESTIONS: dict[str, list[dict[str, Any]]] = {
    "Google": [
        {
            "topic": "Large-Scale Graph & Search Systems",
            "question": "How would you design a global autocomplete and query-ranking service with sub-50ms tail latency across billions of searches?",
            "keywords": ["trie", "prefix", "cache", "shard", "latency", "ranking", "replica", "cdn"],
        },
        {
            "topic": "Algorithmic Optimization",
            "question": "Tell me about a problem where your initial O(n^2) approach wasn't fast enough. How did you optimize time and memory complexity?",
            "keywords": ["complexity", "optimize", "hash", "binary", "tradeoff", "memory", "scale"],
        },
    ],
    "Microsoft": [
        {
            "topic": "Cloud Reliability & Multi-Tenancy",
            "question": "In a multi-tenant cloud collaboration app, how do you isolate noisy neighbors and ensure high availability across regions?",
            "keywords": ["tenant", "rate", "quota", "partition", "failover", "region", "availability", "sla"],
        },
        {
            "topic": "Cross-Team Engineering Craft",
            "question": "Describe how you debugged a subtle concurrency or state-synchronization bug and what guardrails you added afterward.",
            "keywords": ["race", "lock", "atomic", "test", "logging", "root", "prevention", "reproduce"],
        },
    ],
    "Amazon": [
        {
            "topic": "Customer Obsession & Ownership",
            "question": "Tell me about a time you noticed a flaw or edge case affecting users that nobody owned, and how you resolved it end-to-end.",
            "keywords": ["customer", "ownership", "root", "metric", "fix", "impact", "deadline"],
        },
        {
            "topic": "Distributed Order Processing",
            "question": "How would you architect an idempotent checkout and inventory reservation pipeline under flash-sale traffic spikes?",
            "keywords": ["idempotent", "queue", "lock", "optimistic", "retry", "eventual", "throughput"],
        },
    ],
    "Atlassian": [
        {
            "topic": "Real-Time Collaboration",
            "question": "How would you design collaborative rich-text issue editing so simultaneous updates from distributed teams stay consistent?",
            "keywords": ["crdt", "ot", "conflict", "websocket", "sync", "version", "latency"],
        },
        {
            "topic": "Teamwork & Code Review",
            "question": "Describe a constructive disagreement during a technical design or code review and how your team reached consensus.",
            "keywords": ["tradeoff", "feedback", "benchmark", "compromise", "team", "documentation", "outcome"],
        },
    ],
    "Goldman Sachs": [
        {
            "topic": "Low-Latency Trading & Risk Systems",
            "question": "How do you guarantee deterministic ordering, auditability, and fault tolerance in a high-throughput financial ledger service?",
            "keywords": ["acid", "transaction", "audit", "immutable", "latency", "lock", "consistency"],
        },
        {
            "topic": "Quantitative Problem Solving",
            "question": "Explain how you would detect anomalous bursts in streaming market ticks using bounded memory.",
            "keywords": ["window", "stream", "heap", "quantile", "memory", "o(1)", "threshold"],
        },
    ],
    "Flipkart": [
        {
            "topic": "Flash-Sale Scale Architecture",
            "question": "During Big Billion Days traffic surges, how would you prevent overselling limited-stock SKUs without hurting checkout latency?",
            "keywords": ["redis", "inventory", "queue", "shard", "circuit", "cache", "consistency"],
        },
        {
            "topic": "Catalog Search & Caching",
            "question": "How do you keep product price and stock caches fresh when sellers update inventory thousands of times per second?",
            "keywords": ["invalidation", "ttl", "cdc", "kafka", "event", "cache", "stale"],
        },
    ],
    "Razorpay": [
        {
            "topic": "Payment Gateway Idempotency",
            "question": "When a mobile client retries a payment request after a network timeout, how do you guarantee the customer isn't charged twice?",
            "keywords": ["idempotency", "key", "webhook", "state", "transaction", "retry", "ledger"],
        },
        {
            "topic": "Webhook Delivery & Resilience",
            "question": "Design a reliable merchant webhook dispatcher that isolates slow merchant endpoints from healthy ones.",
            "keywords": ["queue", "backoff", "dlq", "circuit", "worker", "partition", "timeout"],
        },
    ],
    "Adobe": [
        {
            "topic": "Creative Cloud Rendering & Storage",
            "question": "How would you design versioned cloud asset storage with instant undo/redo and delta synchronization for large media files?",
            "keywords": ["chunk", "delta", "hash", "version", "cdn", "storage", "metadata"],
        },
        {
            "topic": "Performance Engineering",
            "question": "Walk me through profiling and eliminating a memory leak or frame drop in an interactive web or desktop application.",
            "keywords": ["profiler", "heap", "gc", "render", "cache", "worker", "fps"],
        },
    ],
    "Infosys SP": [
        {
            "topic": "Enterprise Modular Architecture",
            "question": "How would you migrate a tightly coupled monolithic legacy service into clean, testable microservices without downtime?",
            "keywords": ["strangler", "api", "contract", "database", "migration", "canary", "rollback"],
        },
        {
            "topic": "Full-Stack Problem Solving",
            "question": "Explain how you choose between SQL and NoSQL data stores for an enterprise analytics and reporting workflow.",
            "keywords": ["schema", "join", "consistency", "scale", "index", "query", "acid"],
        },
    ],
    "TCS Digital": [
        {
            "topic": "Secure API & Cloud Integration",
            "question": "How do you secure REST APIs end-to-end against injection, broken object authorization, and token replay attacks?",
            "keywords": ["jwt", "rbac", "validation", "https", "rate", "sanitize", "auth"],
        },
        {
            "topic": "Core CS & Optimization",
            "question": "How would you diagnose and speed up a slow relational database report running across tens of millions of rows?",
            "keywords": ["index", "explain", "partition", "join", "cache", "pagination", "query"],
        },
    ],
    "NVIDIA": [
        {
            "topic": "GPU Parallelism & Memory Hierarchy",
            "question": "How do coalesced memory access, shared memory, and warp divergence affect kernel throughput on modern GPUs?",
            "keywords": ["warp", "shared", "coalesced", "thread", "bandwidth", "divergence", "occupancy"],
        },
        {
            "topic": "Systems & C++ Performance",
            "question": "Explain how cache locality, lock-free data structures, or DMA transfers reduce latency in high-throughput compute pipelines.",
            "keywords": ["cache", "locality", "atomic", "memory", "simd", "latency", "pipeline"],
        },
    ],
    "Uber": [
        {
            "topic": "Geospatial Dispatch & Matching",
            "question": "How would you index and query millions of moving drivers in real time to match riders within seconds?",
            "keywords": ["geohash", "h3", "quadtree", "shard", "websocket", "latency", "location"],
        },
        {
            "topic": "Dynamic Pricing & Streaming",
            "question": "Design a fault-tolerant telemetry pipeline that computes real-time surge zones from GPS location streams.",
            "keywords": ["kafka", "window", "stream", "partition", "aggregate", "lag", "cache"],
        },
    ],
    "Zomato": [
        {
            "topic": "Live Delivery Tracking",
            "question": "How do you broadcast live rider GPS updates to thousands of concurrent customers efficiently without overwhelming mobile batteries or servers?",
            "keywords": ["websocket", "mqtt", "throttle", "geohash", "cache", "push", "fanout"],
        },
        {
            "topic": "Peak Lunch/Dinner Resilience",
            "question": "What graceful degradation strategies would you put in place when recommendation or review services slow down during peak dinner hours?",
            "keywords": ["circuit", "fallback", "timeout", "cache", "bulkhead", "availability", "graceful"],
        },
    ],
    "PhonePe": [
        {
            "topic": "High-TPS UPI Switching",
            "question": "How do you maintain strict balance consistency and low p99 latency under massive concurrent UPI transaction spikes?",
            "keywords": ["shard", "ledger", "idempotent", "timeout", "lock", "replication", "p99"],
        },
        {
            "topic": "Reconciliation & Fault Handling",
            "question": "If a downstream bank partner returns ambiguous pending states, how do you design automated reconciliation without double debiting?",
            "keywords": ["reconciliation", "state", "cron", "idempotent", "saga", "compensate", "audit"],
        },
    ],
    "Swiggy": [
        {
            "topic": "ETA Prediction & Routing",
            "question": "How would you combine restaurant prep time and real-time rider availability into a fast, accurate delivery ETA service?",
            "keywords": ["feature", "cache", "graph", "queue", "latency", "fallback", "prediction"],
        },
        {
            "topic": "Event-Driven Order Lifecycle",
            "question": "Walk through designing the order state machine across customer, restaurant, and delivery partner apps with out-of-order network events.",
            "keywords": ["state", "event", "sequence", "idempotent", "kafka", "consistency", "retry"],
        },
    ],
    "Cisco": [
        {
            "topic": "Networking & Packet Path",
            "question": "Compare TCP congestion control, QUIC, and TLS handshake overhead when optimizing telemetry across enterprise routers.",
            "keywords": ["tcp", "quic", "congestion", "tls", "rtt", "packet", "throughput"],
        },
        {
            "topic": "Observability & Distributed Tracing",
            "question": "How do you troubleshoot intermittent packet drops or tail latency spikes across a multi-hop microservice mesh?",
            "keywords": ["trace", "tcpdump", "dns", "timeout", "metrics", "keepalive", "mtu"],
        },
    ],
    "Oracle": [
        {
            "topic": "Database Internals & MVCC",
            "question": "Explain how MVCC, write-ahead logging (WAL), and B-Tree page splits work together to support concurrent transactions.",
            "keywords": ["mvcc", "wal", "snapshot", "btree", "isolation", "lock", "durability"],
        },
        {
            "topic": "Cloud Storage & Consistency",
            "question": "How do consensus protocols like Raft or Paxos guarantee linearizability across replicated metadata nodes?",
            "keywords": ["raft", "quorum", "leader", "log", "heartbeat", "split", "consistency"],
        },
    ],
    "Qualcomm": [
        {
            "topic": "Embedded RTOS & Concurrency",
            "question": "What causes priority inversion in real-time embedded firmware, and how do priority inheritance and lock-free ring buffers solve it?",
            "keywords": ["priority", "mutex", "isr", "dma", "ring", "deterministic", "latency"],
        },
        {
            "topic": "Memory & Power Efficiency",
            "question": "How do you optimize data structures and wakeups in C/C++ for tight SoC SRAM budgets and low battery drain?",
            "keywords": ["alignment", "stack", "cache", "interrupt", "sleep", "memory", "bitmask"],
        },
    ],
    "Accenture": [
        {
            "topic": "Cloud Migration & DevOps",
            "question": "How do you design a CI/CD pipeline with automated quality gates, blue-green deployment, and zero-downtime schema changes?",
            "keywords": ["pipeline", "blue", "rollback", "backward", "container", "test", "deploy"],
        },
        {
            "topic": "Client-Centric Engineering",
            "question": "Tell me how you gathered ambiguous requirements from stakeholders and translated them into clear technical milestones.",
            "keywords": ["requirement", "stakeholder", "scope", "milestone", "tradeoff", "communication", "delivery"],
        },
    ],
    "Wipro Turbo": [
        {
            "topic": "Clean API & Full-Stack Design",
            "question": "How do you structure REST pagination, caching headers, and validation in a production backend serving mobile and web clients?",
            "keywords": ["cursor", "etag", "validation", "status", "schema", "index", "cache"],
        },
        {
            "topic": "Debugging & Code Quality",
            "question": "Describe a tricky production or test failure you isolated using logs, unit tests, and binary search debugging.",
            "keywords": ["reproduce", "log", "unit", "edge", "root", "fix", "regression"],
        },
    ],
}


def _match_company_questions(company_name: str) -> list[dict[str, Any]]:
    if not company_name:
        return []
    if company_name in COMPANY_INTERVIEW_QUESTIONS:
        return COMPANY_INTERVIEW_QUESTIONS[company_name]
    lower_name = company_name.lower()
    for key, questions in COMPANY_INTERVIEW_QUESTIONS.items():
        if key.lower() == lower_name or key.lower().split()[0] in lower_name:
            return questions
    return []


def build_interview_questions(company_name: str, job_role: str, difficulty: str) -> list[dict[str, Any]]:
    diff_bank = INTERVIEW_QUESTION_BANK.get(difficulty, INTERVIEW_QUESTION_BANK["Intermediate"])
    # Map any role to closest matching role template, keeping company/role flavor in prompt
    role_key = job_role if job_role in diff_bank else (
        "Full Stack Engineer" if "Full Stack" in job_role and "Full Stack Engineer" in diff_bank else DEFAULT_ROLE_FALLBACK
    )
    base_questions = diff_bank.get(role_key, INTERVIEW_QUESTION_BANK["Intermediate"][DEFAULT_ROLE_FALLBACK])
    company_specific = _match_company_questions(company_name)

    combined = list(company_specific) + list(base_questions)
    selected = combined[:5]

    tailored = []
    for idx, q in enumerate(selected):
        prefix = f"[{company_name} • {job_role}] " if idx == 0 else ""
        tailored.append({
            "index": idx,
            "topic": q["topic"],
            "question": f"{prefix}{q['question']}",
            "keywords": q["keywords"],
        })
    return tailored


def evaluate_interview_answer(
    question_obj: dict[str, Any],
    answer_text: str,
    difficulty: str,
    answer_mode: str = "text",
) -> dict[str, Any]:
    cleaned = answer_text.strip()
    words = re.findall(r"\b[a-zA-Z0-9_+#.-]+\b", cleaned.lower())
    word_count = len(words)
    sentences = [s.strip() for s in re.split(r"[.!?]+", cleaned) if s.strip()]

    keywords = question_obj.get("keywords", [])
    lower_text = cleaned.lower()
    matched_keywords = [kw for kw in keywords if kw in lower_text]
    kw_ratio = (len(matched_keywords) / len(keywords)) if keywords else 0.5

    # Filler word penalty
    filler_hits = sum(lower_text.count(fw) for fw in FILLER_WORDS)

    # Length & depth score
    ideal_words = 45 if difficulty == "Beginner" else (65 if difficulty == "Intermediate" else 80)
    length_ratio = min(word_count / ideal_words, 1.15)

    # Communication: sentence structure, clarity, low fillers
    comm_base = 42 + (32 * min(length_ratio, 1.0)) + (16 if len(sentences) >= 2 else 4) - min(filler_hits * 4, 16)
    if word_count < 8:
        comm_base = min(comm_base, 38)
    communication = int(max(25, min(98, round(comm_base))))

    # Confidence: decisive framing, first-person ownership, minimal hesitation
    confidence_markers = ["i built", "i designed", "i implemented", "we used", "because", "therefore", "trade-off", "result", "ensure"]
    conf_hits = sum(1 for m in confidence_markers if m in lower_text)
    conf_base = 45 + (24 * min(length_ratio, 1.0)) + min(conf_hits * 6, 22) - min(filler_hits * 5, 18)
    if answer_mode == "voice" and word_count >= 25:
        conf_base += 4
    if word_count < 8:
        conf_base = min(conf_base, 35)
    confidence = int(max(25, min(98, round(conf_base))))

    # Technical accuracy: keyword coverage + complexity/concrete terms
    tech_base = 32 + (58 * min(kw_ratio * 1.45, 1.0)) + (8 if length_ratio >= 0.6 else 0)
    if word_count < 6:
        tech_base = min(tech_base, 30)
    technical_accuracy = int(max(20, min(98, round(tech_base))))

    # Answer quality: overall synthesis of depth, structure, and precision
    answer_quality = int(round(0.30 * communication + 0.25 * confidence + 0.45 * technical_accuracy))

    # Constructive feedback
    missing_keywords = [kw for kw in keywords if kw not in matched_keywords][:3]
    if answer_quality >= 80:
        tone = "Strong response! You explained the core concepts clearly and backed them up with solid technical depth."
    elif answer_quality >= 60:
        tone = "Good foundation. Your answer hits relevant points, though adding concrete complexity or architecture details will elevate it."
    else:
        tone = "Too brief or missing key technical anchors. Expand with concrete mechanisms, edge cases, and a structured example."

    tip = (
        f"Try weaving in concepts like {', '.join(missing_keywords)}."
        if missing_keywords
        else "Great concept coverage—keep structuring responses with Problem -> Approach -> Trade-off."
    )

    if filler_hits > 2:
        tip += " Watch out for filler phrases ('like', 'basically') to sound sharper."

    return {
        "communication": communication,
        "confidence": confidence,
        "technical_accuracy": technical_accuracy,
        "answer_quality": answer_quality,
        "evaluated": True,
        "evaluation_source": "text_rubric",
        "matched_keywords": matched_keywords,
        "missing_keywords": missing_keywords,
        "summary": f"{tone} {tip}",
        "interviewer_reply": (
            f"Thank you for walking through that. {tone} "
            + (f"As a quick follow-up mental note: {tip}" if missing_keywords else "Let's move to the next question.")
        ),
    }


async def evaluate_interview_audio_with_gemini(
    question_obj: dict[str, Any],
    audio_bytes: bytes,
    mime_type: str,
    difficulty: str,
) -> Optional[dict[str, Any]]:
    """Evaluate recorded student audio directly via Gemini multimodal API when GEMINI_API_KEY is configured."""
    if not settings.gemini_api_key:
        return None

    encoded_audio = base64.b64encode(audio_bytes).decode("ascii")
    clean_mime = (mime_type or "audio/webm").split(";")[0].strip()
    keywords = ", ".join(question_obj.get("keywords", []))

    prompt = (
        "You are a technical interviewer evaluating a college placement candidate's recorded audio answer.\n"
        f"Difficulty: {difficulty}\n"
        f"Question: {question_obj.get('question', '')}\n"
        f"Expected concepts/keywords: {keywords}\n\n"
        "Listen directly to the candidate's audio response and return ONLY valid JSON with keys:\n"
        "- communication (integer 0-100)\n"
        "- confidence (integer 0-100)\n"
        "- technical_accuracy (integer 0-100)\n"
        "- answer_quality (integer 0-100)\n"
        "- summary (string, 1-2 sentences of constructive evaluation)\n"
        "- interviewer_reply (string, natural interviewer acknowledgment)"
    )

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.gemini_model}:generateContent"
    body = {
        "contents": [
            {
                "parts": [
                    {"text": prompt},
                    {"inlineData": {"mimeType": clean_mime, "data": encoded_audio}},
                ]
            }
        ],
        "generationConfig": {"responseMimeType": "application/json", "temperature": 0.3},
    }

    try:
        async with httpx.AsyncClient(timeout=35.0) as client:
            resp = await client.post(url, params={"key": settings.gemini_api_key}, json=body)
            if resp.status_code != 200:
                logger.warning("Gemini audio evaluation returned status %s", resp.status_code)
                return None
            payload = resp.json()
            text_out = (
                payload.get("candidates", [{}])[0]
                .get("content", {})
                .get("parts", [{}])[0]
                .get("text", "")
            )
            parsed = json.loads(text_out)
            comm = int(max(0, min(100, int(parsed.get("communication", 70)))))
            conf = int(max(0, min(100, int(parsed.get("confidence", 70)))))
            tech = int(max(0, min(100, int(parsed.get("technical_accuracy", 70)))))
            qual = int(max(0, min(100, int(parsed.get("answer_quality", round((comm + conf + tech) / 3))))))
            return {
                "communication": comm,
                "confidence": conf,
                "technical_accuracy": tech,
                "answer_quality": qual,
                "evaluated": True,
                "evaluation_source": "gemini_audio",
                "matched_keywords": [],
                "missing_keywords": [],
                "summary": str(parsed.get("summary", "Audio response evaluated by Gemini.")),
                "interviewer_reply": str(parsed.get("interviewer_reply", "Thank you for your spoken response.")),
            }
    except Exception as exc:
        logger.warning("Gemini audio evaluation failed: %s", exc)
        return None


def summarize_interview_session(turns: list[dict[str, Any]], company_name: str, difficulty: str) -> dict[str, Any]:
    if not turns:
        return {
            "overall_score": 0,
            "has_evaluated_scores": False,
            "scores": {"communication": 0, "confidence": 0, "technical_accuracy": 0, "answer_quality": 0},
            "recommendations": ["Complete at least one interview question to generate tailored feedback."],
        }

    evaluated_turns = [t for t in turns if t.get("feedback", {}).get("evaluated", True)]
    if not evaluated_turns:
        return {
            "overall_score": 0,
            "has_evaluated_scores": False,
            "scores": {"communication": 0, "confidence": 0, "technical_accuracy": 0, "answer_quality": 0},
            "recommendations": [
                "Your audio responses were recorded and saved for playback.",
                "To enable automatic AI audio grading, configure GEMINI_API_KEY in backend/.env, or use Text Mode for rubric keyword scoring.",
            ],
        }

    avg_comm = round(sum(t["feedback"]["communication"] for t in evaluated_turns) / len(evaluated_turns))
    avg_conf = round(sum(t["feedback"]["confidence"] for t in evaluated_turns) / len(evaluated_turns))
    avg_tech = round(sum(t["feedback"]["technical_accuracy"] for t in evaluated_turns) / len(evaluated_turns))
    avg_qual = round(sum(t["feedback"]["answer_quality"] for t in evaluated_turns) / len(evaluated_turns))
    overall = round(0.25 * avg_comm + 0.20 * avg_conf + 0.35 * avg_tech + 0.20 * avg_qual)

    recs = []
    if avg_tech < 75:
        recs.append(f"Deepen {company_name}-aligned technical terminology, time/space complexity, and edge cases for {difficulty} rounds.")
    if avg_comm < 75:
        recs.append("Structure answers into crisp 3-part explanations: direct answer, core mechanism, and practical example.")
    if avg_conf < 75:
        recs.append("Practice speaking clearly and concisely without hedging words to project stronger ownership.")
    if avg_qual >= 80:
        recs.append("Excellent consistency! Challenge yourself with the next difficulty tier or system design follow-ups.")
    if not recs:
        recs.append("Review missed concepts from each turn and quantify project impact with numbers.")

    return {
        "overall_score": overall,
        "has_evaluated_scores": True,
        "scores": {
            "communication": avg_comm,
            "confidence": avg_conf,
            "technical_accuracy": avg_tech,
            "answer_quality": avg_qual,
        },
        "recommendations": recs,
    }
