from typing import Any


# Curated signature company technical prompts & domain MCQs (used to enrich flagship companies
# alongside deterministic domain-tailored generators for all 86 companies).
SIGNATURE_TECHNICAL_PROMPTS: dict[str, list[dict[str, Any]]] = {
    "Google": [
        {
            "topic": "Large-Scale Autocomplete & Search Ranking",
            "question": "How would you design a global prefix-autocomplete service returning ranked suggestions under 50ms tail latency?",
            "points": ["Trie / prefix index sharded by prefix range", "Top-K precomputed hot nodes cached in memory/CDN", "Async log aggregation for ranking weights"],
            "skills": ["System Design", "Tries", "Caching"],
            "follow_ups": ["How do you handle offensive query filtering without rebuilding the entire trie?", "How would you avoid hot shards for popular prefixes?"],
            "rubric": "Evaluate latency budgeting, prefix sharding strategy, and cache freshness tradeoff.",
        },
        {
            "topic": "Complexity Optimization",
            "question": "Walk through optimizing an O(n^2) similarity computation over millions of documents into sub-quadratic runtime.",
            "points": ["Shingling + MinHash / LSH candidate bucketing", "Inverted index pruning", "Precision vs recall tradeoff"],
            "skills": ["Algorithms", "Hashing", "Complexity"],
            "follow_ups": ["How does memory footprint change if documents exceed RAM?"],
            "rubric": "Look for clear asymptotic reasoning and practical data structures.",
        },
    ],
    "Microsoft": [
        {
            "topic": "Multi-Tenant Cloud Isolation",
            "question": "In a multi-tenant SaaS collaboration platform, how do you isolate noisy neighbors and maintain regional SLA?",
            "points": ["Per-tenant rate limiting and token buckets", "Partition keys + shard isolation for heavy tenants", "Health probes and active-passive regional failover"],
            "skills": ["Cloud Architecture", "Rate Limiting", "Resilience"],
            "follow_ups": ["When would you move a large enterprise tenant onto a dedicated shard?"],
            "rubric": "Assess fairness controls, partition isolation, and graceful degradation.",
        },
    ],
    "Amazon": [
        {
            "topic": "Idempotent Flash-Sale Checkout",
            "question": "Design an inventory reservation and checkout workflow that avoids overselling limited SKUs during sudden traffic spikes.",
            "points": ["Atomic Redis/DB decrement with TTL lease", "Idempotency keys on checkout retries", "Async dead-letter recovery for abandoned carts"],
            "skills": ["Concurrency", "Distributed Locking", "Queues"],
            "follow_ups": ["What happens if payment succeeds right as the reservation TTL expires?"],
            "rubric": "Check atomic reservation guarantees and failure compensation.",
        },
    ],
    "Flipkart": [
        {
            "topic": "Machine Coding & Inventory Concurrency",
            "question": "How would you structure clean modular classes for a flash-sale coupon & inventory engine tested in a 90-minute machine coding round?",
            "points": ["Separation of domain models, repository interfaces, and service rules", "Thread-safe stock locks per SKU", "Strategy pattern for extensible discount rules"],
            "skills": ["OOP Design", "Concurrency", "Clean Code"],
            "follow_ups": ["How do you keep business logic unit-testable without a database running?"],
            "rubric": "Look for SOLID boundaries, concurrency safety, and extensibility.",
        },
    ],
    "Razorpay": [
        {
            "topic": "Payment Idempotency & Webhook Isolation",
            "question": "Design a reliable merchant webhook delivery pipeline so one slow merchant endpoint never delays webhooks for healthy merchants.",
            "points": ["Per-merchant partitioned queues or rate-capped worker pools", "Exponential backoff + Dead Letter Queue", "HMAC signature verification & idempotency key"],
            "skills": ["Queues", "Fault Isolation", "Payments"],
            "follow_ups": ["How do you let a merchant replay missed events safely?"],
            "rubric": "Evaluate bulkhead isolation, retry backoff, and signature integrity.",
        },
    ],
    "PhonePe": [
        {
            "topic": "High-TPS UPI Ledger Consistency",
            "question": "When an external partner bank times out leaving a transaction PENDING, how do you reconcile state without double-debiting?",
            "points": ["Append-only immutable ledger entries", "Async status polling state machine + idempotent refunds", "T+1 automated bank settlement reconciliation"],
            "skills": ["ACID Ledgers", "State Machines", "Reconciliation"],
            "follow_ups": ["How do you bound queue backlog during upstream bank downtime?"],
            "rubric": "Assess zero-loss accounting mindset and unambiguous state transitions.",
        },
    ],
    "NVIDIA": [
        {
            "topic": "GPU Parallelism & Memory Hierarchy",
            "question": "How do warp divergence, shared-memory bank conflicts, and coalesced global loads influence GPU kernel throughput?",
            "points": ["Threads in a warp execute SIMT branches serially when diverging", "Coalesced adjacent addresses combine into fewer memory transactions", "Tiling into shared memory cuts global DRAM stalls"],
            "skills": ["GPU Architecture", "Parallel Computing", "Memory Hierarchy"],
            "follow_ups": ["How does register pressure limit occupancy on an SM?"],
            "rubric": "Verify genuine hardware memory-hierarchy intuition.",
        },
    ],
    "Qualcomm": [
        {
            "topic": "RTOS Priority Inversion",
            "question": "Explain priority inversion in embedded RTOS scheduling and how priority inheritance + lock-free ring buffers mitigate it.",
            "points": ["Medium-priority task preempts low-priority mutex holder blocking high-priority task", "Priority inheritance elevates holder temporarily", "SPSC lock-free ring buffers avoid mutexes in ISRs"],
            "skills": ["RTOS", "Embedded C", "Concurrency"],
            "follow_ups": ["Why must interrupt service routines (ISRs) remain short and non-blocking?"],
            "rubric": "Look for deterministic real-time scheduling clarity.",
        },
    ],
    "Goldman Sachs": [
        {
            "topic": "Deterministic Order Matching & Risk",
            "question": "How do you preserve strict price-time priority ordering and full auditability in a low-latency order ledger?",
            "points": ["Single-writer sequencer / LMAX ring buffer for deterministic ordering", "Monotonic sequence IDs + immutable event log", "Bounded heaps/balanced trees per price level"],
            "skills": ["Low Latency", "Data Structures", "Auditability"],
            "follow_ups": ["How would you recover in-memory order book state quickly after a crash?"],
            "rubric": "Assess determinism, complexity bounds, and audit logs.",
        },
    ],
    "Uber": [
        {
            "topic": "Geospatial Driver Indexing",
            "question": "How do H3 hexagons or Quadtrees help match riders to nearby drivers with sub-second geospatial updates?",
            "points": ["Fixed-resolution spatial cell IDs enable fast k-ring neighbor lookups", "In-memory sharded location index with TTL expiration", "ETA ranking via road-graph routing after spatial filtering"],
            "skills": ["Geospatial Systems", "Distributed Sharding", "Low Latency"],
            "follow_ups": ["How do you handle boundary drivers near city borders or rivers?"],
            "rubric": "Check spatial indexing mechanics and write-heavy update scaling.",
        },
    ],
    "Deloitte": [
        {
            "topic": "Enterprise Cloud & Business Tradeoff Case",
            "question": "A retail enterprise sees database infrastructure costs doubling annually. How would you structure a cost-and-performance audit?",
            "points": ["Separate workload metrics: read/write QPS, storage retention, idle instances", "Classify quick wins (indexing, read caching, cold tiering) vs structural redesign", "Estimate ROI and migration risk per phase"],
            "skills": ["Consulting Case", "Cloud FinOps", "Stakeholder Framing"],
            "follow_ups": ["How do you present technical tradeoffs to non-technical finance stakeholders?"],
            "rubric": "Look for MECE structure, quantifiable hypotheses, and clear executive framing.",
        },
    ],
    "Bosch": [
        {
            "topic": "Automotive CAN Bus & Embedded Safety",
            "question": "How do CAN frame arbitration and watchdog timers keep safety-critical automotive ECUs responsive under bus bursts?",
            "points": ["Dominant-zero ID arbitration guarantees highest-priority safety messages transmit first", "Hardware watchdog resets stalled firmware safely", "Cyclic CRC checks catch EMI bit flips"],
            "skills": ["CAN Protocol", "Embedded Safety", "Diagnostics"],
            "follow_ups": ["What causes bus-off state on a CAN controller and how does recovery work?"],
            "rubric": "Evaluate deterministic embedded safety understanding.",
        },
    ],
}


