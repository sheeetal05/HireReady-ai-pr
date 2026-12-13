from datetime import datetime, timedelta, timezone
import uuid
from typing import Any

from app.datasets import (
    build_company_dataset,
    build_company_specific_banks,
    build_shared_aptitude_questions,
    build_shared_coding_problems,
    build_shared_hr_behavioral_questions,
    build_shared_technical_questions,
)
from app.db import get_database
from app.security import hash_password


def default_journey_stages() -> list[dict[str, Any]]:
    return [
        {
            "id": "aptitude",
            "title": "Aptitude Preparation",
            "description": "Master quantitative, logical reasoning, verbal, and data interpretation speed.",
            "order": 1,
            "tasks": [
                {"id": "apt-1", "title": "Complete Quantitative Shortcuts & Formulas", "completed": False, "due_label": "Day 2"},
                {"id": "apt-2", "title": "Score 70%+ in a 40-Question Timed Aptitude Test", "completed": False, "due_label": "This Week"},
                {"id": "apt-3", "title": "Review Logical Reasoning & Puzzles Set", "completed": False, "due_label": "This Week"},
            ],
        },
        {
            "id": "technical",
            "title": "Technical Skills",
            "description": "Strengthen DSA, DBMS, OS, CN, and core language fundamentals.",
            "order": 2,
            "tasks": [
                {"id": "tech-1", "title": "Revise Arrays, Trees, Graphs & Dynamic Programming", "completed": False, "due_label": "Week 1"},
                {"id": "tech-2", "title": "Practice SQL Joins, Indexing & Normalization", "completed": False, "due_label": "Week 2"},
                {"id": "tech-3", "title": "Complete OS & Computer Networks Core Notes", "completed": False, "due_label": "Week 2"},
            ],
        },
        {
            "id": "communication",
            "title": "Communication Skills",
            "description": "Structure clear, confident STAR responses and articulate trade-offs.",
            "order": 3,
            "tasks": [
                {"id": "comm-1", "title": "Prepare 60-second Elevator Pitch & Project Walkthrough", "completed": False, "due_label": "Day 3"},
                {"id": "comm-2", "title": "Practice 3 STAR Behavioral Stories (Conflict, Ownership, Failure)", "completed": False, "due_label": "This Week"},
                {"id": "comm-3", "title": "Achieve 75%+ Communication Score in AI Mock Interview", "completed": False, "due_label": "Next Week"},
            ],
        },
        {
            "id": "resume",
            "title": "Resume Preparation",
            "description": "Craft an ATS-friendly single-page resume with measurable impact.",
            "order": 4,
            "tasks": [
                {"id": "res-1", "title": "Add Quantified Impact Metrics to 2 Core Projects", "completed": False, "due_label": "Day 4"},
                {"id": "res-2", "title": "Upload Latest Resume PDF to HireReady Profile", "completed": False, "due_label": "This Week"},
                {"id": "res-3", "title": "Align Skills & Keywords with Target Companies", "completed": False, "due_label": "This Week"},
            ],
        },
        {
            "id": "mock_interviews",
            "title": "Mock Interviews",
            "description": "Simulate company-specific technical and HR interview rounds.",
            "order": 5,
            "tasks": [
                {"id": "mock-1", "title": "Complete 1 Intermediate AI Mock Interview", "completed": False, "due_label": "This Week"},
                {"id": "mock-2", "title": "Complete 1 Hard Company-Specific AI Interview", "completed": False, "due_label": "Next Week"},
                {"id": "mock-3", "title": "Review AI Feedback & Re-practice Weak Areas", "completed": False, "due_label": "Next Week"},
            ],
        },
        {
            "id": "placement_ready",
            "title": "Placement Ready",
            "description": "Final readiness check across target companies, tests, and interviews.",
            "order": 6,
            "tasks": [
                {"id": "ready-1", "title": "Mark At Least 2 Target Companies as Ready", "completed": False, "due_label": "Final Sprint"},
                {"id": "ready-2", "title": "Maintain 75%+ Overall Readiness Score", "completed": False, "due_label": "Final Sprint"},
                {"id": "ready-3", "title": "Complete Final Full-Length Placement Simulation", "completed": False, "due_label": "Final Sprint"},
            ],
        },
    ]


