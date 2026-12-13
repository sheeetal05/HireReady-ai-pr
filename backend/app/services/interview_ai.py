import re
from typing import Any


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


def build_interview_questions(company_name: str, job_role: str, difficulty: str) -> list[dict[str, Any]]:
    diff_bank = INTERVIEW_QUESTION_BANK.get(difficulty, INTERVIEW_QUESTION_BANK["Intermediate"])
    # Map any role to closest matching role template, keeping company/role flavor in prompt
    role_key = job_role if job_role in diff_bank else (
        "Full Stack Engineer" if "Full Stack" in job_role and "Full Stack Engineer" in diff_bank else DEFAULT_ROLE_FALLBACK
    )
    base_questions = diff_bank.get(role_key, INTERVIEW_QUESTION_BANK["Intermediate"][DEFAULT_ROLE_FALLBACK])

    tailored = []
    for idx, q in enumerate(base_questions):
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
        "matched_keywords": matched_keywords,
        "missing_keywords": missing_keywords,
        "summary": f"{tone} {tip}",
        "interviewer_reply": (
            f"Thank you for walking through that. {tone} "
            + (f"As a quick follow-up mental note: {tip}" if missing_keywords else "Let's move to the next question.")
        ),
    }


def summarize_interview_session(turns: list[dict[str, Any]], company_name: str, difficulty: str) -> dict[str, Any]:
    if not turns:
        return {
            "overall_score": 0,
            "scores": {"communication": 0, "confidence": 0, "technical_accuracy": 0, "answer_quality": 0},
            "recommendations": ["Complete at least one interview question to generate tailored feedback."],
        }

    avg_comm = round(sum(t["feedback"]["communication"] for t in turns) / len(turns))
    avg_conf = round(sum(t["feedback"]["confidence"] for t in turns) / len(turns))
    avg_tech = round(sum(t["feedback"]["technical_accuracy"] for t in turns) / len(turns))
    avg_qual = round(sum(t["feedback"]["answer_quality"] for t in turns) / len(turns))
    overall = round(0.25 * avg_comm + 0.20 * avg_conf + 0.35 * avg_tech + 0.20 * avg_qual)

    recs = []
    if avg_tech < 75:
        recs.append(f"Deepen {company_name}-aligned technical terminology, time/space complexity, and edge cases for {difficulty} rounds.")
    if avg_comm < 75:
        recs.append("Structure answers into crisp 3-part explanations: direct answer, core mechanism, and practical example.")
    if avg_conf < 75:
        recs.append("Practice speaking answers aloud using microphone mode without hedging words to project stronger ownership.")
    if avg_qual >= 80:
        recs.append("Excellent consistency! Challenge yourself with the next difficulty tier or system design follow-ups.")
    if not recs:
        recs.append("Review missed keywords from each turn and quantify project impact with numbers.")

    return {
        "overall_score": overall,
        "scores": {
            "communication": avg_comm,
            "confidence": avg_conf,
            "technical_accuracy": avg_tech,
            "answer_quality": avg_qual,
        },
        "recommendations": recs,
    }