INDUSTRY_SCENARIO_INTERVIEW_POOL: dict[str, list[dict[str, Any]]] = {
    "IT Services": [
        {
            "topic": "Legacy Modernization & API Contracts",
            "question": "How do you safely introduce API versioning and automated tests before refactoring a fragile legacy enterprise service?",
            "points": ["Pin existing behavior with integration characterization tests", "Introduce backward-compatible v2 endpoints or strangler proxy", "Roll out gradually with monitoring"],
            "skills": ["Refactoring", "REST Versioning", "Testing"],
            "follow_ups": ["How do you coordinate database schema changes without downtime?"],
            "rubric": "Reward backward compatibility and risk mitigation.",
        },
        {
            "topic": "Client Requirement Ambiguity",
            "question": "If a client gives changing acceptance criteria mid-sprint, how do you protect delivery quality and timeline clarity?",
            "points": ["Document scope impact transparently", "Split must-have release deliverables vs next-iteration backlog", "Confirm written sign-off on edge cases"],
            "skills": ["Agile Delivery", "Communication", "Scoping"],
            "follow_ups": ["How do you push back diplomatically on unrealistic timelines?"],
            "rubric": "Look for structured stakeholder alignment.",
        },
        {
            "topic": "SQL & Data Integrity Troubleshooting",
            "question": "A daily enterprise batch report slowed from 12 seconds to 14 minutes after 6 months of growth. How would you diagnose it?",
            "points": ["Inspect EXPLAIN query plan for full table scans or stale statistics", "Check missing composite indexes or N+1 loops in ORM", "Consider batching, pagination, or pre-aggregated summary tables"],
            "skills": ["SQL Optimization", "Debugging", "DBMS"],
            "follow_ups": ["When can adding an index slow down overall system throughput?"],
            "rubric": "Verify measurement-first query tuning.",
        },
        {
            "topic": "Code Review & Quality Standards",
            "question": "What checklist do you personally run through before opening a pull request in a collaborative team codebase?",
            "points": ["Boundary/null edge cases and error handling", "Naming clarity, small cohesive functions, no secret leaks", "Unit tests + verified local build"],
            "skills": ["Code Quality", "Git Collaboration", "Testing"],
            "follow_ups": ["How do you keep PRs small enough for effective review?"],
            "rubric": "Assess practical team engineering discipline.",
        },
        {
            "topic": "Cloud Deployment Readiness",
            "question": "What operational checks make an application production-ready before first customer traffic hits it?",
            "points": ["Structured health/readiness endpoints", "Timeouts, retries with backoff, centralized logs/metrics", "Environment-driven config with least-privilege credentials"],
            "skills": ["Cloud Operations", "Observability", "Security"],
            "follow_ups": ["How do you verify alerting works before an actual outage?"],
            "rubric": "Look for defensive production habits.",
        },
    ],
    "Product & Technology": [
        {
            "topic": "Scalable Rate Limiting",
            "question": "How would you design a distributed API rate limiter supporting both per-user bursts and global fairness?",
            "points": ["Token bucket or sliding-window counter in Redis via atomic Lua script", "Return 429 with Retry-After header", "Fail-open vs fail-closed decision on Redis outage"],
            "skills": ["Distributed Systems", "Redis", "API Resilience"],
            "follow_ups": ["How do clock skew differences across app servers affect sliding windows?"],
            "rubric": "Assess atomicity and distributed state accuracy.",
        },
        {
            "topic": "Cache Invalidation Strategy",
            "question": "Compare Write-Through, Cache-Aside, and Write-Behind caching, including stale-read failure modes.",
            "points": ["Cache-aside gives flexibility with short TTLs + explicit invalidation", "Single-flight / mutex prevents cache stampede on hot expiration", "Write-behind risks data loss before async flush"],
            "skills": ["Caching", "Consistency", "System Design"],
            "follow_ups": ["How do you protect against cache penetration on non-existent keys?"],
            "rubric": "Check clarity on stampedes, consistency windows, and eviction.",
        },
        {
            "topic": "Concurrency & Deadlock Prevention",
            "question": "How do you prevent race conditions and deadlocks when two services update shared inventory and ledger tables concurrently?",
            "points": ["Consistent lock acquisition ordering", "Optimistic concurrency control with version columns", "Short transactions and retry on serialization conflicts"],
            "skills": ["Concurrency", "Transactions", "Databases"],
            "follow_ups": ["When does optimistic locking outperform pessimistic row locks?"],
            "rubric": "Look for practical concurrency tradeoffs.",
        },
        {
            "topic": "Observability & Incident Triage",
            "question": "At 2 AM latency p99 jumps 5x while CPU stays low. What metrics and traces would you inspect first?",
            "points": ["Downstream DB/RPC wait times via distributed tracing", "Thread/connection pool exhaustion and lock contention", "Recent deploy diffs or noisy-neighbor traffic spikes"],
            "skills": ["Troubleshooting", "Distributed Tracing", "Latency"],
            "follow_ups": ["Why is average latency misleading during partial tail slowdowns?"],
            "rubric": "Test structured triage beyond CPU-only assumptions.",
        },
        {
            "topic": "Data Structure Tradeoffs in Production",
            "question": "Describe a real scenario where switching data structures (e.g., list scan to trie, heap, or bloom filter) dramatically improved throughput.",
            "points": ["Clear constraint identification (read-heavy vs memory-bound)", "Bloom filter or trie complexity explanation", "Benchmarked memory vs speed gain"],
            "skills": ["Algorithms", "Performance", "Memory"],
            "follow_ups": ["What is the false-positive rate tradeoff in a Bloom filter?"],
            "rubric": "Evaluate applied algorithmic intuition.",
        },
    ],
    "Indian Startups & Digital": [
        {
            "topic": "Peak Surge Graceful Degradation",
            "question": "During a sudden 10x evening surge, non-critical personalization slows down checkout. How do you keep core conversion fast?",
            "points": ["Circuit breakers around recommendation calls", "Serve cached fallback popular items quickly", "Bulkhead thread/connection pools isolating checkout path"],
            "skills": ["Resilience", "Bulkheads", "High Scale"],
            "follow_ups": ["How do you test circuit breakers before peak events?"],
            "rubric": "Reward user-first graceful degradation.",
        },
        {
            "topic": "Event-Driven Order State Machine",
            "question": "Mobile network retries deliver webhook events out of order (`Delivered` before `Dispatched`). How should your state machine handle this?",
            "points": ["Explicit directed transition table rejecting invalid backward states", "Sequence/version numbers per order entity", "Buffer or idempotently ignore stale transitions"],
            "skills": ["State Machines", "Kafka / Events", "Idempotency"],
            "follow_ups": ["How do you audit unexpected transition anomalies?"],
            "rubric": "Look for clean deterministic state transitions.",
        },
        {
            "topic": "Machine Coding Extensibility",
            "question": "If asked in machine coding to support a new pricing rule or notification channel without modifying core flow, which patterns apply best?",
            "points": ["Strategy + Factory or Registry pattern", "Interface segregation for evaluators", "Clean unit tests verifying each pluggable rule"],
            "skills": ["Machine Coding", "Design Patterns", "OOP"],
            "follow_ups": ["How do you avoid over-engineering simple requirements?"],
            "rubric": "Check balance between clean extensibility and simplicity.",
        },
        {
            "topic": "Database Sharding & Hot Keys",
            "question": "A celebrity campaign or viral store creates a hot partition key in Redis and SQL. How do you mitigate single-shard overload?",
            "points": ["Local L1 in-process cache with short jittered TTL", "Key salting across multiple read replicas for reads", "Write batching/coalescing where semantics allow"],
            "skills": ["Sharding", "Caching", "Scalability"],
            "follow_ups": ["How do you detect hot keys early?"],
            "rubric": "Evaluate hot-key mitigation precision.",
        },
        {
            "topic": "Pragmatic Product Engineering",
            "question": "How do you decide when a quick pragmatic solution is right for launch vs investing in heavy distributed infrastructure upfront?",
            "points": ["Estimate current vs 12-month traffic growth", "Isolate clean module interfaces so storage/queue can swap later", "Avoid premature optimization on non-bottleneck paths"],
            "skills": ["Product Sense", "Tradeoffs", "Architecture"],
            "follow_ups": ["Give an example of technical debt that was intentionally worth taking briefly."],
            "rubric": "Look for startup-speed engineering judgment.",
        },
    ],
    "Banking & Finance": [
        {
            "topic": "Zero-Drift Financial Calculations",
            "question": "What practices prevent rounding discrepancies across multi-currency ledger entries and reconciliation reports?",
            "points": ["Store amounts as integer minor units or fixed-precision Decimal", "Explicit rounding mode (half-even/banker's rounding)", "Double-entry accounting debits == credits invariant"],
            "skills": ["Ledger Accuracy", "Precision Math", "Accounting Invariants"],
            "follow_ups": ["How do you handle remainder paise/cents when splitting an amount 3 ways?"],
            "rubric": "Assess exact numerical correctness and double-entry checks.",
        },
        {
            "topic": "ACID Isolation & Concurrency",
            "question": "Explain why Read Committed can fail on concurrent account balance withdrawals and how you fix it safely.",
            "points": ["Check-then-act race allows negative balance if both read same balance", "Use `SELECT ... FOR UPDATE`, atomic conditional `UPDATE WHERE balance >= amt`, or Serializable isolation", "Record ledger transaction atomically"],
            "skills": ["Database Isolation", "Concurrency", "Banking Safety"],
            "follow_ups": ["What is the throughput tradeoff of optimistic vs pessimistic locking on hot merchant accounts?"],
            "rubric": "Verify deep SQL transaction safety.",
        },
        {
            "topic": "Security, Audit Trails & Compliance",
            "question": "How do you design immutable audit logs and least-privilege access for sensitive payment and KYC APIs?",
            "points": ["Append-only cryptographic/hash-chained logs with actor, timestamp, correlation ID", "Mask PII/PAN fields in application logs", "RBAC + mTLS between internal services"],
            "skills": ["Security", "Auditability", "PII Protection"],
            "follow_ups": ["How do you investigate suspected anomalous API access without exposing customer secrets?"],
            "rubric": "Check security hygiene and regulatory thinking.",
        },
        {
            "topic": "Fault-Tolerant Message Processing",
            "question": "In high-throughput payment messaging, why isn't 'exactly-once delivery' automatic, and how do you achieve effectively-once processing?",
            "points": ["Networks provide at-least-once delivery under retries", "Pair unique transaction keys + transactional outbox + idempotent consumer tables", "De-duplicate safely before ledger mutation"],
            "skills": ["Distributed Messaging", "Idempotency", "Outbox Pattern"],
            "follow_ups": ["What happens if DB commit succeeds right before Kafka publish crashes?"],
            "rubric": "Look for Outbox + Idempotent consumer mastery.",
        },
        {
            "topic": "Quantitative Risk Reasoning",
            "question": "If you need to track a rolling 99th-percentile latency or VaR threshold over a live stream of prices, what data structures work best?",
            "points": ["Sliding window two-heaps or balanced BST/sketch (t-digest / HDR histogram)", "Evict expired timestamps lazily or via deque", "Bound memory under high ticks/sec"],
            "skills": ["Algorithms", "Streaming", "Quant Systems"],
            "follow_ups": ["Contrast exact dual-heap sliding median memory with bounded histogram error."],
            "rubric": "Test algorithmic rigor under streaming constraints.",
        },
    ],
    "Core Engineering & Industrial": [
        {
            "topic": "Deterministic Real-Time Constraints",
            "question": "Why is dynamic heap allocation (`malloc`/`new`) often restricted in safety-critical embedded or industrial control loops?",
            "points": ["Non-deterministic allocation time and heap fragmentation risk", "Out-of-memory failures unacceptable in braking/flight/grid loops", "Prefer static pools and fixed ring buffers"],
            "skills": ["Embedded C", "Determinism", "Memory Safety"],
            "follow_ups": ["How do you size stack and buffer pools safely ahead of deployment?"],
            "rubric": "Verify safety-critical engineering discipline.",
        },
        {
            "topic": "Sensor Telemetry & Filtering",
            "question": "A noisy temperature or wheel-speed sensor triggers false threshold alerts. How do you stabilize readings without hiding real faults?",
            "points": ["Debouncing / hysteresis bands + moving median/low-pass Kalman filter", "Out-of-range plausible diagnostics (open/short sensor check)", "Time-qualified fault flags"],
            "skills": ["Signal Processing", "Control Logic", "Diagnostics"],
            "follow_ups": ["What happens if an aggressive smoothing filter adds too much phase lag?"],
            "rubric": "Assess control-loop tradeoff awareness.",
        },
        {
            "topic": "Quality, FMEA & Root-Cause Engineering",
            "question": "Walk through how you use 5-Why / Fishbone and FMEA thinking to fix recurring field defects systematically.",
            "points": ["Reproduce under controlled boundary stress", "Trace symptom -> mechanism -> systemic prevention (poka-yoke / automated check)", "Rank fixes by Severity x Occurrence x Detection"],
            "skills": ["FMEA", "Root Cause Analysis", "Quality Systems"],
            "follow_ups": ["Difference between containment action and permanent corrective action?"],
            "rubric": "Look for disciplined manufacturing/engineering rigor.",
        },
        {
            "topic": "Interrupts, Volatile & Concurrency",
            "question": "In C firmware shared between an ISR and main control loop, why is `volatile` necessary yet insufficient for multi-byte synchronization?",
            "points": ["`volatile` stops compiler caching in registers, forcing memory reads/writes", "It does NOT guarantee atomicity for multi-word structs or memory barriers across cores", "Use atomic primitives, critical sections, or lock-free ring buffers"],
            "skills": ["C Internals", "ISR Safety", "Concurrency"],
            "follow_ups": ["How can torn reads corrupt 64-bit timestamps on a 32-bit MCU?"],
            "rubric": "Check precise hardware-compiler boundary understanding.",
        },
        {
            "topic": "Industrial Edge & Digital Twins",
            "question": "When factory/vehicle edge devices lose cloud connectivity intermittently, how should local telemetry buffering behave?",
            "points": ["Circular store-and-forward ring buffer prioritized by critical fault events", "Batch compressed uploads when link restores without starving control CPU", "Timestamp synchronization via monotonic + NTP offsets"],
            "skills": ["Industrial IoT", "Edge Storage", "Resilience"],
            "follow_ups": ["What eviction policy keeps critical diagnostics if offline buffer fills up?"],
            "rubric": "Evaluate pragmatic edge resilience.",
        },
    ],
}