COMPANIES_SEED = [
    {
        "id": "comp-google",
        "name": "Google",
        "short_code": "G",
        "brand_color": "#4285F4",
        "role": "Software Engineer (University Grad)",
        "package_ctc": "28 - 42 LPA",
        "location": "Bengaluru / Hyderabad",
        "eligibility_criteria": "CGPA >= 7.5, B.E./B.Tech (CSE/IT/ECE), 0 active backlogs",
        "min_cgpa": 7.5,
        "required_skills": ["Data Structures", "Algorithms", "System Design", "Python", "C++", "Problem Solving"],
        "difficulty": "Hard",
        "interview_rounds": ["Online Coding & Aptitude", "2x DSA Technical Rounds", "Googleyness & Leadership"],
        "description": "Focuses heavily on optimal algorithmic complexity, clean code structure, edge-case handling, and collaborative problem solving.",
    },
    {
        "id": "comp-microsoft",
        "name": "Microsoft",
        "short_code": "MS",
        "brand_color": "#00A4EF",
        "role": "Software Development Engineer",
        "package_ctc": "24 - 38 LPA",
        "location": "Hyderabad / Bengaluru / Noida",
        "eligibility_criteria": "CGPA >= 7.0, B.Tech/M.Tech (CS/IT/Circuit), No pending backlogs",
        "min_cgpa": 7.0,
        "required_skills": ["DSA", "OOP", "System Design", "C#", "Java", "Cloud Fundamentals"],
        "difficulty": "Hard",
        "interview_rounds": ["Codility Assessment", "Technical Round 1 & 2", "AA (As Appropriate) Round"],
        "description": "Tests clean object-oriented architecture, tree/graph algorithms, debugging fluency, and customer-centric engineering.",
    },
    {
        "id": "comp-amazon",
        "name": "Amazon",
        "short_code": "AZ",
        "brand_color": "#FF9900",
        "role": "SDE-1",
        "package_ctc": "22 - 34 LPA",
        "location": "Bengaluru / Chennai / Hyderabad",
        "eligibility_criteria": "CGPA >= 6.5, Any Engineering Branch with strong CS fundamentals, 0 backlogs",
        "min_cgpa": 6.5,
        "required_skills": ["DSA", "Distributed Systems", "Java", "Python", "Leadership Principles", "SQL"],
        "difficulty": "Hard",
        "interview_rounds": ["Online Assessment + Workstyle", "2x Coding Rounds", "Bar Raiser & LP Round"],
        "description": "Balances strong coding efficiency with Amazon Leadership Principles evaluated via structured STAR behavioral questions.",
    },
    {
        "id": "comp-atlassian",
        "name": "Atlassian",
        "short_code": "AT",
        "brand_color": "#0052CC",
        "role": "Graduate Software Engineer",
        "package_ctc": "26 - 40 LPA",
        "location": "Bengaluru / Remote",
        "eligibility_criteria": "CGPA >= 7.0, B.E./B.Tech CSE/ISE/ECE, No active backlogs",
        "min_cgpa": 7.0,
        "required_skills": ["Code Design", "Data Structures", "REST APIs", "React", "Testing", "Collaboration"],
        "difficulty": "Hard",
        "interview_rounds": ["HackerRank Coding", "Code Design & Refactoring", "Values & Management Round"],
        "description": "Emphasizes practical modular code design, unit testability, rate-limiting/data-modeling problems, and team values.",
    },
    {
        "id": "comp-goldman",
        "name": "Goldman Sachs",
        "short_code": "GS",
        "brand_color": "#6495ED",
        "role": "Engineering Analyst",
        "package_ctc": "18 - 26 LPA",
        "location": "Bengaluru / Hyderabad",
        "eligibility_criteria": "CGPA >= 7.0, B.E./B.Tech All Circuit Branches, Strong Quant & CS",
        "min_cgpa": 7.0,
        "required_skills": ["Quantitative Aptitude", "Java", "SQL", "Probability", "DSA", "OS"],
        "difficulty": "Medium",
        "interview_rounds": ["Aptitude + Coding Test", "Technical Deep-Dive", "Hiring Manager Round"],
        "description": "Combines high-speed quantitative aptitude, probability puzzles, core Java/DBMS, and financial-grade software reliability.",
    },
    {
        "id": "comp-flipkart",
        "name": "Flipkart",
        "short_code": "FK",
        "brand_color": "#2874F0",
        "role": "SDE-1 (Backend & Platform)",
        "package_ctc": "18 - 28 LPA",
        "location": "Bengaluru",
        "eligibility_criteria": "CGPA >= 7.0, B.Tech CSE/IT/ECE, 0 active backlogs",
        "min_cgpa": 7.0,
        "required_skills": ["Machine Coding", "DSA", "Java", "Spring Boot", "Microservices", "Redis"],
        "difficulty": "Medium",
        "interview_rounds": ["Online Coding", "Machine Coding Round", "Problem Solving & Hiring Manager"],
        "description": "Famous for its live 90-minute machine coding round requiring clean, extensible in-memory applications.",
    },
    {
        "id": "comp-razorpay",
        "name": "Razorpay",
        "short_code": "RP",
        "brand_color": "#3395FF",
        "role": "Full Stack Engineer",
        "package_ctc": "16 - 24 LPA",
        "location": "Bengaluru",
        "eligibility_criteria": "CGPA >= 6.5, Strong Web & API Portfolio, All Branches Eligible",
        "min_cgpa": 6.5,
        "required_skills": ["React", "TypeScript", "FastAPI", "Node.js", "PostgreSQL", "API Security"],
        "difficulty": "Medium",
        "interview_rounds": ["Frontend/Backend Take-Home or Live Pair", "Architecture Round", "Culture Fit"],
        "description": "Evaluates practical full-stack craftsmanship, idempotent payment API design, state management, and web performance.",
    },
    {
        "id": "comp-adobe",
        "name": "Adobe",
        "short_code": "AD",
        "brand_color": "#FF2B2B",
        "role": "Member of Technical Staff",
        "package_ctc": "20 - 30 LPA",
        "location": "Noida / Bengaluru",
        "eligibility_criteria": "CGPA >= 7.5, B.Tech CSE/IT/ECE, No backlogs",
        "min_cgpa": 7.5,
        "required_skills": ["C++", "JavaScript", "Operating Systems", "DSA", "OOP", "Computer Networks"],
        "difficulty": "Medium",
        "interview_rounds": ["Cognitive + Coding Test", "2x Technical Interviews", "Director / HR Round"],
        "description": "Assesses strong CS fundamentals (OS, memory management, bit manipulation) alongside clean UI or systems engineering.",
    },
    {
        "id": "comp-infosys",
        "name": "Infosys SP",
        "short_code": "IN",
        "brand_color": "#007CC3",
        "role": "Specialist Programmer",
        "package_ctc": "9.5 - 11 LPA",
        "location": "Pan India",
        "eligibility_criteria": "CGPA >= 6.5, 60% in 10th & 12th, All Engineering Branches",
        "min_cgpa": 6.5,
        "required_skills": ["Python", "Java", "Greedy & DP", "SQL", "Aptitude", "Communication"],
        "difficulty": "Easy",
        "interview_rounds": ["HackWithInfy Coding", "Technical + HR Interview"],
        "description": "Accessible gateway to product-style engineering teams through competitive programming and foundational CS skills.",
    },
    {
        "id": "comp-tcs",
        "name": "TCS Digital",
        "short_code": "TC",
        "brand_color": "#38BDF8",
        "role": "Digital Cadre Engineer",
        "package_ctc": "7 - 9 LPA",
        "location": "Pan India",
        "eligibility_criteria": "CGPA >= 6.0, 60%+ in 10th/12th/UG, Max 1 pending backlog",
        "min_cgpa": 6.0,
        "required_skills": ["Quantitative Aptitude", "Verbal Ability", "Python", "DBMS", "Web Basics", "SDLC"],
        "difficulty": "Easy",
        "interview_rounds": ["TCS NQT Integrated Test", "Technical + Managerial + HR Interview"],
        "description": "Prioritizes speed and accuracy in quantitative/logical aptitude along with solid project explanations.",
    },
    {
        "id": "comp-nvidia",
        "name": "NVIDIA",
        "short_code": "NV",
        "brand_color": "#76B900",
        "role": "Systems & AI Software Engineer",
        "package_ctc": "30 - 45 LPA",
        "location": "Bengaluru / Pune / Hyderabad",
        "eligibility_criteria": "CGPA >= 7.5, B.E./B.Tech CSE/ECE/EE, 0 active backlogs",
        "min_cgpa": 7.5,
        "required_skills": ["C++", "Operating Systems", "Computer Architecture", "Python", "Algorithms", "Concurrency"],
        "difficulty": "Hard",
        "interview_rounds": ["Online Systems & Coding Test", "2x C++/OS & Architecture Rounds", "Hiring Manager Round"],
        "description": "Deeply evaluates memory management, pointers, multithreading, GPU/parallel computing basics, and algorithmic efficiency.",
    },
    {
        "id": "comp-uber",
        "name": "Uber",
        "short_code": "UB",
        "brand_color": "#276EF1",
        "role": "Software Engineer I",
        "package_ctc": "26 - 38 LPA",
        "location": "Bengaluru / Hyderabad",
        "eligibility_criteria": "CGPA >= 7.0, B.Tech/M.Tech CSE/IT/ECE, 0 backlogs",
        "min_cgpa": 7.0,
        "required_skills": ["DSA", "Graphs", "Distributed Systems", "Concurrency", "System Design", "Python"],
        "difficulty": "Hard",
        "interview_rounds": ["CodeSignal Assessment", "Algorithms & Concurrency Round", "Architecture & Bar Raiser"],
        "description": "Focuses on graph/shortest-path algorithms, real-time geospatial scaling, rate limiting, and clean production coding.",
    },
    {
        "id": "comp-zomato",
        "name": "Zomato",
        "short_code": "ZM",
        "brand_color": "#E23744",
        "role": "SDE-1 (Backend & Platform)",
        "package_ctc": "18 - 26 LPA",
        "location": "Gurugram / Bengaluru",
        "eligibility_criteria": "CGPA >= 6.5, Any Engineering Branch with strong Web/Backend projects",
        "min_cgpa": 6.5,
        "required_skills": ["DSA", "SQL", "Redis", "REST APIs", "System Design", "Node.js"],
        "difficulty": "Medium",
        "interview_rounds": ["Online Coding", "Problem Solving & DB Design", "Engineering Manager Round"],
        "description": "Tests high-throughput order tracking schemas, caching strategies, practical SQL optimization, and product ownership.",
    },
    {
        "id": "comp-phonepe",
        "name": "PhonePe",
        "short_code": "PP",
        "brand_color": "#5F259F",
        "role": "Software Engineer",
        "package_ctc": "20 - 30 LPA",
        "location": "Bengaluru / Pune",
        "eligibility_criteria": "CGPA >= 7.0, B.E./B.Tech CSE/IT/Circuit, 0 active backlogs",
        "min_cgpa": 7.0,
        "required_skills": ["Java", "DSA", "Concurrency", "Distributed Systems", "SQL", "API Security"],
        "difficulty": "Medium",
        "interview_rounds": ["Coding Assessment", "Machine Coding / LLD", "PS/DS & Architecture Round"],
        "description": "Evaluates fault-tolerant fintech APIs, low-level OOP design, transaction isolation, and clean concurrency control.",
    },
    {
        "id": "comp-swiggy",
        "name": "Swiggy",
        "short_code": "SW",
        "brand_color": "#FC8019",
        "role": "Associate SDE",
        "package_ctc": "18 - 26 LPA",
        "location": "Bengaluru",
        "eligibility_criteria": "CGPA >= 6.5, B.Tech CSE/IT/ECE, Strong LLD & DSA skills",
        "min_cgpa": 6.5,
        "required_skills": ["Machine Coding", "OOP", "DSA", "React", "Microservices", "SQL"],
        "difficulty": "Medium",
        "interview_rounds": ["Online Coding", "Low-Level Machine Coding", "Technical + Hiring Manager"],
        "description": "Prioritizes clean SOLID design patterns, modular machine coding, and real-time dispatch/cart state modeling.",
    },
    {
        "id": "comp-cisco",
        "name": "Cisco",
        "short_code": "CS",
        "brand_color": "#049FD9",
        "role": "Software Engineer (Networking & Cloud)",
        "package_ctc": "15 - 22 LPA",
        "location": "Bengaluru / Chennai",
        "eligibility_criteria": "CGPA >= 7.0, B.E./B.Tech CSE/ECE/EEE/ISE, No active backlogs",
        "min_cgpa": 7.0,
        "required_skills": ["Computer Networks", "Operating Systems", "C++", "Python", "TCP/IP", "Linux"],
        "difficulty": "Medium",
        "interview_rounds": ["Online Networking + Coding Test", "2x Technical CS/Networking Rounds", "Managerial + HR"],
        "description": "Combines TCP/IP, routing, subnetting, OS synchronization, and Python/C++ automation fundamentals.",
    },
    {
        "id": "comp-oracle",
        "name": "Oracle",
        "short_code": "OR",
        "brand_color": "#F80000",
        "role": "Member of Technical Staff",
        "package_ctc": "16 - 24 LPA",
        "location": "Bengaluru / Hyderabad / Noida",
        "eligibility_criteria": "CGPA >= 7.0, B.Tech/M.Tech CS/IT/ECE, 0 backlogs",
        "min_cgpa": 7.0,
        "required_skills": ["SQL", "DBMS", "Java", "Data Structures", "OOP", "Operating Systems"],
        "difficulty": "Medium",
        "interview_rounds": ["Oracle Online Assessment", "2x Technical (DSA + DBMS/Java)", "Director Round"],
        "description": "Places heavy emphasis on relational database internals, indexing, query optimization, OOP, and core Java.",
    },
    {
        "id": "comp-qualcomm",
        "name": "Qualcomm",
        "short_code": "QC",
        "brand_color": "#3253DC",
        "role": "Embedded & Systems Engineer",
        "package_ctc": "18 - 26 LPA",
        "location": "Hyderabad / Bengaluru / Chennai",
        "eligibility_criteria": "CGPA >= 7.0, B.E./B.Tech ECE/CSE/EEE, Strong C & OS background",
        "min_cgpa": 7.0,
        "required_skills": ["C", "C++", "Operating Systems", "Bit Manipulation", "RTOS", "Computer Architecture"],
        "difficulty": "Medium",
        "interview_rounds": ["Aptitude + C/OS Written Test", "2x Core Systems Interviews", "HR Discussion"],
        "description": "Tests pointer arithmetic, bit manipulation, interrupt handling, mutexes/semaphores, and memory layout.",
    },
    {
        "id": "comp-accenture",
        "name": "Accenture",
        "short_code": "AC",
        "brand_color": "#A100FF",
        "role": "Advanced Associate Software Engineer",
        "package_ctc": "6.5 - 8 LPA",
        "location": "Pan India",
        "eligibility_criteria": "CGPA >= 6.0, All Engineering & MCA Branches, No active backlogs",
        "min_cgpa": 6.0,
        "required_skills": ["Cognitive Aptitude", "Pseudocode", "Python", "Cloud Basics", "SQL", "Communication"],
        "difficulty": "Easy",
        "interview_rounds": ["Cognitive & Technical Assessment", "Coding Round", "Communication + HR Interview"],
        "description": "Tests analytical reasoning, pseudocode tracing, cloud/networking awareness, and structured communication.",
    },
    {
        "id": "comp-wipro",
        "name": "Wipro Turbo",
        "short_code": "WP",
        "brand_color": "#0EA5E9",
        "role": "Project Engineer (Turbo)",
        "package_ctc": "6.5 - 7.5 LPA",
        "location": "Pan India",
        "eligibility_criteria": "60%+ in 10th, 12th & Graduation, All Circuit/CS Branches, Max 1 backlog",
        "min_cgpa": 6.0,
        "required_skills": ["Quantitative Aptitude", "Verbal Ability", "Java", "Python", "SQL", "OOP"],
        "difficulty": "Easy",
        "interview_rounds": ["NLTH Aptitude + Coding", "Technical + HR Interview"],
        "description": "Focuses on quantitative & verbal fluency, basic algorithmic coding, and clear academic project articulation.",
    },
]