COMPANY_CODING_CHALLENGES: list[dict[str, Any]] = [
    {
        "id": "code-dom-01",
        "industries": ["Product & Technology", "Indian Startups & Digital"],
        "topic": "Subarray Target Count",
        "title": "Exact Workload Window Count",
        "difficulty": "Intermediate",
        "question": "Given integer array `nums` and integer `k`, return total continuous subarrays whose sum equals `k`.",
        "problem_statement": "Count contiguous time windows whose cumulative load equals target `k` using prefix sums.",
        "input_format": "solve(nums: list[int], k: int) -> int",
        "output_format": "Integer count of subarrays",
        "constraints": "1 <= len(nums) <= 2*10^4",
        "sample_inputs": ["nums = [1, 1, 1], k = 2", "nums = [1, 2, 3], k = 3"],
        "sample_outputs": ["2", "2"],
        "test_cases": [
            {"args": [[1, 1, 1], 2], "expected": 2},
            {"args": [[1, 2, 3], 3], "expected": 2},
            {"args": [[1, -1, 0], 0], "expected": 3},
        ],
        "expected_approach": "Prefix sum frequency map accumulating counts of (running_sum - k).",
        "solution_explanation": "Maintain prefix_freq = {0: 1}. Add prefix_freq.get(cur - k, 0) at each element.",
        "time_complexity": "O(n)",
        "space_complexity": "O(n)",
        "starter_code": "def solve(nums, k):\n    freq = {0: 1}\n    cur = ans = 0\n    for x in nums:\n        cur += x\n        ans += freq.get(cur - k, 0)\n        freq[cur] = freq.get(cur, 0) + 1\n    return ans\n",
    },
    {
        "id": "code-dom-02",
        "industries": ["Banking & Finance", "Indian Startups & Digital"],
        "topic": "Peak Single Buy-Sell Profit",
        "title": "Optimal Ledger Trade Window",
        "difficulty": "Beginner",
        "question": "Given daily stock/asset `prices`, return maximum profit from one buy followed later by one sell (0 if none).",
        "problem_statement": "Find max(prices[j] - prices[i]) over all 0 <= i < j < len(prices).",
        "input_format": "solve(prices: list[int]) -> int",
        "output_format": "Maximum integer profit",
        "constraints": "1 <= len(prices) <= 10^5",
        "sample_inputs": ["[7, 1, 5, 3, 6, 4]", "[7, 6, 4, 3, 1]"],
        "sample_outputs": ["5", "0"],
        "test_cases": [
            {"args": [[7, 1, 5, 3, 6, 4]], "expected": 5},
            {"args": [[7, 6, 4, 3, 1]], "expected": 0},
            {"args": [[2, 4, 1]], "expected": 2},
        ],
        "expected_approach": "Track running minimum price seen so far and best delta profit.",
        "solution_explanation": "Single linear scan updating min_price and best = max(best, p - min_price).",
        "time_complexity": "O(n)",
        "space_complexity": "O(1)",
        "starter_code": "def solve(prices):\n    min_p = float('inf')\n    best = 0\n    for p in prices:\n        min_p = min(min_p, p)\n        best = max(best, p - min_p)\n    return best\n",
    },
    {
        "id": "code-dom-03",
        "industries": ["IT Services", "Product & Technology"],
        "topic": "First Non-Repeating Log Char",
        "title": "First Unique Stream Character",
        "difficulty": "Beginner",
        "question": "Given lowercase string `s`, return the 0-based index of the first non-repeating character, or -1.",
        "problem_statement": "Scan an event signature string `s` and find the earliest character appearing exactly once.",
        "input_format": "solve(s: str) -> int",
        "output_format": "0-based integer index or -1",
        "constraints": "1 <= len(s) <= 10^5",
        "sample_inputs": ["'hireready'", "'aabb'"],
        "sample_outputs": ["0", "-1"],
        "test_cases": [
            {"args": ["hireready"], "expected": 0},
            {"args": ["loveleetcode"], "expected": 2},
            {"args": ["aabb"], "expected": -1},
        ],
        "expected_approach": "Two passes: build frequency count, then find first index with count == 1.",
        "solution_explanation": "Counter in O(n) plus second O(n) check guarantees O(1) space over fixed alphabet.",
        "time_complexity": "O(n)",
        "space_complexity": "O(1)",
        "starter_code": "from collections import Counter\n\ndef solve(s):\n    cnt = Counter(s)\n    for i, ch in enumerate(s):\n        if cnt[ch] == 1:\n            return i\n    return -1\n",
    },
    {
        "id": "code-dom-04",
        "industries": ["Core Engineering & Industrial", "Product & Technology"],
        "topic": "Peak Bit Telemetry Monitor",
        "title": "Longest Active Sensor Streak",
        "difficulty": "Beginner",
        "question": "Given an integer array of sensor alerts `bits` (0 or 1), return longest consecutive streak of 1s when flipping at most ONE 0.",
        "problem_statement": "Calculate maximum contiguous active samples allowing a single dropped heartbeat (`0`) tolerance.",
        "input_format": "solve(bits: list[int]) -> int",
        "output_format": "Integer max streak length",
        "constraints": "1 <= len(bits) <= 10^5",
        "sample_inputs": ["[1,0,1,1,0]", "[1,1,1,1]"],
        "sample_outputs": ["4", "4"],
        "test_cases": [
            {"args": [[1, 0, 1, 1, 0]], "expected": 4},
            {"args": [[1, 1, 1, 1]], "expected": 4},
            {"args": [[0, 0, 1]], "expected": 2},
        ],
        "expected_approach": "Sliding window tracking zero_count <= 1.",
        "solution_explanation": "Expand right, shrink left whenever zeros in window exceed 1.",
        "time_complexity": "O(n)",
        "space_complexity": "O(1)",
        "starter_code": "def solve(bits):\n    left = zeros = best = 0\n    for right, b in enumerate(bits):\n        if b == 0:\n            zeros += 1\n        while zeros > 1:\n            if bits[left] == 0:\n                zeros -= 1\n            left += 1\n        best = max(best, right - left + 1)\n    return best\n",
    },
    {
        "id": "code-dom-05",
        "industries": ["IT Services", "Banking & Finance"],
        "topic": "Deduplicate Sorted Records",
        "title": "Merge Two Sorted Account Streams",
        "difficulty": "Beginner",
        "question": "Given two sorted integer lists `a` and `b`, return a single sorted list containing unique elements present in either list.",
        "problem_statement": "Merge sorted ID feeds without duplicates in linear time.",
        "input_format": "solve(a: list[int], b: list[int]) -> list[int]",
        "output_format": "Sorted deduplicated list of integers",
        "constraints": "0 <= len(a), len(b) <= 5*10^4",
        "sample_inputs": ["a=[1,2,2,4], b=[2,3,5]"],
        "sample_outputs": ["[1, 2, 3, 4, 5]"],
        "test_cases": [
            {"args": [[1, 2, 2, 4], [2, 3, 5]], "expected": [1, 2, 3, 4, 5]},
            {"args": [[], [1, 1, 2]], "expected": [1, 2]},
            {"args": [[-2, 0], [-2, 5]], "expected": [-2, 0, 5]},
        ],
        "expected_approach": "Two pointers appending to result only when different from result[-1].",
        "solution_explanation": "Classic merge loop comparing a[i] and b[j] while skipping consecutive duplicates.",
        "time_complexity": "O(len(a) + len(b))",
        "space_complexity": "O(len(a) + len(b))",
        "starter_code": "def solve(a, b):\n    i = j = 0\n    out = []\n    def push(v):\n        if not out or out[-1] != v:\n            out.append(v)\n    while i < len(a) and j < len(b):\n        if a[i] <= b[j]:\n            push(a[i]); i += 1\n        else:\n            push(b[j]); j += 1\n    while i < len(a):\n        push(a[i]); i += 1\n    while j < len(b):\n        push(b[j]); j += 1\n    return out\n",
    },
    {
        "id": "code-dom-06",
        "industries": ["Indian Startups & Digital", "Product & Technology", "Core Engineering & Industrial"],
        "topic": "Capacity Binary Search",
        "title": "Minimum Daily Delivery Capacity",
        "difficulty": "Advanced",
        "question": "Given package weights `weights` in order and `days`, find the minimum ship/fleet capacity needed to deliver all packages within `days`.",
        "problem_statement": "Each day packages are loaded sequentially up to capacity C. Find minimal C so all weights finish in <= days.",
        "input_format": "solve(weights: list[int], days: int) -> int",
        "output_format": "Minimum integer capacity C",
        "constraints": "1 <= days <= len(weights) <= 5*10^4",
        "sample_inputs": ["weights=[1,2,3,4,5,6,7,8,9,10], days=5", "weights=[3,2,2,4,1,4], days=3"],
        "sample_outputs": ["15", "6"],
        "test_cases": [
            {"args": [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5], "expected": 15},
            {"args": [[3, 2, 2, 4, 1, 4], 3], "expected": 6},
            {"args": [[1, 2, 3, 1, 1], 4], "expected": 3},
        ],
        "expected_approach": "Binary search answer range [max(weights), sum(weights)] checking greedy day simulation feasibility.",
        "solution_explanation": "Since feasibility is monotonic with capacity C, binary search finds minimal valid C in O(N log S).",
        "time_complexity": "O(n log(sum(weights)))",
        "space_complexity": "O(1)",
        "starter_code": "def solve(weights, days):\n    lo, hi = max(weights), sum(weights)\n    while lo < hi:\n        mid = (lo + hi) // 2\n        used = 1\n        cur = 0\n        for w in weights:\n            if cur + w > mid:\n                used += 1\n                cur = 0\n            cur += w\n        if used <= days:\n            hi = mid\n        else:\n            lo = mid + 1\n    return lo\n",
    },
]