APTITUDE_QUESTIONS_SEED = [
    # Quantitative Aptitude (12)
    {
        "id": "q-quant-1",
        "category": "Quantitative Aptitude",
        "difficulty": "Medium",
        "question": "A train 180 meters long crosses a platform 220 meters long in 20 seconds. What is the speed of the train in km/h?",
        "options": ["64 km/h", "72 km/h", "78 km/h", "80 km/h"],
        "correct_index": 1,
        "explanation": "Total distance = 180 + 220 = 400 m. Speed = 400 / 20 = 20 m/s = 20 * 18/5 = 72 km/h.",
    },
    {
        "id": "q-quant-2",
        "category": "Quantitative Aptitude",
        "difficulty": "Easy",
        "question": "If the cost price of 15 articles is equal to the selling price of 12 articles, what is the profit percentage?",
        "options": ["20%", "25%", "30%", "15%"],
        "correct_index": 1,
        "explanation": "Profit = (15 - 12) / 12 * 100 = 3/12 * 100 = 25%.",
    },
    {
        "id": "q-quant-3",
        "category": "Quantitative Aptitude",
        "difficulty": "Medium",
        "question": "A and B together can complete a task in 12 days, while A alone can complete it in 20 days. In how many days can B alone finish the task?",
        "options": ["25 days", "28 days", "30 days", "32 days"],
        "correct_index": 2,
        "explanation": "1/B = 1/12 - 1/20 = (5 - 3)/60 = 2/60 = 1/30, so B takes 30 days.",
    },
    {
        "id": "q-quant-4",
        "category": "Quantitative Aptitude",
        "difficulty": "Medium",
        "question": "The compound interest on Rs. 10,000 at 10% per annum for 2 years compounded annually is:",
        "options": ["Rs. 2,000", "Rs. 2,100", "Rs. 2,200", "Rs. 1,950"],
        "correct_index": 1,
        "explanation": "Amount = 10000 * (1.1)^2 = 12100. CI = 12100 - 10000 = Rs. 2,100.",
    },
    {
        "id": "q-quant-5",
        "category": "Quantitative Aptitude",
        "difficulty": "Easy",
        "question": "The average of five consecutive odd numbers is 27. What is the largest of these numbers?",
        "options": ["29", "31", "33", "35"],
        "correct_index": 1,
        "explanation": "For consecutive odd numbers, the middle (3rd) number equals the average 27. The numbers are 23, 25, 27, 29, 31.",
    },
    {
        "id": "q-quant-6",
        "category": "Quantitative Aptitude",
        "difficulty": "Hard",
        "question": "Two dice are thrown simultaneously. What is the probability of getting a sum greater than 9?",
        "options": ["1/6", "1/9", "5/36", "7/36"],
        "correct_index": 0,
        "explanation": "Favorable outcomes: (4,6),(5,5),(6,4),(5,6),(6,5),(6,6) = 6 out of 36 = 1/6.",
    },
    {
        "id": "q-quant-7",
        "category": "Quantitative Aptitude",
        "difficulty": "Medium",
        "question": "A mixture of 40 liters contains milk and water in the ratio 3:1. How much water must be added to make the ratio 2:1?",
        "options": ["4 liters", "5 liters", "6 liters", "8 liters"],
        "correct_index": 1,
        "explanation": "Milk = 30 L, Water = 10 L. For 2:1 ratio with 30 L milk, water must be 15 L, so add 5 liters.",
    },
    {
        "id": "q-quant-8",
        "category": "Quantitative Aptitude",
        "difficulty": "Easy",
        "question": "If 30% of a number is 126, what is 50% of that number?",
        "options": ["180", "200", "210", "240"],
        "correct_index": 2,
        "explanation": "Number = 126 / 0.30 = 420. 50% of 420 = 210.",
    },
    {
        "id": "q-quant-9",
        "category": "Quantitative Aptitude",
        "difficulty": "Medium",
        "question": "In how many distinct ways can the letters of the word 'LEADER' be arranged?",
        "options": ["720", "360", "180", "120"],
        "correct_index": 1,
        "explanation": "6 letters with 'E' repeated twice: 6! / 2! = 720 / 2 = 360.",
    },
    {
        "id": "q-quant-10",
        "category": "Quantitative Aptitude",
        "difficulty": "Hard",
        "question": "A boat goes 24 km upstream in 4 hours and returns the same distance downstream in 3 hours. What is the speed of the stream?",
        "options": ["1 km/h", "1.5 km/h", "2 km/h", "0.5 km/h"],
        "correct_index": 0,
        "explanation": "Upstream = 24/4 = 6 km/h; Downstream = 24/3 = 8 km/h. Stream speed = (8 - 6)/2 = 1 km/h.",
    },
    {
        "id": "q-quant-11",
        "category": "Quantitative Aptitude",
        "difficulty": "Medium",
        "question": "What is the remainder when 2^10 is divided by 7?",
        "options": ["1", "2", "4", "6"],
        "correct_index": 1,
        "explanation": "2^3 = 8 ≡ 1 (mod 7). 2^10 = (2^3)^3 * 2 ≡ 1 * 2 = 2 (mod 7).",
    },
    {
        "id": "q-quant-12",
        "category": "Quantitative Aptitude",
        "difficulty": "Easy",
        "question": "The ratio of present ages of Priya and Rohan is 4:5. After 6 years, the ratio becomes 5:6. What is Priya's present age?",
        "options": ["18 years", "20 years", "24 years", "30 years"],
        "correct_index": 2,
        "explanation": "(4x + 6)/(5x + 6) = 5/6 => 24x + 36 = 25x + 30 => x = 6. Priya's age = 4*6 = 24 years.",
    },
    # Logical Reasoning (12)
    {
        "id": "q-logic-1",
        "category": "Logical Reasoning",
        "difficulty": "Easy",
        "question": "Find the next number in the series: 3, 7, 15, 31, 63, ?",
        "options": ["95", "115", "127", "131"],
        "correct_index": 2,
        "explanation": "Pattern is (prev * 2) + 1: 63 * 2 + 1 = 127.",
    },
    {
        "id": "q-logic-2",
        "category": "Logical Reasoning",
        "difficulty": "Medium",
        "question": "In a certain code, 'CLOUD' is written as 'DMPVE'. How is 'SMART' written in that code?",
        "options": ["TNBSU", "TNBRU", "TMBTU", "UNBSU"],
        "correct_index": 0,
        "explanation": "Each letter shifts forward by +1: S->T, M->N, A->B, R->S, T->U => TNBSU.",
    },
    {
        "id": "q-logic-3",
        "category": "Logical Reasoning",
        "difficulty": "Medium",
        "question": "Pointing to a photograph, Ananya says, 'He is the only son of the father of my brother.' How is the person in the photo related to Ananya?",
        "options": ["Father", "Cousin", "Brother", "Uncle"],
        "correct_index": 2,
        "explanation": "Father of Ananya's brother is Ananya's father. The only son of Ananya's father is Ananya's brother.",
    },
    {
        "id": "q-logic-4",
        "category": "Logical Reasoning",
        "difficulty": "Easy",
        "question": "Rahul walks 10 meters North, turns right and walks 6 meters, then turns right and walks 10 meters. How far is he from the starting point?",
        "options": ["4 meters", "6 meters", "10 meters", "16 meters"],
        "correct_index": 1,
        "explanation": "Walking 10m North, 6m East, and 10m South leaves him 6 meters East of the starting point.",
    },
    {
        "id": "q-logic-5",
        "category": "Logical Reasoning",
        "difficulty": "Medium",
        "question": "Statements: All servers are machines. Some machines are fast. Conclusions: I. Some servers are fast. II. All fast things are machines.",
        "options": ["Only I follows", "Only II follows", "Both I and II follow", "Neither I nor II follows"],
        "correct_index": 3,
        "explanation": "Neither conclusion necessarily follows from 'All S are M' and 'Some M are F'.",
    },
    {
        "id": "q-logic-6",
        "category": "Logical Reasoning",
        "difficulty": "Hard",
        "question": "Five friends P, Q, R, S, T sit in a row facing North. Q is between P and R. T is to the immediate right of R. S is at the extreme left. Who sits in the middle?",
        "options": ["P", "Q", "R", "T"],
        "correct_index": 1,
        "explanation": "Order from left to right: S, P, Q, R, T. The middle person (3rd) is Q.",
    },
    {
        "id": "q-logic-7",
        "category": "Logical Reasoning",
        "difficulty": "Medium",
        "question": "Find the odd one out: 27, 64, 125, 144, 216",
        "options": ["27", "64", "144", "216"],
        "correct_index": 2,
        "explanation": "27 (3^3), 64 (4^3), 125 (5^3), and 216 (6^3) are perfect cubes; 144 is 12^2 (not a cube).",
    },
    {
        "id": "q-logic-8",
        "category": "Logical Reasoning",
        "difficulty": "Easy",
        "question": "If January 1, 2024 was a Monday, what day of the week was January 1, 2025?",
        "options": ["Tuesday", "Wednesday", "Thursday", "Sunday"],
        "correct_index": 1,
        "explanation": "2024 is a leap year (366 days = 52 weeks + 2 odd days). Monday + 2 days = Wednesday.",
    },
    {
        "id": "q-logic-9",
        "category": "Logical Reasoning",
        "difficulty": "Medium",
        "question": "What angle do the hour and minute hands of a clock make at 3:30?",
        "options": ["75 degrees", "90 degrees", "60 degrees", "105 degrees"],
        "correct_index": 0,
        "explanation": "Angle = |30*3 - 5.5*30| = |90 - 165| = 75 degrees.",
    },
    {
        "id": "q-logic-10",
        "category": "Logical Reasoning",
        "difficulty": "Medium",
        "question": "Complete the analogy: Compiler : Code :: Editor : ?",
        "options": ["Bug", "Manuscript", "Server", "Keyboard"],
        "correct_index": 1,
        "explanation": "A compiler processes code for output; an editor processes a manuscript for publication.",
    },
    {
        "id": "q-logic-11",
        "category": "Logical Reasoning",
        "difficulty": "Hard",
        "question": "In a row of 35 students, Kavya is 14th from the left. What is her position from the right end?",
        "options": ["21st", "22nd", "23rd", "20th"],
        "correct_index": 1,
        "explanation": "Position from right = 35 - 14 + 1 = 22nd.",
    },
    {
        "id": "q-logic-12",
        "category": "Logical Reasoning",
        "difficulty": "Easy",
        "question": "Find the missing term: AZ, CX, FU, JQ, ?",
        "options": ["OL", "OM", "PK", "NL"],
        "correct_index": 0,
        "explanation": "First letter advances +2, +3, +4, +5 (A->C->F->J->O). Second letter is the reverse alphabet pair (Z, X, U, Q, L).",
    },
    # Verbal Ability (12)
    {
        "id": "q-verbal-1",
        "category": "Verbal Ability",
        "difficulty": "Easy",
        "question": "Choose the closest synonym for 'PRAGMATIC':",
        "options": ["Theoretical", "Practical", "Impulsive", "Ambiguous"],
        "correct_index": 1,
        "explanation": "'Pragmatic' means dealing with things sensibly and realistically in a practical way.",
    },
    {
        "id": "q-verbal-2",
        "category": "Verbal Ability",
        "difficulty": "Easy",
        "question": "Choose the antonym of 'EPHEMERAL':",
        "options": ["Brief", "Permanent", "Fragile", "Transparent"],
        "correct_index": 1,
        "explanation": "'Ephemeral' means short-lived; its opposite is 'Permanent'.",
    },
    {
        "id": "q-verbal-3",
        "category": "Verbal Ability",
        "difficulty": "Medium",
        "question": "Identify the grammatically correct sentence:",
        "options": [
            "Neither the manager nor the developers was informed.",
            "Neither the manager nor the developers were informed.",
            "Neither the manager or the developers were informed.",
            "Neither the manager nor the developers has been informed."
        ],
        "correct_index": 1,
        "explanation": "With 'neither...nor', the verb agrees with the nearer subject ('developers', plural) => 'were informed'.",
    },
    {
        "id": "q-verbal-4",
        "category": "Verbal Ability",
        "difficulty": "Medium",
        "question": "Fill in the blank: Despite the strict deadline, the engineering team delivered a _______ solution with zero critical defects.",
        "options": ["robust", "fragile", "redundant", "cursory"],
        "correct_index": 0,
        "explanation": "'Robust' means strong and reliable under demanding conditions, fitting 'zero critical defects'.",
    },
    {
        "id": "q-verbal-5",
        "category": "Verbal Ability",
        "difficulty": "Medium",
        "question": "What does the idiom 'to cut corners' mean in a project context?",
        "options": [
            "To optimize memory usage",
            "To do something quickly or cheaply by sacrificing quality",
            "To shorten meeting durations",
            "To divide tasks across teams"
        ],
        "correct_index": 1,
        "explanation": "'Cut corners' means skipping important steps to save time or money, often reducing quality.",
    },
    {
        "id": "q-verbal-6",
        "category": "Verbal Ability",
        "difficulty": "Easy",
        "question": "Choose the correctly spelled word:",
        "options": ["Accomodate", "Acommodate", "Accommodate", "Acomodate"],
        "correct_index": 2,
        "explanation": "'Accommodate' has double 'c' and double 'm'.",
    },
    {
        "id": "q-verbal-7",
        "category": "Verbal Ability",
        "difficulty": "Medium",
        "question": "Select the best replacement for the bracketed phrase: She is senior [than me] by two years in the organization.",
        "options": ["from me", "to me", "over me", "No improvement"],
        "correct_index": 1,
        "explanation": "Adjectives ending in '-ior' such as 'senior', 'junior', 'prior' take the preposition 'to'.",
    },
    {
        "id": "q-verbal-8",
        "category": "Verbal Ability",
        "difficulty": "Hard",
        "question": "Choose the word that best fits: Her presentation was remarkably _______, conveying complex architecture in just five minutes.",
        "options": ["verbose", "succinct", "ambivalent", "esoteric"],
        "correct_index": 1,
        "explanation": "'Succinct' means briefly and clearly expressed.",
    },
    {
        "id": "q-verbal-9",
        "category": "Verbal Ability",
        "difficulty": "Medium",
        "question": "Find the synonym of 'MITIGATE':",
        "options": ["Aggravate", "Alleviate", "Fabricate", "Instigate"],
        "correct_index": 1,
        "explanation": "'Mitigate' means to make less severe or painful, similar to 'Alleviate'.",
    },
    {
        "id": "q-verbal-10",
        "category": "Verbal Ability",
        "difficulty": "Easy",
        "question": "Choose the correct preposition: The API gateway is resilient _______ sudden traffic spikes.",
        "options": ["at", "to", "with", "on"],
        "correct_index": 1,
        "explanation": "The standard collocation is 'resilient to'.",
    },
    {
        "id": "q-verbal-11",
        "category": "Verbal Ability",
        "difficulty": "Medium",
        "question": "One-word substitution: A person who can speak two languages fluently.",
        "options": ["Polyglot", "Bilingual", "Linguist", "Orator"],
        "correct_index": 1,
        "explanation": "'Bilingual' specifically means fluent in two languages; 'Polyglot' means many languages.",
    },
    {
        "id": "q-verbal-12",
        "category": "Verbal Ability",
        "difficulty": "Hard",
        "question": "Which sentence uses the passive voice correctly?",
        "options": [
            "The deployment pipeline was automated by the DevOps team.",
            "The DevOps team automated the deployment pipeline.",
            "Automating the deployment pipeline happened yesterday.",
            "The deployment pipeline is automate by the team."
        ],
        "correct_index": 0,
        "explanation": "'was automated by the DevOps team' is the grammatically correct passive construction.",
    },
    # Technical & Data Interpretation (12)
    {
        "id": "q-tech-1",
        "category": "Technical & DI",
        "difficulty": "Easy",
        "question": "What is the average-case time complexity of searching for a key in a balanced Binary Search Tree (e.g., AVL tree) with N nodes?",
        "options": ["O(1)", "O(log N)", "O(N)", "O(N log N)"],
        "correct_index": 1,
        "explanation": "A balanced BST maintains height O(log N), making search O(log N).",
    },
    {
        "id": "q-tech-2",
        "category": "Technical & DI",
        "difficulty": "Medium",
        "question": "Which HTTP status code specifically indicates that a request succeeded and a new resource was created?",
        "options": ["200 OK", "201 Created", "202 Accepted", "204 No Content"],
        "correct_index": 1,
        "explanation": "201 Created indicates successful creation of a new resource on the server.",
    },
    {
        "id": "q-tech-3",
        "category": "Technical & DI",
        "difficulty": "Medium",
        "question": "In SQL, which clause is used to filter groups created by GROUP BY?",
        "options": ["WHERE", "HAVING", "ORDER BY", "DISTINCT"],
        "correct_index": 1,
        "explanation": "WHERE filters individual rows before grouping; HAVING filters aggregated groups.",
    },
    {
        "id": "q-tech-4",
        "category": "Technical & DI",
        "difficulty": "Easy",
        "question": "Which data structure operates strictly on the LIFO (Last-In, First-Out) principle?",
        "options": ["Queue", "Stack", "Min-Heap", "Hash Table"],
        "correct_index": 1,
        "explanation": "A Stack pops the most recently pushed element first (LIFO).",
    },
    {
        "id": "q-tech-5",
        "category": "Technical & DI",
        "difficulty": "Medium",
        "question": "Data Interpretation: A college placed 120 students in 2024 and 150 students in 2025. What is the percentage increase in placements?",
        "options": ["20%", "25%", "30%", "15%"],
        "correct_index": 1,
        "explanation": "Increase = (150 - 120) / 120 * 100 = 30 / 120 * 100 = 25%.",
    },
    {
        "id": "q-tech-6",
        "category": "Technical & DI",
        "difficulty": "Hard",
        "question": "In Operating Systems, which of the following is NOT one of the four Coffman conditions required for deadlock?",
        "options": ["Mutual Exclusion", "Hold and Wait", "Preemption", "Circular Wait"],
        "correct_index": 2,
        "explanation": "The condition is 'No Preemption' (not 'Preemption').",
    },
    {
        "id": "q-tech-7",
        "category": "Technical & DI",
        "difficulty": "Medium",
        "question": "What is the worst-case time complexity of QuickSort when the pivot is consistently the smallest or largest element?",
        "options": ["O(N)", "O(N log N)", "O(N^2)", "O(log N)"],
        "correct_index": 2,
        "explanation": "Unbalanced partitions of size 0 and N-1 lead to O(N^2) worst-case time.",
    },
    {
        "id": "q-tech-8",
        "category": "Technical & DI",
        "difficulty": "Easy",
        "question": "Which protocol operates at the Transport Layer and guarantees reliable, ordered delivery of bytes?",
        "options": ["UDP", "TCP", "ICMP", "ARP"],
        "correct_index": 1,
        "explanation": "TCP provides reliable, connection-oriented, ordered byte-stream delivery.",
    },
    {
        "id": "q-tech-9",
        "category": "Technical & DI",
        "difficulty": "Medium",
        "question": "Data Interpretation: Out of 200 test takers, 40% solved Quant, 55% solved Logic, and 15% solved both. How many solved neither?",
        "options": ["30", "40", "20", "50"],
        "correct_index": 1,
        "explanation": "At least one = 40% + 55% - 15% = 80%. Neither = 20% of 200 = 40 students.",
    },
    {
        "id": "q-tech-10",
        "category": "Technical & DI",
        "difficulty": "Hard",
        "question": "In MongoDB, which operation creates a query execution plan without creating an index, and how do you inspect query performance?",
        "options": [".explain()", ".describe()", ".inspect()", ".profileOnly()"],
        "correct_index": 0,
        "explanation": "cursor.explain() returns detailed query planner and execution statistics in MongoDB.",
    },
    {
        "id": "q-tech-11",
        "category": "Technical & DI",
        "difficulty": "Medium",
        "question": "In ACID database properties, what does 'Isolation' guarantee?",
        "options": [
            "Committed data survives power loss",
            "Concurrent transactions do not interfere with each other's intermediate state",
            "All constraints remain valid after commit",
            "Every statement runs on a single thread"
        ],
        "correct_index": 1,
        "explanation": "Isolation ensures concurrent execution leaves the database in the same state as serial execution.",
    },
    {
        "id": "q-tech-12",
        "category": "Technical & DI",
        "difficulty": "Easy",
        "question": "Data Interpretation: A student scored 32, 36, 28, and 34 out of 40 in four mock tests. What is the average percentage score?",
        "options": ["80.0%", "81.25%", "82.5%", "85.0%"],
        "correct_index": 1,
        "explanation": "Average raw score = (32+36+28+34)/4 = 130/4 = 32.5 out of 40. 32.5/40 * 100 = 81.25%.",
    },
    # Company-Tagged Aptitude Expansion (20)
    {
        "id": "q-quant-13",
        "category": "Quantitative Aptitude",
        "difficulty": "Hard",
        "company_tags": ["comp-goldman", "comp-google", "comp-uber"],
        "question": "A bag contains 4 red and 6 blue balls. Two balls are drawn at random without replacement. What is the probability that both are red?",
        "options": ["2/15", "4/25", "1/5", "6/45"],
        "correct_index": 0,
        "explanation": "C(4,2) / C(10,2) = 6 / 45 = 2/15.",
    },
    {
        "id": "q-quant-14",
        "category": "Quantitative Aptitude",
        "difficulty": "Medium",
        "company_tags": ["comp-tcs", "comp-infosys", "comp-accenture", "comp-wipro"],
        "question": "A sum of money doubles itself in 8 years at simple interest. In how many years will it triple itself at the same rate?",
        "options": ["12 years", "14 years", "16 years", "24 years"],
        "correct_index": 2,
        "explanation": "Doubling means SI = P in 8 years (rate = 12.5% p.a.). Tripling needs SI = 2P, taking 2 * 8 = 16 years.",
    },
    {
        "id": "q-quant-15",
        "category": "Quantitative Aptitude",
        "difficulty": "Medium",
        "company_tags": ["comp-amazon", "comp-flipkart", "comp-phonepe"],
        "question": "Two pipes A and B can fill a tank in 15 hours and 20 hours respectively, while pipe C can empty it in 30 hours. If all three are opened together, in how many hours will the tank be full?",
        "options": ["10 hours", "12 hours", "14 hours", "15 hours"],
        "correct_index": 1,
        "explanation": "Net rate = 1/15 + 1/20 - 1/30 = (4 + 3 - 2)/60 = 5/60 = 1/12 per hour => 12 hours.",
    },
    {
        "id": "q-quant-16",
        "category": "Quantitative Aptitude",
        "difficulty": "Hard",
        "company_tags": ["comp-goldman", "comp-microsoft", "comp-adobe"],
        "question": "How many 4-digit even numbers can be formed using the digits 1, 2, 3, 4, 5 without repetition?",
        "options": ["24", "36", "48", "60"],
        "correct_index": 2,
        "explanation": "Units digit can be 2 or 4 (2 choices). Remaining 3 places from 4 digits = 4*3*2 = 24. Total = 24 * 2 = 48.",
    },
    {
        "id": "q-quant-17",
        "category": "Quantitative Aptitude",
        "difficulty": "Easy",
        "company_tags": ["comp-tcs", "comp-wipro", "comp-accenture"],
        "question": "If a shopkeeper offers a discount of 20% on a marked price of Rs. 1,500 and still makes a 20% profit, what is the cost price?",
        "options": ["Rs. 900", "Rs. 1,000", "Rs. 1,100", "Rs. 1,200"],
        "correct_index": 1,
        "explanation": "SP = 1500 * 0.80 = Rs. 1200. CP = 1200 / 1.20 = Rs. 1,000.",
    },
    {
        "id": "q-logic-13",
        "category": "Logical Reasoning",
        "difficulty": "Medium",
        "company_tags": ["comp-google", "comp-amazon", "comp-atlassian"],
        "question": "In a tournament with 64 players in single-elimination knockout format, how many total matches must be played to determine the champion?",
        "options": ["32", "63", "64", "127"],
        "correct_index": 1,
        "explanation": "Each match eliminates 1 player; to eliminate 63 out of 64 players requires exactly 63 matches.",
    },
    {
        "id": "q-logic-14",
        "category": "Logical Reasoning",
        "difficulty": "Medium",
        "company_tags": ["comp-infosys", "comp-tcs", "comp-accenture"],
        "question": "A clock shows 4:20. What is the acute angle between the hour and minute hands?",
        "options": ["0 degrees", "10 degrees", "15 degrees", "20 degrees"],
        "correct_index": 1,
        "explanation": "Hour hand = 4*30 + 20*0.5 = 130 deg. Minute hand = 20*6 = 120 deg. Difference = 10 degrees.",
    },
    {
        "id": "q-logic-15",
        "category": "Logical Reasoning",
        "difficulty": "Hard",
        "company_tags": ["comp-goldman", "comp-uber", "comp-microsoft"],
        "question": "You have 8 identical-looking coins, one of which is slightly heavier. Using a balance scale, what is the minimum number of weighings guaranteed to identify the heavy coin?",
        "options": ["2", "3", "4", "1"],
        "correct_index": 0,
        "explanation": "Divide into 3, 3, and 2. Compare 3 vs 3 (1st weighing), then narrow the winning group of 3 (1 vs 1) or 2 (1 vs 1) in the 2nd weighing.",
    },
    {
        "id": "q-logic-16",
        "category": "Logical Reasoning",
        "difficulty": "Easy",
        "company_tags": ["comp-wipro", "comp-tcs", "comp-swiggy"],
        "question": "Find the missing number in the sequence: 2, 6, 12, 20, 30, ?",
        "options": ["38", "40", "42", "44"],
        "correct_index": 2,
        "explanation": "n*(n+1): 1*2, 2*3, 3*4, 4*5, 5*6, 6*7 = 42.",
    },
    {
        "id": "q-logic-17",
        "category": "Logical Reasoning",
        "difficulty": "Medium",
        "company_tags": ["comp-cisco", "comp-oracle", "comp-zomato"],
        "question": "If A > B, C < D, B > C, and D < A, which of the following is definitely the largest?",
        "options": ["A", "B", "C", "D"],
        "correct_index": 0,
        "explanation": "A is greater than B (which is > C) and A is also greater than D (which is > C), so A is the largest.",
    },
    {
        "id": "q-verbal-13",
        "category": "Verbal Ability",
        "difficulty": "Medium",
        "company_tags": ["comp-accenture", "comp-tcs", "comp-infosys"],
        "question": "Choose the best synonym for 'UBIQUITOUS':",
        "options": ["Rare", "Omnipresent", "Obsolete", "Ambiguous"],
        "correct_index": 1,
        "explanation": "'Ubiquitous' means present or found everywhere (omnipresent).",
    },
    {
        "id": "q-verbal-14",
        "category": "Verbal Ability",
        "difficulty": "Easy",
        "company_tags": ["comp-wipro", "comp-tcs", "comp-razorpay"],
        "question": "Identify the error-free sentence:",
        "options": [
            "Each of the candidates have submitted their resume.",
            "Each of the candidates has submitted a resume.",
            "Each of the candidate has submitted their resume.",
            "Each candidate have submitted his resume."
        ],
        "correct_index": 1,
        "explanation": "'Each' is singular and takes the singular verb 'has'.",
    },
    {
        "id": "q-verbal-15",
        "category": "Verbal Ability",
        "difficulty": "Medium",
        "company_tags": ["comp-amazon", "comp-atlassian", "comp-phonepe"],
        "question": "Fill in the blank: Before migrating the database, the engineers drafted a _______ rollback plan to ensure zero downtime.",
        "options": ["tentative", "comprehensive", "negligible", "hasty"],
        "correct_index": 1,
        "explanation": "A thorough/complete ('comprehensive') rollback plan minimizes migration risk.",
    },
    {
        "id": "q-verbal-16",
        "category": "Verbal Ability",
        "difficulty": "Hard",
        "company_tags": ["comp-google", "comp-microsoft", "comp-adobe"],
        "question": "Choose the antonym of 'PROLIFERATE':",
        "options": ["Multiply", "Dwindle", "Expand", "Escalate"],
        "correct_index": 1,
        "explanation": "'Proliferate' means to increase rapidly; 'Dwindle' means to diminish gradually.",
    },
    {
        "id": "q-verbal-17",
        "category": "Verbal Ability",
        "difficulty": "Medium",
        "company_tags": ["comp-goldman", "comp-oracle", "comp-cisco"],
        "question": "What does the phrase 'a bottleneck in the pipeline' refer to?",
        "options": [
            "A redundant database backup",
            "A stage that limits the overall throughput of the system",
            "An encrypted TLS certificate",
            "A scheduled nightly cron job"
        ],
        "correct_index": 1,
        "explanation": "A bottleneck is the slowest stage constraining total system throughput.",
    },
    {
        "id": "q-tech-13",
        "category": "Technical & DI",
        "difficulty": "Medium",
        "company_tags": ["comp-nvidia", "comp-qualcomm", "comp-adobe"],
        "question": "What is the result of the bitwise expression (12 & 10) | (5 ^ 3)?",
        "options": ["14", "10", "8", "15"],
        "correct_index": 0,
        "explanation": "12 & 10 = 1100 & 1010 = 1000 (8). 5 ^ 3 = 0101 ^ 0011 = 0110 (6). 8 | 6 = 1110 = 14.",
    },
    {
        "id": "q-tech-14",
        "category": "Technical & DI",
        "difficulty": "Medium",
        "company_tags": ["comp-cisco", "comp-uber", "comp-zomato"],
        "question": "Data Interpretation: A microservice handles 2,400 requests/minute. After caching, throughput increases by 25%. How many requests does it handle per second?",
        "options": ["40 req/s", "50 req/s", "60 req/s", "45 req/s"],
        "correct_index": 1,
        "explanation": "2400 * 1.25 = 3000 req/min. 3000 / 60 = 50 req/s.",
    },
    {
        "id": "q-tech-15",
        "category": "Technical & DI",
        "difficulty": "Easy",
        "company_tags": ["comp-tcs", "comp-infosys", "comp-oracle"],
        "question": "In relational databases, which command removes all rows from a table without logging individual row deletions and usually cannot be rolled back directly in standard DDL?",
        "options": ["DELETE", "TRUNCATE", "UPDATE", "SELECT"],
        "correct_index": 1,
        "explanation": "TRUNCATE is a DDL operation that deallocates table data pages rapidly.",
    },
    {
        "id": "q-tech-16",
        "category": "Technical & DI",
        "difficulty": "Hard",
        "company_tags": ["comp-google", "comp-amazon", "comp-phonepe"],
        "question": "What is the amortized time complexity of pushing N elements onto a dynamically resizing array (doubling capacity on full)?",
        "options": ["O(1) per push", "O(log N) per push", "O(N) per push", "O(N log N) per push"],
        "correct_index": 0,
        "explanation": "Total copy work across N pushes is < 2N, yielding O(1) amortized time per push.",
    },
    {
        "id": "q-tech-17",
        "category": "Technical & DI",
        "difficulty": "Medium",
        "company_tags": ["comp-flipkart", "comp-swiggy", "comp-razorpay"],
        "question": "Data Interpretation: An e-commerce checkout API had 99.5% success across 40,000 requests. How many requests failed?",
        "options": ["20", "200", "400", "2,000"],
        "correct_index": 1,
        "explanation": "Failure rate = 0.5% = 0.005. 40,000 * 0.005 = 200 failed requests.",
    },
]


TECHNICAL_QUESTIONS_SEED = [
    # DSA & Algorithms (6)
    {
        "id": "tech-dsa-1",
        "category": "DSA & Algorithms",
        "difficulty": "Medium",
        "question": "What is the time complexity of finding the Lowest Common Ancestor (LCA) of two nodes in a Binary Search Tree (BST) of height H?",
        "code_snippet": "def lca_bst(root, p, q):\n    while root:\n        if p.val < root.val and q.val < root.val:\n            root = root.left\n        elif p.val > root.val and q.val > root.val:\n            root = root.right\n        else:\n            return root",
        "options": ["O(1)", "O(H)", "O(N log N)", "O(N^2)"],
        "correct_index": 1,
        "explanation": "At each step we move down one level in the BST, taking O(H) time and O(1) space iteratively.",
    },
    {
        "id": "tech-dsa-2",
        "category": "DSA & Algorithms",
        "difficulty": "Easy",
        "question": "Which traversal of a Binary Search Tree yields its node values in sorted ascending order?",
        "code_snippet": None,
        "options": ["Preorder", "Inorder", "Postorder", "Level-order BFS"],
        "correct_index": 1,
        "explanation": "Inorder traversal visits Left -> Root -> Right, producing sorted values in a BST.",
    },
    {
        "id": "tech-dsa-3",
        "category": "DSA & Algorithms",
        "difficulty": "Medium",
        "question": "Which data structure combination achieves O(1) average time for both get(key) and put(key, val) in an LRU Cache?",
        "code_snippet": None,
        "options": [
            "Binary Heap + Stack",
            "Hash Map + Doubly Linked List",
            "Trie + Queue",
            "AVL Tree + Array",
        ],
        "correct_index": 1,
        "explanation": "A Hash Map provides O(1) node lookup while a Doubly Linked List supports O(1) move-to-front and tail eviction.",
    },
    {
        "id": "tech-dsa-4",
        "category": "DSA & Algorithms",
        "difficulty": "Hard",
        "question": "What does Dijkstra's shortest path algorithm fail to handle correctly?",
        "code_snippet": None,
        "options": [
            "Directed Acyclic Graphs",
            "Graphs with cycles of positive weights",
            "Graphs containing negative edge weights",
            "Disconnected graphs",
        ],
        "correct_index": 2,
        "explanation": "Dijkstra assumes path cost never decreases as edges are added; negative edge weights require Bellman-Ford.",
    },
    {
        "id": "tech-dsa-5",
        "category": "DSA & Algorithms",
        "difficulty": "Medium",
        "question": "What will be the output of the following Python two-pointer snippet on arr = [1, 2, 3, 4, 6] and target = 6?",
        "code_snippet": "l, r = 0, len(arr) - 1\nwhile l < r:\n    s = arr[l] + arr[r]\n    if s == target:\n        print(l, r)\n        break\n    elif s < target: l += 1\n    else: r -= 1",
        "options": ["0 4", "1 3", "2 3", "0 3"],
        "correct_index": 1,
        "explanation": "arr[0]+arr[4]=7 > 6 => r=3. Then arr[0]+arr[3]=5 < 6 => l=1. Then arr[1]+arr[3]=2+4=6 => prints 1 3.",
    },
    {
        "id": "tech-dsa-6",
        "category": "DSA & Algorithms",
        "difficulty": "Medium",
        "question": "Which sorting algorithm is stable and guarantees O(N log N) worst-case time complexity?",
        "code_snippet": None,
        "options": ["QuickSort", "HeapSort", "MergeSort", "Selection Sort"],
        "correct_index": 2,
        "explanation": "MergeSort preserves relative order of equal elements (stable) and always runs in O(N log N) time.",
    },
    # DBMS & SQL (6)
    {
        "id": "tech-dbms-1",
        "category": "DBMS & SQL",
        "difficulty": "Medium",
        "question": "Which SQL query returns the second highest distinct salary from an Employees(id, salary) table?",
        "code_snippet": None,
        "options": [
            "SELECT MAX(salary) FROM Employees WHERE salary < (SELECT MAX(salary) FROM Employees);",
            "SELECT salary FROM Employees LIMIT 2;",
            "SELECT MIN(salary) FROM Employees GROUP BY salary;",
            "SELECT salary FROM Employees HAVING COUNT(*) = 2;",
        ],
        "correct_index": 0,
        "explanation": "Filtering salaries strictly below MAX(salary) and taking MAX gives the second highest distinct salary.",
    },
    {
        "id": "tech-dbms-2",
        "category": "DBMS & SQL",
        "difficulty": "Easy",
        "question": "Which normal form eliminates transitive functional dependencies between non-key attributes?",
        "code_snippet": None,
        "options": ["1NF", "2NF", "3NF", "UNF"],
        "correct_index": 2,
        "explanation": "Third Normal Form (3NF) removes transitive dependencies (A -> B -> C where A is candidate key).",
    },
    {
        "id": "tech-dbms-3",
        "category": "DBMS & SQL",
        "difficulty": "Medium",
        "question": "What is the main trade-off when adding multiple B-Tree indexes to a write-heavy SQL table?",
        "code_snippet": None,
        "options": [
            "SELECT queries become slower",
            "INSERT, UPDATE, and DELETE operations become slower due to index maintenance",
            "Primary keys stop enforcing uniqueness",
            "Transactions lose Durability",
        ],
        "correct_index": 1,
        "explanation": "Every write must update both the table and every associated B-Tree index, increasing write latency and storage.",
    },
    {
        "id": "tech-dbms-4",
        "category": "DBMS & SQL",
        "difficulty": "Easy",
        "question": "Which JOIN returns all rows from the left table and matched rows from the right table (or NULL if unmatched)?",
        "code_snippet": None,
        "options": ["INNER JOIN", "LEFT OUTER JOIN", "RIGHT OUTER JOIN", "CROSS JOIN"],
        "correct_index": 1,
        "explanation": "LEFT OUTER JOIN preserves every row from the left table regardless of a match in the right table.",
    },
    {
        "id": "tech-dbms-5",
        "category": "DBMS & SQL",
        "difficulty": "Hard",
        "question": "Which concurrency anomaly occurs when a transaction reads a row modified by another uncommitted transaction that later rolls back?",
        "code_snippet": None,
        "options": ["Dirty Read", "Phantom Read", "Lost Update", "Deadlock"],
        "correct_index": 0,
        "explanation": "Reading uncommitted data from another transaction is called a Dirty Read, prevented by Read Committed+.",
    },
    {
        "id": "tech-dbms-6",
        "category": "DBMS & SQL",
        "difficulty": "Medium",
        "question": "In MongoDB, which aggregation stage filters documents early in the pipeline so indexes can be utilized?",
        "code_snippet": None,
        "options": ["$group", "$project", "$match", "$unwind"],
        "correct_index": 2,
        "explanation": "Placing $match at the start of an aggregation pipeline lets MongoDB use collection indexes to prune documents.",
    },
    # OS & Computer Networks (6)
    {
        "id": "tech-oscn-1",
        "category": "OS & Computer Networks",
        "difficulty": "Medium",
        "question": "What do threads within the same process share, and what does each thread maintain independently?",
        "code_snippet": None,
        "options": [
            "Share registers & stack; separate heap",
            "Share heap & code/data segments; separate stack & registers",
            "Share nothing; separate virtual address spaces",
            "Share stack; separate open file descriptors",
        ],
        "correct_index": 1,
        "explanation": "Threads share process heap, global data, and open files, while each thread has its own stack and CPU registers.",
    },
    {
        "id": "tech-oscn-2",
        "category": "OS & Computer Networks",
        "difficulty": "Medium",
        "question": "In virtual memory systems, what causes 'thrashing'?",
        "code_snippet": None,
        "options": [
            "CPU clock frequency exceeding bus speed",
            "Excessive page faults causing the OS to spend more time swapping pages than executing instructions",
            "Using solid-state drives instead of RAM",
            "Too few threads in the ready queue",
        ],
        "correct_index": 1,
        "explanation": "When active working sets exceed physical frames, constant page swapping degrades CPU utilization (thrashing).",
    },
    {
        "id": "tech-oscn-3",
        "category": "OS & Computer Networks",
        "difficulty": "Easy",
        "question": "Which HTTP method is defined as idempotent, meaning repeating the same request produces the same server state?",
        "code_snippet": None,
        "options": ["POST", "PUT", "CONNECT", "PATCH (non-atomic increment)"],
        "correct_index": 1,
        "explanation": "PUT replaces the target resource completely and is idempotent per HTTP specification (alongside GET, DELETE).",
    },
    {
        "id": "tech-oscn-4",
        "category": "OS & Computer Networks",
        "difficulty": "Medium",
        "question": "During a TCP connection establishment, what is the correct sequence of the 3-way handshake?",
        "code_snippet": None,
        "options": [
            "ACK -> SYN -> SYN-ACK",
            "SYN -> SYN-ACK -> ACK",
            "SYN -> ACK -> FIN",
            "FIN -> ACK -> SYN",
        ],
        "correct_index": 1,
        "explanation": "Client sends SYN, server replies SYN-ACK, and client confirms with ACK.",
    },
    {
        "id": "tech-oscn-5",
        "category": "OS & Computer Networks",
        "difficulty": "Hard",
        "question": "Why does HTTPS use asymmetric encryption (TLS handshake) first and symmetric encryption (AES/ChaCha20) for session data?",
        "code_snippet": None,
        "options": [
            "Asymmetric encryption cannot encrypt JSON payloads",
            "Asymmetric crypto safely exchanges a session key, while symmetric crypto is orders of magnitude faster for bulk traffic",
            "Symmetric keys do not require TLS certificates",
            "Browsers only support RSA for video streaming",
        ],
        "correct_index": 1,
        "explanation": "TLS uses asymmetric cryptography for authentication/key exchange and symmetric cryptography for fast bulk encryption.",
    },
    {
        "id": "tech-oscn-6",
        "category": "OS & Computer Networks",
        "difficulty": "Easy",
        "question": "Which CPU scheduling algorithm can suffer from 'starvation' of long processes if short jobs keep arriving?",
        "code_snippet": None,
        "options": ["Round Robin", "FIFO / FCFS", "Shortest Job First (SJF)", "Multilevel Feedback with Aging"],
        "correct_index": 2,
        "explanation": "In SJF, continuous arrival of shorter jobs can indefinitely delay a long process (starvation).",
    },
    # OOP & System Design (6)
    {
        "id": "tech-sys-1",
        "category": "OOP & System Design",
        "difficulty": "Medium",
        "question": "In SOLID principles, what does the Dependency Inversion Principle (DIP) recommend?",
        "code_snippet": None,
        "options": [
            "High-level modules should depend on abstractions/interfaces rather than concrete low-level implementations",
            "All classes should inherit from a single base god class",
            "Databases should store dependencies in reverse order",
            "Methods should always be static",
        ],
        "correct_index": 0,
        "explanation": "DIP decouples high-level business logic from low-level details via shared abstractions.",
    },
    {
        "id": "tech-sys-2",
        "category": "OOP & System Design",
        "difficulty": "Medium",
        "question": "When designing a high-read API (100:1 read-to-write ratio), which caching pattern checks Redis first and loads from DB on miss?",
        "code_snippet": None,
        "options": ["Write-Behind", "Cache-Aside (Lazy Loading)", "Round-Robin DNS", "Two-Phase Commit"],
        "correct_index": 1,
        "explanation": "Cache-Aside checks cache first; on miss, the app reads from DB, populates cache with TTL, and returns.",
    },
    {
        "id": "tech-sys-3",
        "category": "OOP & System Design",
        "difficulty": "Easy",
        "question": "Which HTTP status code should a rate-limited REST API return when a client exceeds its request quota?",
        "code_snippet": None,
        "options": ["401 Unauthorized", "403 Forbidden", "429 Too Many Requests", "502 Bad Gateway"],
        "correct_index": 2,
        "explanation": "429 Too Many Requests indicates the user has sent too many requests in a given window.",
    },
    {
        "id": "tech-sys-4",
        "category": "OOP & System Design",
        "difficulty": "Hard",
        "question": "According to the CAP theorem, during a network partition (P) in a distributed database, what trade-off must a system make?",
        "code_snippet": None,
        "options": [
            "Choose between Consistency (C) and Availability (A)",
            "Choose between Encryption and Compression",
            "Choose between SQL and JSON",
            "Disable horizontal scaling",
        ],
        "correct_index": 0,
        "explanation": "When a partition occurs, a distributed store either rejects writes/reads to stay Consistent (CP) or serves potentially stale data to stay Available (AP).",
    },
    {
        "id": "tech-sys-5",
        "category": "OOP & System Design",
        "difficulty": "Medium",
        "question": "What is the purpose of an 'idempotency key' in a payment or order-creation REST endpoint?",
        "code_snippet": None,
        "options": [
            "To encrypt credit card numbers in localStorage",
            "To ensure retried network requests with the same key execute at most once without duplicate charges",
            "To bypass JWT expiration checks",
            "To compress response headers",
        ],
        "correct_index": 1,
        "explanation": "An idempotency key allows the server to detect retries and return the original result instead of creating duplicate side effects.",
    },
    {
        "id": "tech-sys-6",
        "category": "OOP & System Design",
        "difficulty": "Easy",
        "question": "In Object-Oriented Programming, what is runtime polymorphism typically achieved through?",
        "code_snippet": None,
        "options": [
            "Private constructors",
            "Method overriding via inheritance / interface dispatch",
            "Global variables",
            "Operator precedence",
        ],
        "correct_index": 1,
        "explanation": "Runtime polymorphism dispatches overridden methods dynamically based on the actual object type at runtime.",
    },
    # Company-Tagged Technical Expansion (20)
    {
        "id": "tech-dsa-7",
        "category": "DSA & Algorithms",
        "difficulty": "Hard",
        "company_tags": ["comp-google", "comp-uber", "comp-amazon"],
        "question": "Which algorithm finds Strongly Connected Components (SCCs) in a directed graph in O(V + E) time?",
        "code_snippet": None,
        "options": ["Kruskal's Algorithm", "Kosaraju's or Tarjan's Algorithm", "Bellman-Ford Algorithm", "Prim's Algorithm"],
        "correct_index": 1,
        "explanation": "Both Kosaraju's (2 DFS passes) and Tarjan's (low-link values) find SCCs in O(V + E) linear time.",
    },
    {
        "id": "tech-dsa-8",
        "category": "DSA & Algorithms",
        "difficulty": "Medium",
        "company_tags": ["comp-microsoft", "comp-flipkart", "comp-swiggy"],
        "question": "What does Floyd's slow-and-fast pointer algorithm detect in a singly linked list using O(1) auxiliary space?",
        "code_snippet": "slow, fast = head, head\nwhile fast and fast.next:\n    slow = slow.next\n    fast = fast.next.next\n    if slow == fast:\n        return True\nreturn False",
        "options": ["Maximum node value", "Presence of a cycle", "Whether the list is sorted", "Length of the list"],
        "correct_index": 1,
        "explanation": "If a cycle exists, the fast pointer (2 steps) inevitably laps and meets the slow pointer (1 step).",
    },
    {
        "id": "tech-dsa-9",
        "category": "DSA & Algorithms",
        "difficulty": "Medium",
        "company_tags": ["comp-atlassian", "comp-razorpay", "comp-zomato"],
        "question": "When implementing a Trie (Prefix Tree) for autocomplete over lowercase English words of average length L, what is the lookup time complexity?",
        "code_snippet": None,
        "options": ["O(L)", "O(N)", "O(N log N)", "O(L^2)"],
        "correct_index": 0,
        "explanation": "Lookup traverses at most L characters regardless of the total number of stored words N.",
    },
    {
        "id": "tech-dsa-10",
        "category": "DSA & Algorithms",
        "difficulty": "Hard",
        "company_tags": ["comp-google", "comp-adobe", "comp-nvidia"],
        "question": "Which technique reduces the space complexity of 0/1 Knapsack dynamic programming from O(N * W) to O(W)?",
        "code_snippet": "for w in range(W, weight[i] - 1, -1):\n    dp[w] = max(dp[w], val[i] + dp[w - weight[i]])",
        "options": [
            "Iterating capacity w backwards in a 1D array",
            "Using breadth-first search",
            "Sorting items by weight ascending",
            "Replacing DP with greedy selection",
        ],
        "correct_index": 0,
        "explanation": "Iterating w backwards ensures each item is only considered once per state transition.",
    },
    {
        "id": "tech-dsa-11",
        "category": "DSA & Algorithms",
        "difficulty": "Easy",
        "company_tags": ["comp-infosys", "comp-tcs", "comp-wipro", "comp-accenture"],
        "question": "What is the worst-case time complexity of Binary Search on a sorted array of N elements?",
        "code_snippet": None,
        "options": ["O(1)", "O(log N)", "O(N)", "O(N log N)"],
        "correct_index": 1,
        "explanation": "Binary Search halves the search space on each comparison, yielding O(log N) time.",
    },
    {
        "id": "tech-dbms-7",
        "category": "DBMS & SQL",
        "difficulty": "Hard",
        "company_tags": ["comp-oracle", "comp-phonepe", "comp-goldman"],
        "question": "In PostgreSQL / Oracle MVCC (Multi-Version Concurrency Control), why do readers generally NOT block writers?",
        "code_snippet": None,
        "options": [
            "Tables are locked globally for reads",
            "Each transaction reads a consistent snapshot of row versions without acquiring exclusive read locks",
            "Indexes are disabled during transactions",
            "MVCC drops uncommitted data immediately",
        ],
        "correct_index": 1,
        "explanation": "MVCC maintains row version snapshots so readers see committed state as of snapshot start while writers create new versions.",
    },
    {
        "id": "tech-dbms-8",
        "category": "DBMS & SQL",
        "difficulty": "Medium",
        "company_tags": ["comp-zomato", "comp-swiggy", "comp-amazon"],
        "question": "What does a composite index on (user_id, created_at) speed up most effectively?",
        "code_snippet": None,
        "options": [
            "Queries filtering only on created_at",
            "Queries filtering on user_id (or user_id AND created_at)",
            "Full table scans without WHERE clauses",
            "Queries filtering on email",
        ],
        "correct_index": 1,
        "explanation": "By the leftmost-prefix rule, a B-Tree composite index on (user_id, created_at) accelerates lookups starting with user_id.",
    },
    {
        "id": "tech-dbms-9",
        "category": "DBMS & SQL",
        "difficulty": "Medium",
        "company_tags": ["comp-oracle", "comp-razorpay", "comp-flipkart"],
        "question": "Which SQL window function assigns a unique sequential integer (1, 2, 3...) to rows even when values tie?",
        "code_snippet": None,
        "options": ["RANK()", "DENSE_RANK()", "ROW_NUMBER()", "COUNT()"],
        "correct_index": 2,
        "explanation": "ROW_NUMBER() always emits unique consecutive integers within each partition, unlike RANK() or DENSE_RANK().",
    },
    {
        "id": "tech-dbms-10",
        "category": "DBMS & SQL",
        "difficulty": "Easy",
        "company_tags": ["comp-tcs", "comp-infosys", "comp-accenture"],
        "question": "Which SQL constraint ensures that all values in a column satisfy a specific boolean condition (e.g., age >= 18)?",
        "code_snippet": None,
        "options": ["UNIQUE", "CHECK", "DEFAULT", "FOREIGN KEY"],
        "correct_index": 1,
        "explanation": "The CHECK constraint validates a predicate on every inserted or updated row.",
    },
    {
        "id": "tech-dbms-11",
        "category": "DBMS & SQL",
        "difficulty": "Hard",
        "company_tags": ["comp-phonepe", "comp-razorpay", "comp-uber"],
        "question": "When transferring funds between two accounts in SQL, which isolation level or locking pattern prevents lost updates on concurrent withdrawals?",
        "code_snippet": "BEGIN;\nSELECT balance FROM accounts WHERE id = 1 FOR UPDATE;\nUPDATE accounts SET balance = balance - 500 WHERE id = 1;\nCOMMIT;",
        "options": [
            "READ UNCOMMITTED without locks",
            "Pessimistic row locking (SELECT ... FOR UPDATE) or SERIALIZABLE isolation",
            "Disabling foreign keys",
            "Using SELECT DISTINCT",
        ],
        "correct_index": 1,
        "explanation": "SELECT ... FOR UPDATE acquires an exclusive row lock until COMMIT, preventing concurrent lost updates.",
    },
    {
        "id": "tech-oscn-7",
        "category": "OS & Computer Networks",
        "difficulty": "Medium",
        "company_tags": ["comp-nvidia", "comp-qualcomm", "comp-adobe"],
        "question": "In C/C++, where are dynamically allocated objects (`malloc` / `new`) stored, and where are local function variables stored?",
        "code_snippet": None,
        "options": [
            "Both on the Stack",
            "Dynamic allocations on the Heap; local variables on the Stack",
            "Dynamic allocations in CPU registers; locals in Data segment",
            "Both in Read-Only Text segment",
        ],
        "correct_index": 1,
        "explanation": "Heap manages dynamic lifetime allocations; Stack stores per-thread function frames and local variables.",
    },
    {
        "id": "tech-oscn-8",
        "category": "OS & Computer Networks",
        "difficulty": "Medium",
        "company_tags": ["comp-cisco", "comp-qualcomm"],
        "question": "In IPv4 networking, how many usable host addresses are available in a /26 subnet?",
        "code_snippet": None,
        "options": ["30", "62", "64", "126"],
        "correct_index": 1,
        "explanation": "A /26 leaves 32 - 26 = 6 host bits. 2^6 - 2 (network & broadcast) = 62 usable hosts.",
    },
    {
        "id": "tech-oscn-9",
        "category": "OS & Computer Networks",
        "difficulty": "Hard",
        "company_tags": ["comp-nvidia", "comp-qualcomm", "comp-microsoft"],
        "question": "What is the key difference between a Mutex and a Binary Semaphore?",
        "code_snippet": None,
        "options": [
            "A Mutex has thread ownership (locked and unlocked by the same thread), whereas a Semaphore can be signaled by another thread",
            "A Semaphore can only be used inside a single function",
            "A Mutex allows 10 threads simultaneously",
            "There is no difference",
        ],
        "correct_index": 0,
        "explanation": "Mutex enforces ownership by the locking thread (supporting priority inheritance), while a semaphore is a signaling mechanism.",
    },
    {
        "id": "tech-oscn-10",
        "category": "OS & Computer Networks",
        "difficulty": "Medium",
        "company_tags": ["comp-cisco", "comp-uber", "comp-google"],
        "question": "Which DNS record type maps a hostname (like api.hireready.ai) directly to an IPv4 address?",
        "code_snippet": None,
        "options": ["MX", "A", "PTR", "TXT"],
        "correct_index": 1,
        "explanation": "An 'A' record maps a domain name to an IPv4 address ('AAAA' maps to IPv6).",
    },
    {
        "id": "tech-oscn-11",
        "category": "OS & Computer Networks",
        "difficulty": "Easy",
        "company_tags": ["comp-cisco", "comp-tcs", "comp-wipro"],
        "question": "At which layer of the OSI model do IP routing and packets operate?",
        "code_snippet": None,
        "options": ["Data Link Layer (Layer 2)", "Network Layer (Layer 3)", "Transport Layer (Layer 4)", "Session Layer (Layer 5)"],
        "correct_index": 1,
        "explanation": "IP addressing and routing occur at the Network Layer (Layer 3).",
    },
    {
        "id": "tech-sys-7",
        "category": "OOP & System Design",
        "difficulty": "Hard",
        "company_tags": ["comp-uber", "comp-zomato", "comp-swiggy"],
        "question": "When designing real-time driver/delivery-partner location tracking for millions of updates/sec, which spatial indexing technique is commonly used?",
        "code_snippet": None,
        "options": [
            "Geohash or QuadTree / H3 hexagonal grid",
            "Full SQL LIKE '%lat%' scan",
            "Bubble sort on coordinates",
            "Storing coordinates in browser cookies",
        ],
        "correct_index": 0,
        "explanation": "Geohash, QuadTrees, and H3 partition 2D coordinates into buckets for fast nearby-driver queries.",
    },
    {
        "id": "tech-sys-8",
        "category": "OOP & System Design",
        "difficulty": "Medium",
        "company_tags": ["comp-flipkart", "comp-swiggy", "comp-atlassian"],
        "question": "In Low-Level Design (Machine Coding), which pattern lets you swap payment or pricing algorithms (UPI, Card, Wallet) at runtime without modifying the checkout class?",
        "code_snippet": None,
        "options": ["Singleton Pattern", "Strategy Pattern", "Prototype Pattern", "Memento Pattern"],
        "correct_index": 1,
        "explanation": "The Strategy Pattern encapsulates interchangeable algorithms behind a common interface.",
    },
    {
        "id": "tech-sys-9",
        "category": "OOP & System Design",
        "difficulty": "Medium",
        "company_tags": ["comp-amazon", "comp-phonepe", "comp-razorpay"],
        "question": "Why are Dead Letter Queues (DLQs) used in asynchronous event-driven architectures (Kafka / SQS / RabbitMQ)?",
        "code_snippet": None,
        "options": [
            "To broadcast messages to all browsers",
            "To isolate messages that repeatedly fail processing so they do not block healthy queue traffic",
            "To compress database backups",
            "To replace HTTPS encryption",
        ],
        "correct_index": 1,
        "explanation": "DLQs capture poison/failed messages after max retries for inspection and replay without halting consumers.",
    },
    {
        "id": "tech-sys-10",
        "category": "OOP & System Design",
        "difficulty": "Medium",
        "company_tags": ["comp-atlassian", "comp-microsoft", "comp-google"],
        "question": "Which rate-limiting algorithm allows smooth bursts up to a bucket capacity while refilling tokens at a steady rate?",
        "code_snippet": None,
        "options": ["Token Bucket", "Fixed Window Counter", "Round Robin", "Two-Phase Locking"],
        "correct_index": 0,
        "explanation": "Token Bucket accumulates tokens up to burst capacity and refills at a constant rate.",
    },
    {
        "id": "tech-sys-11",
        "category": "OOP & System Design",
        "difficulty": "Easy",
        "company_tags": ["comp-accenture", "comp-infosys", "comp-tcs"],
        "question": "What does 'stateless' mean in RESTful API design with JWT authentication?",
        "code_snippet": None,
        "options": [
            "The database stores no tables",
            "The server does not keep in-memory session state between requests; each request carries auth context",
            "Clients cannot send POST requests",
            "Responses are never cached",
        ],
        "correct_index": 1,
        "explanation": "Stateless APIs require every request to contain self-contained authentication/context (e.g., JWT header), easing horizontal scaling.",
    },
]