def build_company_specific_banks(companies: list[dict[str, Any]]) -> dict[str, list[dict[str, Any]]]:
    """
    Build bespoke company-aligned Aptitude, Technical, Coding, HR & Mock Technical Interview
    records for every company across all 86 profiles without duplicate texts.
    """
    question_bank: list[dict[str, Any]] = []
    coding_problems: list[dict[str, Any]] = []
    interview_questions: list[dict[str, Any]] = []

    # 1) Add industry-level non-duplicated coding problems tagged cleanly by company IDs per industry
    comp_ids_by_ind: dict[str, list[str]] = {}
    for comp in companies:
        if comp.get("coding_available"):
            comp_ids_by_ind.setdefault(comp["industry"], []).append(comp["id"])

    for ch in COMPANY_CODING_CHALLENGES:
        mapped_ids: list[str] = []
        for ind in ch["industries"]:
            mapped_ids.extend(comp_ids_by_ind.get(ind, []))
        if not mapped_ids:
            mapped_ids = ["*"]
        coding_problems.append({
            "id": ch["id"],
            "company_id": "shared-industry",
            "applicable_company_ids": mapped_ids,
            "job_role": "Software Development Engineer",
            "recruitment_round": "Coding",
            "category": ch["industries"][0],
            "topic": ch["topic"],
            "title": ch["title"],
            "difficulty": ch["difficulty"],
            "question": ch["question"],
            "question_type": "Coding",
            "problem_statement": ch["problem_statement"],
            "input_format": ch["input_format"],
            "output_format": ch["output_format"],
            "constraints": ch["constraints"],
            "sample_inputs": ch["sample_inputs"],
            "sample_outputs": ch["sample_outputs"],
            "test_cases": ch["test_cases"],
            "expected_approach": ch["expected_approach"],
            "solution_explanation": ch["solution_explanation"],
            "time_complexity": ch["time_complexity"],
            "space_complexity": ch["space_complexity"],
            "starter_code": ch["starter_code"],
            "marks": 35 if ch["difficulty"] != "Beginner" else 20,
            "time_limit_seconds": 1200,
            "skills_tested": [ch["topic"], "Algorithms"],
            "source_label": "Role-Specific Preparation",
        })

    # 2) Add industry-scenario interview questions cleanly mapped per industry
    for ind, prompts in INDUSTRY_SCENARIO_INTERVIEW_POOL.items():
        ind_comp_ids = [c["id"] for c in companies if c["industry"] == ind]
        for p_idx, p in enumerate(prompts):
            interview_questions.append({
                "id": f"iv-ind-{ind.lower().split()[0]}-{p_idx + 1}",
                "company_id": "shared-industry",
                "applicable_company_ids": ind_comp_ids,
                "applicable_industries": [ind],
                "job_role": "Entry-Level Track",
                "recruitment_round": "Company Interview",
                "category": ind,
                "topic": p["topic"],
                "question": p["question"],
                "question_type": "Interview",
                "difficulty": "Hard" if p_idx >= 3 else "Intermediate",
                "expected_answer_points": p["points"],
                "skills_assessed": p["skills"],
                "follow_up_questions": p["follow_ups"],
                "evaluation_rubric": p["rubric"],
                "marks": 15,
                "time_limit_seconds": 240,
                "source_label": "Commonly Reported Interview Topics",
            })

    # 3) Per-company unique Aptitude, Technical, HR & Technical Interview questions across all 86 companies
    for idx, comp in enumerate(companies):
        cid = comp["id"]
        cname = comp["name"]
        industry = comp["industry"]
        primary_role = comp["role"]
        skills = comp.get("required_skills", ["Problem Solving", "SQL"])
        focus = comp.get("focus_domains", ["Core Architecture", "Analytical Thinking"])
        s0 = skills[0]
        s1 = skills[1] if len(skills) > 1 else skills[0]
        f0 = focus[0]
        f1 = focus[1] if len(focus) > 1 else focus[0]

        # Deterministic varied numbers per company index so every company has fresh Aptitude MCQs
        sla_err = 2 + (idx % 4)          # e.g. 2%, 3%, 4%, 5%
        batch_size = 40 + (idx % 6) * 10 # 40, 50, 60, 70, 80, 90
        step_inc = 20 + (idx % 3) * 5    # 20, 25, 30
        base_rev = 100 + (idx % 5) * 20  # 100..180
        growth_pct = 20 if idx % 2 == 0 else 25
        after_growth = base_rev + (base_rev * growth_pct) // 100
        discount_pct = 10 if idx % 2 == 0 else 20
        final_val = (after_growth * (100 - discount_pct)) // 100

        # A. 3 Company-Aligned Aptitude MCQs (verifiable math!)
        apt1_ans = round(100 * (1 - (1 - sla_err / 100) ** 2), 2)
        apt1_opts = [
            f"{apt1_ans}%",
            f"{sla_err * 2}%",
            f"{round(sla_err / 2, 2)}%",
            f"{round((sla_err ** 2) / 10, 2)}%",
        ]
        question_bank.append({
            "id": f"cb-apt-{cid}-1",
            "company_id": cid,
            "applicable_company_ids": [cid],
            "job_role": primary_role,
            "recruitment_round": "Aptitude",
            "category": "Quantitative Aptitude",
            "topic": f"{cname} Reliability Probability",
            "question": f"[{cname} Practice] Two independent {f0} worker nodes each have a {sla_err}% request failure probability. What is the probability that at least one fails on a routed call?",
            "question_type": "MCQ",
            "difficulty": "Medium",
            "options": apt1_opts,
            "correct_index": 0,
            "correct_answer": apt1_opts[0],
            "explanation": f"P(at least one fails) = 1 - (1 - {sla_err}/100)^2 = {apt1_ans}%.",
            "marks": 1,
            "time_limit_seconds": 60,
            "skills_tested": ["Probability", "Reliability Math"],
            "source_label": "Company-Inspired Practice",
        })

        apt2_opts = [
            f"{final_val - step_inc}",
            f"{final_val}",
            f"{after_growth}",
            f"{final_val + 12}",
        ]
        question_bank.append({
            "id": f"cb-apt-{cid}-2",
            "company_id": cid,
            "applicable_company_ids": [cid],
            "job_role": primary_role,
            "recruitment_round": "Aptitude",
            "category": "Data Interpretation",
            "topic": f"{cname} Operational Metrics",
            "question": f"[{cname} Practice] A {industry} unit handles {base_rev} thousand monthly transactions in Q1, increases volume by {growth_pct}% in Q2, and trims redundant retries by {discount_pct}% in Q3. What is the Q3 volume (in thousands)?",
            "question_type": "MCQ",
            "difficulty": "Medium",
            "options": apt2_opts,
            "correct_index": 1,
            "correct_answer": apt2_opts[1],
            "explanation": f"Q2 = {base_rev} * (1 + {growth_pct}/100) = {after_growth}. Q3 = {after_growth} * (1 - {discount_pct}/100) = {final_val}.",
            "marks": 1,
            "time_limit_seconds": 75,
            "skills_tested": ["Data Interpretation", "Successive Percentage"],
            "source_label": "Company-Inspired Practice",
        })

        t_a = batch_size // 10 + 4  # 8..13
        t_b = t_a * 2               # 16..26 => combined rate = 3 / (2*t_a) => time = 2*t_a / 3
        comb_num = 2 * t_a
        apt3_opts = [
            f"{round(comb_num / 3, 2)} hours",
            f"{t_a + 1} hours",
            f"{round((t_a + t_b) / 2, 2)} hours",
            f"{t_a - 2} hours",
        ]
        question_bank.append({
            "id": f"cb-apt-{cid}-3",
            "company_id": cid,
            "applicable_company_ids": [cid],
            "job_role": primary_role,
            "recruitment_round": "Aptitude",
            "category": "Analytical Reasoning",
            "topic": f"{cname} Throughput Rates",
            "question": f"[{cname} Practice] Pipeline Worker X processes {batch_size} test suites in {t_a} hours, while Worker Y takes {t_b} hours for the same batch. Together, how fast do they finish {batch_size} suites?",
            "question_type": "MCQ",
            "difficulty": "Easy",
            "options": apt3_opts,
            "correct_index": 0,
            "correct_answer": apt3_opts[0],
            "explanation": f"Combined rate = 1/{t_a} + 1/{t_b} = 3/{t_b} batch/hour => {round(comb_num / 3, 2)} hours.",
            "marks": 1,
            "time_limit_seconds": 60,
            "skills_tested": ["Time & Work", "Throughput Estimation"],
            "source_label": "Company-Inspired Practice",
        })

        # B. 3 Company-Aligned Technical/Domain MCQs tailored cleanly to company track
        if comp.get("coding_available"):
            tech_specs = [
                (
                    f"cb-tech-{cid}-1", "Data Structures & Algorithms", f0, "Medium",
                    f"[{cname} • {primary_role}] When optimizing {f0} paths around {s0} workloads, which data structure guarantees O(log n) dynamic priority eviction/extraction?",
                    ["Binary Min/Max Heap", "Singly Linked List", "Unindexed Hash Array", "Fixed FIFO Queue"], 0,
                    f"A binary heap supports O(log n) insertion and O(log n) extract-min/max, crucial for prioritized {f0} scheduling.",
                    [s0, "Heaps", f0],
                ),
                (
                    f"cb-tech-{cid}-2", "System Design & Databases", f1, "Medium",
                    f"[{cname} • {primary_role}] For production modules relying on {s1} and {f1}, what minimizes write contention while preserving audit traceability?",
                    [
                        "Using append-only immutable logs / partitioned keys alongside indexed read replicas",
                        "Locking the entire database table on every read request",
                        "Disabling transaction commits completely",
                        "Storing state strictly in browser cookies",
                    ], 0,
                    "Partitioned keys + append-only event logs distribute writes and retain clean auditability.",
                    [s1, f1, "Scalability"],
                ),
                (
                    f"cb-tech-{cid}-3", "Software Engineering", s0, "Hard",
                    f"[{cname} Practice] Before promoting a {primary_role} service release handling {f0}, which safeguard prevents a bad deployment from breaking 100% of users?",
                    [
                        "Staged canary rollout with automated error-budget rollback and idempotent migrations",
                        "Applying irreversible schema drops simultaneously on primary nodes",
                        "Skipping staging integration checks under rush",
                        "Restarting all production pods simultaneously without readiness probes",
                    ], 0,
                    "Canary releases + backward-compatible migrations limit blast radius and permit instant rollback.",
                    ["Release Engineering", "Reliability", s0],
                ),
            ]
        else:
            tech_specs = [
                (
                    f"cb-tech-{cid}-1", "Domain & Business Analytics", f0, "Medium",
                    f"[{cname} • {primary_role}] In a {f0} evaluation, which practice guarantees findings are both mutually exclusive and collectively exhaustive?",
                    [
                        "Structuring hypotheses in a clean MECE issue tree verified by baseline data",
                        "Recommending tools before measuring root cost drivers",
                        "Averaging percentages across unequal sample denominators",
                        "Ignoring negative outlier segments",
                    ], 0,
                    "MECE trees prevent overlapping counts and missed root causes in consulting and core audits.",
                    [s0, f0, "MECE Analysis"],
                ),
                (
                    f"cb-tech-{cid}-2", "Domain & Quantitative Analysis", f1, "Medium",
                    f"[{cname} • {primary_role}] When auditing {f1} metrics using {s0}, what exposes selection bias in summary dashboards?",
                    [
                        "Checking denominator definitions, missing cohorts, and time-window truncation",
                        "Replacing bar charts with 3D pie charts",
                        "Hiding variance percentiles behind a single arithmetic mean",
                        "Removing validation checks on null records",
                    ], 0,
                    "Validating cohort completeness and p50/p95 spread prevents misleading summary bias.",
                    [s1, f1, "Data Quality"],
                ),
                (
                    f"cb-tech-{cid}-3", "Quality & Stakeholder Execution", s1, "Medium",
                    f"[{cname} Practice] While managing cross-functional milestones for {primary_role}, what establishes lasting process quality improvement?",
                    [
                        "Pinpointing root-cause process gaps with measurable control metrics and sign-off gates",
                        "Relying solely on manual memory rather than standardized checklists",
                        "Deferring verification until customer complaints arrive",
                        "Treating symptoms without documenting failure modes",
                    ], 0,
                    "Standardized preventive controls and root-cause tracking drive durable operational excellence.",
                    ["Process Quality", s1, "Root Cause Analysis"],
                ),
            ]

        for t_id, t_cat, t_top, t_diff, t_q, t_opts, t_ci, t_exp, t_sk in tech_specs:
            question_bank.append({
                "id": t_id,
                "company_id": cid,
                "applicable_company_ids": [cid],
                "job_role": primary_role,
                "recruitment_round": "Technical",
                "category": t_cat,
                "topic": t_top,
                "question": t_q,
                "question_type": "MCQ",
                "difficulty": t_diff,
                "options": t_opts,
                "correct_index": t_ci,
                "correct_answer": t_opts[t_ci],
                "explanation": t_exp,
                "marks": 2 if t_diff == "Hard" else 1,
                "time_limit_seconds": 75,
                "skills_tested": t_sk,
                "source_label": "Company-Inspired Practice",
            })

        # C. 2 Company-Specific HR & Behavioral Interview Questions
        interview_questions.append({
            "id": f"iv-hr-{cid}-1",
            "company_id": cid,
            "applicable_company_ids": [cid],
            "job_role": primary_role,
            "recruitment_round": "HR & Behavioral",
            "category": "Company motivation",
            "topic": f"Why {cname} ({primary_role})",
            "question": f"What draws you specifically to {cname}'s work in {f0}, and how does your preparation in {s0} position you for the {primary_role} track?",
            "question_type": "Interview",
            "difficulty": "Medium",
            "expected_answer_points": [
                f"Demonstrates researched understanding of {cname}'s {industry} focus ({f0})",
                f"Connects concrete hands-on projects in {s0}/{s1} directly to {primary_role}",
                "Explains long-term learning alignment without generic flattery",
            ],
            "skills_assessed": ["Company Motivation", "Role Alignment", "Communication"],
            "follow_up_questions": [
                f"Which engineering or business challenge inside {cname} sounds hardest to get right at scale?",
                "How would you ramp up during your first 60 days on the team?",
            ],
            "evaluation_rubric": "Look for authentic technical/domain curiosity connected cleanly to the candidate's actual projects.",
            "marks": 10,
            "time_limit_seconds": 180,
            "source_label": "Company-Inspired Practice",
        })
        interview_questions.append({
            "id": f"iv-hr-{cid}-2",
            "company_id": cid,
            "applicable_company_ids": [cid],
            "job_role": primary_role,
            "recruitment_round": "HR & Behavioral",
            "category": "Problem-solving",
            "topic": f"{cname} Ownership & Pressure Scenario",
            "question": f"Imagine your {primary_role} team at {cname} faces conflicting quality vs deadline feedback right before a key release. How would you navigate it?",
            "question_type": "Interview",
            "difficulty": "Hard",
            "expected_answer_points": [
                "Identifies user/safety impact of cutting quality corners",
                "Proposes minimal verifiable scope vs critical fixes transparently",
                "Communicates clearly with mentors and stakeholders",
            ],
            "skills_assessed": ["Judgment", "Ownership", "Stakeholder Communication"],
            "follow_up_questions": ["Tell me about a college deadline where you actually applied that triage approach."],
            "evaluation_rubric": "Evaluate balanced ownership — never sacrificing core safety/correctness silently.",
            "marks": 10,
            "time_limit_seconds": 180,
            "source_label": "Company-Inspired Practice",
        })

        # D. 5 Company-Specific Technical Interview Questions per company (plus 5 industry scenarios = 10+)
        sig_prompts = SIGNATURE_TECHNICAL_PROMPTS.get(cname, [])
        generated_tech_iv: list[dict[str, Any]] = list(sig_prompts)

        # Fill up to 5 bespoke company prompts tailored to company domain, skills, role
        custom_candidates = [
            {
                "topic": f"{cname} • {f0}",
                "question": (
                    f"[Company-Inspired Practice • {cname}] For a {primary_role} role focusing on {f0}, how would you structure a clean, testable architecture using {s0} and {s1}?"
                    if comp.get("coding_available")
                    else f"[Company-Inspired Practice • {cname}] In a {primary_role} case centered on {f0}, how would you use {s0} and {s1} to diagnose a drop in operational efficiency?"
                ),
                "points": [
                    f"Breaks {f0} into clear inputs, constraints, and bottlenecks",
                    f"Applies {s0} and {s1} cleanly with explicit edge-case handling",
                    "Explains observability/validation metrics post-implementation",
                ],
                "skills": [s0, s1, f0],
                "follow_ups": [f"What bottleneck appears first if {f0} workload grows 10x?"],
                "rubric": f"Verify depth in {f0} and ability to reason through constraints calmly.",
            },
            {
                "topic": f"{cname} • {f1}",
                "question": f"[Commonly Reported Topic • {cname}] Explain one high-impact failure mode in {f1} and how you design guardrails against it.",
                "points": [
                    f"Names realistic failure symptom in {f1}",
                    "Describes concrete prevention (validation, bounds check, retries, fallback)",
                    "Explains how to verify recovery in testing",
                ],
                "skills": [f1, "Reliability", "Troubleshooting"],
                "follow_ups": ["How do you balance defensive checks against latency or complexity overhead?"],
                "rubric": "Check failure-mode intuition and pragmatic engineering judgment.",
            },
            {
                "topic": f"{cname} • {s0} & {s1} Deep Dive",
                "question": f"[Role-Specific Prep • {cname}] Walk through a concrete technical decision in your project involving {s0} or {s1}. What alternative did you reject and why?",
                "points": [
                    "Clear baseline problem statement",
                    "Explicit comparison of >= 2 technical/analytical options",
                    "Quantified impact or lessons learned",
                ],
                "skills": [s0, s1, "Tradeoff Analysis"],
                "follow_ups": ["If requirements doubled next quarter, would your chosen design still hold?"],
                "rubric": "Assess honest engineering tradeoff ownership rather than memorized buzzwords.",
            },
            {
                "topic": f"{cname} • Data & Performance",
                "question": (
                    f"[Mock Recruitment Question • {cname}] How would you profile and remove a slow data bottleneck in a {cname}-scale {industry} workflow built with {s1}?"
                    if comp.get("coding_available")
                    else f"[Mock Recruitment Question • {cname}] How do you validate data cleanliness and quantify risk before presenting recommendations in a {industry} engagement?"
                ),
                "points": [
                    "Measure first (profiler/query plans/baseline numbers) before tuning",
                    "Targeted algorithmic, indexing, or analytical cohort fix",
                    "Before-and-after verification metrics",
                ],
                "skills": ["Performance Tuning", s1, "Measurement"],
                "follow_ups": ["How do you ensure optimizations don't reduce readability or correctness?"],
                "rubric": "Look for evidence-driven measurement before optimization.",
            },
            {
                "topic": f"{cname} • End-to-End Scenario",
                "question": f"[Mock Recruitment Question • {cname}] Suppose you join as {primary_role} next Monday and inherit an undocumented critical module in {focus[-1]}. What is your Week-1 plan to understand and safely improve it?",
                "points": [
                    "Reads entry points, tests, metrics, and production logs systematically",
                    "Writes safety/regression checks before changing behavior",
                    "Documents flow clearly for teammates and asks focused clarifying questions",
                ],
                "skills": ["Onboarding Autonomy", "Testing", "Documentation"],
                "follow_ups": ["How do you distinguish intentional business rules from legacy bugs?"],
                "rubric": "Evaluate methodical codebase onboarding and safe engineering habits.",
            },
        ]

        for cand in custom_candidates:
            if len(generated_tech_iv) >= 5:
                break
            generated_tech_iv.append(cand)

        for t_idx, item in enumerate(generated_tech_iv[:5]):
            interview_questions.append({
                "id": f"iv-tech-{cid}-{t_idx + 1}",
                "company_id": cid,
                "applicable_company_ids": [cid],
                "job_role": primary_role,
                "recruitment_round": "Company Interview",
                "category": "Technical Interview",
                "topic": item["topic"],
                "question": item["question"],
                "question_type": "Interview",
                "difficulty": "Hard" if t_idx in (0, 3) else "Intermediate",
                "expected_answer_points": item["points"],
                "skills_assessed": item["skills"],
                "follow_up_questions": item["follow_ups"],
                "evaluation_rubric": item["rubric"],
                "marks": 15,
                "time_limit_seconds": 240,
                "source_label": "Company-Inspired Practice",
            })

    return {
        "company_question_bank": question_bank,
        "company_coding_problems": coding_problems,
        "company_interview_questions": interview_questions,
    }