async def _sync_collection_by_id(db: Any, col_name: str, docs: list[dict[str, Any]], refresh_fields: bool = False) -> dict[str, int]:
    """Idempotently insert missing docs in batch and optionally backfill new schema fields."""
    if not docs:
        return {"inserted": 0, "updated": 0}
    col = db[col_name]
    existing_docs = await col.find({}).to_list(length=50000)
    existing_map = {d["id"]: d for d in existing_docs if "id" in d}

    to_insert = [d for d in docs if d["id"] not in existing_map]
    inserted = 0
    if to_insert:
        await col.insert_many(to_insert)
        inserted = len(to_insert)

    updated = 0
    if refresh_fields:
        for d in docs:
            cur = existing_map.get(d["id"])
            if not cur:
                continue
            patch = {}
            for k, v in d.items():
                if k not in cur or (cur.get(k) in (None, "", []) and v not in (None, "", [])):
                    patch[k] = v
            if patch:
                await col.update_one({"id": d["id"]}, {"$set": patch})
                updated += 1
    return {"inserted": inserted, "updated": updated}


async def seed_database() -> dict[str, Any]:
    db = await get_database()
    if hasattr(db, "begin_batch"):
        await db.begin_batch()
    try:
        return await _execute_seed(db)
    finally:
        if hasattr(db, "end_batch"):
            await db.end_batch()


async def _execute_seed(db: Any) -> dict[str, Any]:

    # 1. Seed 86+ companies, roles, recruitment rounds, and roadmaps idempotently
    catalog = build_company_dataset()
    comp_stats = await _sync_collection_by_id(db, "companies", catalog["companies"], refresh_fields=True)
    roles_stats = await _sync_collection_by_id(db, "company_roles", catalog["company_roles"], refresh_fields=True)
    rounds_stats = await _sync_collection_by_id(db, "recruitment_rounds", catalog["recruitment_rounds"], refresh_fields=True)
    roadmap_stats = await _sync_collection_by_id(db, "company_roadmaps", catalog["company_roadmaps"], refresh_fields=True)

    # 2. Seed normalized multi-company question banks (Aptitude, Technical, Coding, HR & Interview)
    shared_apt = build_shared_aptitude_questions()
    shared_tech = build_shared_technical_questions()
    shared_coding = build_shared_coding_problems()
    shared_hr = build_shared_hr_behavioral_questions()
    comp_banks = build_company_specific_banks(catalog["companies"])

    all_qb = shared_apt + shared_tech + comp_banks["company_question_bank"]
    all_coding = shared_coding + comp_banks["company_coding_problems"]
    all_interviews = shared_hr + comp_banks["company_interview_questions"]

    qb_stats = await _sync_collection_by_id(db, "question_bank", all_qb)
    coding_stats = await _sync_collection_by_id(db, "coding_problems", all_coding)
    iv_stats = await _sync_collection_by_id(db, "interview_questions", all_interviews)

    # 2b. Preserve & sync legacy aptitude_questions & technical_questions collections in batch
    apt_legacy = APTITUDE_QUESTIONS_SEED + [
        {
            "id": q["id"],
            "category": q["category"] if q["category"] != "Analytical Reasoning" else "Logical Reasoning",
            "difficulty": q["difficulty"],
            "company_tags": q.get("applicable_company_ids", []),
            "question": q["question"],
            "options": q["options"],
            "correct_index": q["correct_index"],
            "explanation": q["explanation"],
        }
        for q in comp_banks["company_question_bank"]
        if q.get("recruitment_round") == "Aptitude"
    ]
    await _sync_collection_by_id(db, "aptitude_questions", apt_legacy, refresh_fields=True)

    tech_legacy = TECHNICAL_QUESTIONS_SEED + [
        {
            "id": q["id"],
            "category": q["category"],
            "difficulty": q["difficulty"],
            "company_tags": q.get("applicable_company_ids", []),
            "question": q["question"],
            "code_snippet": None,
            "options": q["options"],
            "correct_index": q["correct_index"],
            "explanation": q["explanation"],
        }
        for q in comp_banks["company_question_bank"]
        if q.get("recruitment_round") == "Technical"
    ]
    await _sync_collection_by_id(db, "technical_questions", tech_legacy, refresh_fields=True)

    now = datetime.now(timezone.utc)

    # 3. Seed demo student account
    demo_email = "student@hireready.ai"
    demo_user = await db["users"].find_one({"email": demo_email})
    if not demo_user:
        demo_user_id = "user-demo-student"
        demo_doc = {
            "id": demo_user_id,
            "full_name": "Aarav Sharma",
            "email": demo_email,
            "password_hash": hash_password("Student@123"),
            "role": "student",
            "college": "RV College of Engineering",
            "degree": "B.E. / B.Tech",
            "branch": "CSE",
            "graduation_year": 2027,
            "usn": "1RV23CS042",
            "semester": 7,
            "cgpa": 8.65,
            "skills": ["Python", "React", "Data Structures", "SQL", "FastAPI", "System Design"],
            "avatar_color": "#3B82F6",
            "resume": None,
            "preparation_goals": {
                "target_role": "Software Development Engineer",
                "target_companies": ["Google", "Microsoft", "Atlassian"],
                "daily_study_hours": 3,
                "target_date": "2027-03-15",
                "notes": "Focus on timed 40-question aptitude drills and 2 AI mock interviews per week.",
            },
            "created_at": (now - timedelta(days=14)).isoformat(),
            "updated_at": now.isoformat(),
        }
        await db["users"].insert_one(demo_doc)

        # Seed company progress for demo student
        demo_company_statuses = [
            {"company_id": "comp-google", "status": "In Progress"},
            {"company_id": "comp-microsoft", "status": "In Progress"},
            {"company_id": "comp-razorpay", "status": "Ready"},
            {"company_id": "comp-tcs", "status": "Ready"},
            {"company_id": "comp-flipkart", "status": "In Progress"},
        ]
        for cs in demo_company_statuses:
            await db["company_progress"].insert_one({
                "id": f"cp-{demo_user_id}-{cs['company_id']}",
                "user_id": demo_user_id,
                "company_id": cs["company_id"],
                "status": cs["status"],
                "updated_at": now.isoformat(),
            })

        # Seed journey progress for demo student
        stages = default_journey_stages()
        stages[0]["tasks"][0]["completed"] = True
        stages[0]["tasks"][1]["completed"] = True
        stages[1]["tasks"][0]["completed"] = True
        stages[1]["tasks"][1]["completed"] = True
        stages[2]["tasks"][0]["completed"] = True
        stages[3]["tasks"][0]["completed"] = True
        stages[4]["tasks"][0]["completed"] = True
        await db["journey_progress"].insert_one({
            "id": f"journey-{demo_user_id}",
            "user_id": demo_user_id,
            "stages": stages,
            "updated_at": now.isoformat(),
        })

        # Seed 2 aptitude attempts for demo student (40 questions each)
        sample_qs = APTITUDE_QUESTIONS_SEED[:40]
        for idx, (days_ago, target_correct) in enumerate([(6, 29), (2, 33)], start=1):
            answers = []
            category_totals: dict[str, dict[str, int]] = {}
            for q_idx, q in enumerate(sample_qs):
                is_correct = q_idx < target_correct
                selected = q["correct_index"] if is_correct else (q["correct_index"] + 1) % 4
                cat = q["category"]
                category_totals.setdefault(cat, {"correct": 0, "total": 0})
                category_totals[cat]["total"] += 1
                if is_correct:
                    category_totals[cat]["correct"] += 1
                answers.append({
                    "question_id": q["id"],
                    "selected_index": selected,
                    "correct_index": q["correct_index"],
                    "is_correct": is_correct,
                    "marked_for_review": q_idx % 9 == 0,
                    "category": cat,
                })
            score_pct = round((target_correct / len(sample_qs)) * 100, 1)
            await db["aptitude_attempts"].insert_one({
                "id": f"attempt-demo-{idx}",
                "user_id": demo_user_id,
                "title": f"Full Placement Mock Test #{idx}",
                "total_questions": len(sample_qs),
                "correct_count": target_correct,
                "incorrect_count": len(sample_qs) - target_correct,
                "unanswered_count": 0,
                "score_percentage": score_pct,
                "time_taken_seconds": 1980 if idx == 1 else 1840,
                "category_breakdown": [
                    {
                        "category": cat,
                        "correct": vals["correct"],
                        "total": vals["total"],
                        "percentage": round((vals["correct"] / vals["total"]) * 100, 1),
                    }
                    for cat, vals in category_totals.items()
                ],
                "answers": answers,
                "created_at": (now - timedelta(days=days_ago)).isoformat(),
            })

        # Seed 2 completed AI mock interviews for demo student
        demo_interviews = [
            {
                "id": "interview-demo-1",
                "user_id": demo_user_id,
                "company_id": "comp-razorpay",
                "company_name": "Razorpay",
                "job_role": "Full Stack Engineer",
                "difficulty": "Intermediate",
                "status": "completed",
                "overall_score": 81,
                "scores": {
                    "communication": 84,
                    "confidence": 79,
                    "technical_accuracy": 82,
                    "answer_quality": 79,
                },
                "recommendations": [
                    "Quantify latency or throughput improvements when describing API optimizations.",
                    "Mention idempotency keys explicitly when designing payment retry flows.",
                ],
                "turns": [
                    {
                        "question_index": 0,
                        "question": "Walk me through a full-stack project you built and explain one key architectural trade-off you made.",
                        "answer": "I built a campus placement tracker using React, FastAPI, and MongoDB with JWT authentication and indexed queries for sub-50ms lookups.",
                        "answer_mode": "text",
                        "feedback": {
                            "communication": 84,
                            "confidence": 80,
                            "technical_accuracy": 82,
                            "answer_quality": 80,
                            "summary": "Clear stack breakdown and good mention of indexing trade-offs.",
                        },
                    }
                ],
                "created_at": (now - timedelta(days=4)).isoformat(),
                "completed_at": (now - timedelta(days=4)).isoformat(),
            },
            {
                "id": "interview-demo-2",
                "user_id": demo_user_id,
                "company_id": "comp-microsoft",
                "company_name": "Microsoft",
                "job_role": "Software Development Engineer",
                "difficulty": "Hard",
                "status": "completed",
                "overall_score": 78,
                "scores": {
                    "communication": 80,
                    "confidence": 76,
                    "technical_accuracy": 80,
                    "answer_quality": 76,
                },
                "recommendations": [
                    "Walk through edge cases (null inputs, cycles, duplicates) before coding.",
                    "Use tighter STAR framing for conflict-resolution behavioral questions.",
                ],
                "turns": [
                    {
                        "question_index": 0,
                        "question": "How would you detect and remove a cycle in a singly linked list, and what is the space complexity?",
                        "answer": "Using Floyd's Tortoise and Hare slow-fast pointer algorithm in O(N) time and O(1) auxiliary space.",
                        "answer_mode": "text",
                        "feedback": {
                            "communication": 80,
                            "confidence": 76,
                            "technical_accuracy": 82,
                            "answer_quality": 76,
                            "summary": "Accurate O(N) time / O(1) space answer; expand on finding the cycle entry node.",
                        },
                    }
                ],
                "created_at": (now - timedelta(days=1)).isoformat(),
                "completed_at": (now - timedelta(days=1)).isoformat(),
            },
        ]
        for iv in demo_interviews:
            await db["interview_sessions"].insert_one(iv)

        # Seed 7-day activity logs for demo student (creating a live 5-day streak)
        activity_seed = [
            (6, "aptitude", "Completed Full Placement Mock Test #1 (72.5%)", 45),
            (5, "technical", "Solved 6 DSA Graph & Tree problems", 50),
            (4, "interview", "Completed Razorpay Full Stack AI Mock Interview (81%)", 35),
            (3, "journey", "Completed Communication & Resume milestones", 30),
            (2, "aptitude", "Completed Full Placement Mock Test #2 (82.5%)", 40),
            (1, "interview", "Completed Microsoft SDE Hard AI Mock Interview (78%)", 45),
            (0, "technical", "Reviewed System Design & SQL Joins", 25),
        ]
        for days_ago, act_type, title, minutes in activity_seed:
            ts = now - timedelta(days=days_ago)
            await db["activity_logs"].insert_one({
                "id": str(uuid.uuid4()),
                "user_id": demo_user_id,
                "type": act_type,
                "title": title,
                "minutes": minutes,
                "date": ts.date().isoformat(),
                "created_at": ts.isoformat(),
            })

    # 3b. Ensure demo student has at least one seeded Round 2 Technical attempt
    demo_existing = await db["users"].find_one({"email": demo_email})
    if demo_existing:
        demo_tech_count = await db["technical_attempts"].count_documents({"user_id": demo_existing["id"]})
        if demo_tech_count == 0:
            tech_sample = TECHNICAL_QUESTIONS_SEED[:20]
            tech_answers = []
            tech_cats: dict[str, dict[str, int]] = {}
            target_tech_correct = 16
            for t_idx, tq in enumerate(tech_sample):
                is_ok = t_idx < target_tech_correct
                sel = tq["correct_index"] if is_ok else (tq["correct_index"] + 1) % 4
                cat = tq["category"]
                tech_cats.setdefault(cat, {"correct": 0, "total": 0})
                tech_cats[cat]["total"] += 1
                if is_ok:
                    tech_cats[cat]["correct"] += 1
                tech_answers.append({
                    "question_id": tq["id"],
                    "category": cat,
                    "difficulty": tq["difficulty"],
                    "question": tq["question"],
                    "code_snippet": tq.get("code_snippet"),
                    "options": tq["options"],
                    "selected_index": sel,
                    "correct_index": tq["correct_index"],
                    "is_correct": is_ok,
                    "marked_for_review": t_idx % 7 == 0,
                    "explanation": tq["explanation"],
                })
            await db["technical_attempts"].insert_one({
                "id": "tech-attempt-demo-1",
                "user_id": demo_existing["id"],
                "title": "Round 2: Core CS & Coding Technical Assessment",
                "company_name": "General SDE Track",
                "total_questions": len(tech_sample),
                "correct_count": target_tech_correct,
                "incorrect_count": len(tech_sample) - target_tech_correct,
                "unanswered_count": 0,
                "score_percentage": round((target_tech_correct / len(tech_sample)) * 100, 1),
                "time_taken_seconds": 1320,
                "category_breakdown": [
                    {
                        "category": cat,
                        "correct": vals["correct"],
                        "total": vals["total"],
                        "percentage": round((vals["correct"] / vals["total"]) * 100, 1),
                    }
                    for cat, vals in tech_cats.items()
                ],
                "answers": tech_answers,
                "created_at": (now - timedelta(days=2)).isoformat(),
            })

    # 4. Seed admin account
    admin_email = "admin@hireready.ai"
    if not await db["users"].find_one({"email": admin_email}):
        await db["users"].insert_one({
            "id": "user-admin-1",
            "full_name": "Placement Cell Admin",
            "email": admin_email,
            "password_hash": hash_password("Admin@123"),
            "role": "admin",
            "college": "HireReady Placement Cell",
            "degree": "Administration",
            "branch": "Placement & Training",
            "graduation_year": 2027,
            "usn": "ADMIN001",
            "semester": 8,
            "cgpa": 9.0,
            "skills": ["Placement Analytics", "Interview Evaluation", "Curriculum Design"],
            "avatar_color": "#0EA5E9",
            "resume": None,
            "preparation_goals": {
                "target_role": "Placement Coordinator",
                "target_companies": ["Google", "Microsoft", "Amazon"],
                "daily_study_hours": 4,
                "target_date": "2027-05-01",
                "notes": "Monitor student cohort placement readiness.",
            },
            "created_at": now.isoformat(),
            "updated_at": now.isoformat(),
        })

    return {
        "companies": comp_stats,
        "company_roles": roles_stats,
        "recruitment_rounds": rounds_stats,
        "company_roadmaps": roadmap_stats,
        "question_bank": qb_stats,
        "coding_problems": coding_stats,
        "interview_questions": iv_stats,
        "total_companies_catalog": len(catalog["companies"]),
        "total_question_bank_catalog": len(all_qb),
        "total_coding_catalog": len(all_coding),
        "total_interview_catalog": len(all_interviews),
    }
