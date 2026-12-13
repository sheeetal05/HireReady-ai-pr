from typing import Any

INDICATIVE_DISCLAIMER = (
    "Indicative only: salary bands, job roles, and recruitment stages represent typical entry-level "
    "industry patterns and may vary by role, location, college tier, and hiring cycle. "
    "Listing a company here does not imply an active campus drive."
)


def _slug(name: str) -> str:
    clean = "".join(ch.lower() if ch.isalnum() else "-" for ch in name).strip("-")
    while "--" in clean:
        clean = clean.replace("--", "-")
    return f"comp-{clean}"


# Tuple format per entry:
# (
#   id_or_None, name, short_code, brand_color, industry,
#   entry_roles (list[str]), min_lpa, max_lpa, location,
#   min_cgpa, difficulty, coding_available, required_skills (list[str]),
#   overview, focus_domains (list[str])
# )
COMPANY_SPECS: list[tuple[Any, ...]] = [
    # =========================================================================
    # 1. IT SERVICES (22 companies)
    # =========================================================================
    (
        "comp-tcs", "TCS", "TC", "#1D4ED8", "IT Services",
        ["TCS Ninja / Systems Engineer", "TCS Digital Engineer", "TCS Prime Software Developer"],
        3.5, 9.0, "Mumbai / Pan-India", 6.0, "Easy", True,
        ["Python", "Java", "SQL", "Aptitude", "DSA", "Communication"],
        "Global IT consulting and enterprise software engineering leader recruiting across foundational, digital, and prime technical tracks.",
        ["Enterprise Java", "SQL & DBMS", "NQT Quantitative & Reasoning"],
    ),
    (
        "comp-infosys", "Infosys", "IN", "#0284C7", "IT Services",
        ["Systems Engineer", "Specialist Programmer (SP)", "Digital Specialist Engineer (DSE)"],
        3.6, 9.5, "Bengaluru / Mysuru / Pune", 6.0, "Medium", True,
        ["Java", "Python", "DBMS", "DSA", "OOP", "SQL"],
        "Enterprise digital services and AI consulting leader offering foundational Systems Engineer alongside coding-intensive SP/DSE tracks.",
        ["Object-Oriented Programming", "Pseudocode & Puzzles", "REST APIs"],
    ),
    (
        "comp-wipro", "Wipro", "WP", "#7C3AED", "IT Services",
        ["Project Engineer", "Wipro Turbo Engineer", "Cloud Infrastructure Analyst"],
        3.5, 6.5, "Bengaluru / Hyderabad", 6.0, "Easy", True,
        ["Java", "Python", "SQL", "OOP", "Networking", "Communication"],
        "IT services and digital transformation firm evaluating core programming logic, relational databases, and verbal reasoning.",
        ["Programming Fundamentals", "Database Normalization", "Cloud Foundations"],
    ),
    (
        None, "HCLTech", "HC", "#2563EB", "IT Services",
        ["Graduate Engineer Trainee", "Software Engineer", "Cloud & Infrastructure Specialist"],
        3.5, 6.0, "Noida / Chennai / Bengaluru", 6.0, "Easy", True,
        ["C", "Java", "SQL", "Linux", "Networking", "OS"],
        "Technology and engineering services enterprise with strong emphasis on systems operations, Linux fundamentals, and enterprise app support.",
        ["Linux & OS", "Computer Networks", "Core Java"],
    ),
    (
        None, "Cognizant", "CG", "#1E40AF", "IT Services",
        ["GenC Programmer Analyst", "GenC Next Full Stack Engineer", "Data & Cloud Analyst"],
        4.0, 6.75, "Chennai / Pune / Kolkata", 6.0, "Easy", True,
        ["Java", "SQL", "Web Basics", "OOP", "Communication", "Python"],
        "Digital consulting and software delivery organization running tiered GenC assessments across aptitude, SQL, and full-stack coding.",
        ["SQL Joins & Aggregations", "Java Collections", "SDLC"],
    ),
    (
        "comp-accenture", "Accenture", "AC", "#9333EA", "IT Services",
        ["Associate Software Engineer (ASE)", "Application Development Analyst", "Cloud & Tech Consultant"],
        4.5, 6.5, "Bengaluru / Hyderabad / Gurugram", 6.0, "Easy", True,
        ["Python", "SQL", "Cloud", "Communication", "Pseudocode", "SDLC"],
        "Global technology and management consultancy combining cognitive reasoning, pseudocode tracing, networking, and communication skills.",
        ["Cognitive & Critical Reasoning", "Cloud & Agile", "Pseudocode Debugging"],
    ),
    (
        None, "Capgemini", "CP", "#0369A1", "IT Services",
        ["Software Analyst", "Full Stack Trainee", "Cloud Engineering Associate"],
        4.0, 7.5, "Pune / Mumbai / Bengaluru", 6.0, "Easy", True,
        ["Java", "SQL", "Git", "DSA", "Communication", "Pseudocode"],
        "European-headquartered digital consulting firm featuring gamified cognitive tests, technical MCQs, and coding assessments.",
        ["Pseudocode & Data Structures", "Gamified Cognitive Logic", "Enterprise Cloud"],
    ),
    (
        None, "Tech Mahindra", "TM", "#DC2626", "IT Services",
        ["Associate Software Engineer", "Telecom & Network Engineer", "QA Automation Trainee"],
        3.3, 5.5, "Pune / Hyderabad / Noida", 6.0, "Easy", True,
        ["C++", "Java", "SQL", "Networking", "Manual & API Testing", "OOP"],
        "Digital transformation and telecom engineering specialist testing programming foundations, SQL queries, and network protocols.",
        ["Telecom & TCP/IP", "Core OOP", "SQL Queries"],
    ),
    (
        None, "IBM", "IB", "#1D4ED8", "IT Services",
        ["Associate Systems Engineer", "Software Developer (ISL)", "AI & Cloud Engineer"],
        4.5, 11.0, "Bengaluru / Pune / Kochi", 6.5, "Medium", True,
        ["Python", "Java", "DSA", "Cloud", "Linux", "SQL"],
        "Hybrid cloud, enterprise AI, and consulting pioneer hiring across client consulting labs and software engineering divisions.",
        ["Hybrid Cloud & Containers", "Algorithmic Problem Solving", "REST Architecture"],
    ),
    (
        None, "LTIMindtree", "LT", "#4F46E5", "IT Services",
        ["Graduate Engineer Trainee", "Cloud & Data Engineer", "Full Stack Developer"],
        4.0, 6.5, "Mumbai / Pune / Bengaluru", 6.0, "Easy", True,
        ["Java", "Python", "SQL", "React", "DSA", "Communication"],
        "Technology consulting and digital solutions company prioritizing full-stack web delivery, data engineering, and core CS fluency.",
        ["Java Full Stack", "SQL & Warehousing", "Agile Engineering"],
    ),
    (
        None, "Mphasis", "MP", "#0F766E", "IT Services",
        ["Associate Software Engineer", "Trainee Software Engineer", "Banking Tech Analyst"],
        4.0, 5.5, "Bengaluru / Pune / Chennai", 6.0, "Easy", True,
        ["Java", "SQL", "OOP", "HTML/CSS", "Testing", "Communication"],
        "BFSI-focused cloud and cognitive IT services provider emphasizing clean Java/SQL execution and analytical aptitude.",
        ["BFSI Application Logic", "SQL & RDBMS", "Code Debugging"],
    ),
    (
        None, "Persistent Systems", "PS", "#EA580C", "IT Services",
        ["Software Engineer", "Product Engineering Developer", "Cloud Data Engineer"],
        5.0, 9.0, "Pune / Nagpur / Bengaluru", 6.5, "Medium", True,
        ["DSA", "C++", "Java", "SQL", "OS", "React"],
        "Digital engineering and product modernization company known for deeper DSA, OS, and DBMS rounds than standard service tracks.",
        ["Product Engineering DSA", "OS & Memory", "Relational Schema Design"],
    ),
    (
        None, "Hexaware", "HX", "#2563EB", "IT Services",
        ["Graduate Engineer Trainee", "Premier Graduate Engineer", "Cloud Automation Trainee"],
        4.0, 6.0, "Chennai / Mumbai / Pune", 6.0, "Easy", True,
        ["Python", "Java", "SQL", "Testing", "Communication", "Cloud"],
        "Automation-led IT and business process services company testing logical reasoning, domain communication, and clean coding.",
        ["Test Automation", "Relational Queries", "Verbal Precision"],
    ),
    (
        None, "L&T Technology Services", "LS", "#0369A1", "IT Services",
        ["Engineer Trainee (Embedded/Software)", "CAD & Digital Systems Engineer", "IoT Software Engineer"],
        4.0, 6.5, "Vadodara / Mysuru / Bengaluru", 6.0, "Medium", True,
        ["C", "C++", "Embedded Systems", "Python", "OS", "Control Logic"],
        "Pure-play ER&D services specialist spanning embedded firmware, industrial digital twins, and connected mobility software.",
        ["Embedded C & Pointers", "RTOS Concepts", "Engineering Mathematics"],
    ),
    (
        None, "Coforge", "CF", "#E11D48", "IT Services",
        ["Graduate Engineer Trainee", "Data & Analytics Engineer", "Java Backend Trainee"],
        4.2, 6.0, "Greater Noida / Gurugram / Pune", 6.0, "Easy", True,
        ["Java", "SQL", "Python", "OOP", "Communication", "Aptitude"],
        "Digital services provider serving travel, insurance, and banking clients with structured coding and DBMS fundamentals.",
        ["Travel/BFSI APIs", "SQL Filtering & Joins", "OOP Design"],
    ),
    (
        None, "Deloitte", "DL", "#15803D", "IT Services",
        ["Business Technology Analyst", "Risk & Financial Advisory Analyst", "Consulting Analyst"],
        6.5, 9.0, "Hyderabad / Bengaluru / Mumbai", 6.5, "Medium", False,
        ["SQL", "Excel & BI", "Business Case Analysis", "Communication", "Aptitude", "Cloud Concepts"],
        "Global Big-Four technology and strategy consultancy focused on business technology analysis, enterprise systems, and structured case communication.",
        ["Business Case Solving", "SQL Analytics", "Client Stakeholder Scenarios"],
    ),
    (
        None, "EY", "EY", "#CA8A04", "IT Services",
        ["Technology Consulting Analyst", "Risk & Assurance Associate", "Data Analytics Associate"],
        5.5, 8.5, "Bengaluru / Gurugram / Kochi", 6.0, "Medium", False,
        ["SQL", "Data Interpretation", "Risk Analytics", "Python", "Communication", "Critical Thinking"],
        "Global assurance and advisory leader evaluating quantitative data interpretation, SQL reporting, risk logic, and business communication.",
        ["Financial & Risk Interpretation", "Data Governance", "Case Communication"],
    ),
    (
        None, "KPMG", "KP", "#1D4ED8", "IT Services",
        ["Advisory Analyst", "IT Risk & Cyber Associate", "Data & Reporting Analyst"],
        5.0, 8.0, "Gurugram / Mumbai / Bengaluru", 6.0, "Medium", False,
        ["Data Interpretation", "SQL", "Cybersecurity Basics", "Excel", "Communication", "Logical Reasoning"],
        "Audit, tax, and advisory firm hiring freshers for technology risk, IT audit, and enterprise transformation analytics.",
        ["IT Controls & Cyber Risk", "Structured Quantitative Analysis", "Consultative Communication"],
    ),
    (
        None, "PwC", "PW", "#D97706", "IT Services",
        ["Technology Consulting Associate", "Cyber & Privacy Analyst", "Cloud Transformation Associate"],
        5.5, 8.5, "Kolkata / Bengaluru / Hyderabad", 6.0, "Medium", False,
        ["SQL", "Python", "Data Interpretation", "Cloud Architecture", "Communication", "Business Logic"],
        "Advisory and digital transformation firm testing analytical agility, cloud strategy literacy, SQL reasoning, and structured communication.",
        ["Digital Transformation", "Analytical Case Scenarios", "Cloud Security Basics"],
    ),
    (
        None, "Publicis Sapient", "PU", "#EF4444", "IT Services",
        ["Junior Associate Software Engineer", "Data Engineering Associate", "Experience Engineer"],
        6.0, 10.0, "Gurugram / Bengaluru / Noida", 6.5, "Medium", True,
        ["Java", "React", "JavaScript", "DSA", "Clean Code", "REST APIs"],
        "Digital business transformation consultancy focused on clean code craft, SOLID principles, modern frontend/backend, and agile delivery.",
        ["SOLID & Clean Code", "Modern Web & Java", "Agile Problem Solving"],
    ),
    (
        None, "Thoughtworks", "TW", "#BE123C", "IT Services",
        ["Application Developer", "Quality & Automation Developer", "Data Engineer"],
        8.0, 12.0, "Bengaluru / Pune / Chennai", 6.5, "Hard", True,
        ["Clean Code", "TDD", "OOP", "Refactoring", "DSA", "System Design"],
        "Software engineering consultancy renowned for pair-programming rounds, domain modeling, test-driven development, and engineering ethics.",
        ["Pair Programming & TDD", "OOP Domain Modeling", "Refactoring Craft"],
    ),
    (
        None, "UST", "US", "#0D9488", "IT Services",
        ["Software Developer I", "Cloud & DevOps Trainee", "QA Automation Engineer"],
        4.0, 6.0, "Thiruvananthapuram / Kochi / Bengaluru", 6.0, "Easy", True,
        ["Java", "Python", "SQL", "Linux", "Docker", "Communication"],
        "Digital technology and transformation partner focusing on foundational coding, SQL querying, and DevOps/cloud basics.",
        ["Containers & Linux", "Backend Fundamentals", "Structured Debugging"],
    ),

    # =========================================================================
    # 2. PRODUCT AND TECHNOLOGY (24 companies)
    # =========================================================================
    (
        "comp-google", "Google", "G", "#4285F4", "Product & Technology",
        ["Software Engineer (L3)", "STEP / Associate Developer", "Site Reliability Engineer"],
        22.0, 42.0, "Bengaluru / Hyderabad", 7.0, "Hard", True,
        ["DSA", "C++", "Python", "System Design", "Algorithms", "Linux"],
        "Global search, cloud, and AI platform assessing algorithmic rigor, graph/DP mastery, scalability tradeoffs, and clean modular implementation.",
        ["Graphs & Dynamic Programming", "Distributed Systems", "Complexity Tradeoffs"],
    ),
    (
        "comp-microsoft", "Microsoft", "M", "#0EA5E9", "Product & Technology",
        ["Software Engineer (L59)", "Cloud & AI Engineer", "Program Manager / PM Track"],
        18.0, 36.0, "Hyderabad / Bengaluru / Noida", 7.0, "Hard", True,
        ["DSA", "C++", "C#", "System Design", "OOP", "Azure Cloud"],
        "Cloud, productivity, and developer tools giant focused on trees, concurrency, resilient API design, and growth-mindset engineering.",
        ["Trees & Concurrency", "Cloud Multi-Tenancy", "OOP & API Design"],
    ),
    (
        "comp-amazon", "Amazon", "A", "#F59E0B", "Product & Technology",
        ["SDE-1", "Cloud Support Associate", "Data Engineer I"],
        18.0, 34.0, "Bengaluru / Hyderabad / Chennai", 6.5, "Hard", True,
        ["DSA", "Java", "AWS", "System Design", "OOP", "Leadership Principles"],
        "E-commerce and AWS cloud leader pairing high-bar algorithmic problem solving with behavioral evaluation grounded in Leadership Principles.",
        ["Sliding Window & Graphs", "AWS Scalability", "Ownership & Tradeoffs"],
    ),
    (
        "comp-adobe", "Adobe", "AD", "#EF4444", "Product & Technology",
        ["Member of Technical Staff (MTS-1)", "Frontend Platform Engineer", "Cloud Storage Developer"],
        16.0, 28.0, "Noida / Bengaluru", 7.0, "Hard", True,
        ["C++", "DSA", "OS", "JavaScript", "React", "System Design"],
        "Digital media and creative cloud leader focusing on memory efficiency, C++/OS internals, rendering performance, and algorithmic puzzles.",
        ["OS & Memory Pointers", "Rendering & Delta Sync", "Dynamic Programming"],
    ),
    (
        "comp-oracle", "Oracle", "OR", "#DC2626", "Product & Technology",
        ["Member Technical Staff", "OCI Cloud Engineer", "Database Internals Developer"],
        14.0, 24.0, "Bengaluru / Hyderabad", 7.0, "Medium", True,
        ["Java", "SQL", "DBMS", "OS", "DSA", "Distributed Systems"],
        "Enterprise database and OCI infrastructure leader deeply testing RDBMS indexing, MVCC transactions, OS synchronization, and Java/DSA.",
        ["MVCC & WAL Internals", "Consensus & Raft", "Java Multithreading"],
    ),
    (
        None, "SAP", "SP", "#0284C7", "Product & Technology",
        ["Associate Developer (SAP Labs)", "Cloud ERP Engineer", "Data & Analytics Developer"],
        12.0, 20.0, "Bengaluru / Gurugram / Pune", 7.0, "Medium", True,
        ["Java", "JavaScript", "SQL", "DSA", "Microservices", "ABAP/Cloud"],
        "Enterprise software and cloud ERP leader evaluating balanced CS fundamentals, clean database modeling, and full-stack product craft.",
        ["Enterprise Data Modeling", "Clean Microservices", "DSA Foundations"],
    ),
    (
        None, "Salesforce", "SF", "#0EA5E9", "Product & Technology",
        ["Associate Member of Technical Staff", "Platform Backend Engineer", "Cloud Security Engineer"],
        18.0, 32.0, "Hyderabad / Bengaluru", 7.0, "Hard", True,
        ["Java", "DSA", "System Design", "Multi-Tenant DB", "REST APIs", "OOP"],
        "Enterprise CRM and multi-tenant SaaS leader emphasizing scalable metadata architectures, OOP design patterns, and clean DSA execution.",
        ["Multi-Tenant Architectures", "Graphs & Greedy", "Design Patterns"],
    ),
    (
        "comp-cisco", "Cisco", "CS", "#0284C7", "Product & Technology",
        ["Software Engineer I (Consulting/Systems)", "Network Systems Engineer", "Security Software Engineer"],
        13.0, 22.0, "Bengaluru / Chennai / Pune", 7.0, "Medium", True,
        ["C", "C++", "Python", "Computer Networks", "OS", "Linux"],
        "Networking, security, and observability leader testing TCP/IP internals, routing protocols, socket programming, and C/Python fundamentals.",
        ["TCP/IP & QUIC", "Socket & Linux Internals", "Packet & Bit Manipulation"],
    ),
    (
        None, "Intel", "IL", "#1D4ED8", "Product & Technology",
        ["Software Engineer (Systems/BIOS)", "Silicon & Verification Engineer", "Compiler/Driver Developer"],
        13.0, 21.0, "Bengaluru", 7.0, "Hard", True,
        ["C", "C++", "Computer Architecture", "OS", "Digital Logic", "Python"],
        "Semiconductor and compute architecture pioneer emphasizing CPU cache hierarchies, pipelining, low-level C pointers, and concurrency.",
        ["CPU Cache & Pipelining", "Low-Level C & Bitwise", "Concurrency & Locks"],
    ),
    (
        "comp-nvidia", "NVIDIA", "NV", "#16A34A", "Product & Technology",
        ["System Software Engineer", "Deep Learning Infrastructure Engineer", "GPU Compute Developer"],
        20.0, 38.0, "Bengaluru / Pune / Hyderabad", 7.5, "Hard", True,
        ["C++", "CUDA / GPU", "OS", "Computer Architecture", "DSA", "Python"],
        "Accelerated computing and AI hardware-software pioneer testing C++ memory models, parallel execution, OS scheduling, and linear optimization.",
        ["GPU Warp & Memory", "Lock-Free C++", "Parallel Compute"],
    ),
    (
        "comp-qualcomm", "Qualcomm", "QC", "#2563EB", "Product & Technology",
        ["Associate Engineer (Modem/BSP)", "Embedded Firmware Engineer", "Multimedia Software Engineer"],
        14.0, 24.0, "Hyderabad / Bengaluru / Chennai", 7.0, "Hard", True,
        ["C", "Embedded Systems", "RTOS", "OS", "Computer Networks", "Bitwise Logic"],
        "Wireless SoC and mobile chipset leader focusing on RTOS interrupts, C memory layout, wireless protocol stacks, and deterministic performance.",
        ["Priority Inversion & RTOS", "C Pointers & Volatile", "SoC Power Optimization"],
    ),
    (
        "comp-atlassian", "Atlassian", "AT", "#2563EB", "Product & Technology",
        ["Software Engineer (P30 / New Grad)", "Frontend Platform Engineer", "Site Reliability Developer"],
        24.0, 44.0, "Bengaluru / Remote", 6.5, "Hard", True,
        ["Java", "TypeScript", "DSA", "Code Design", "System Design", "API Craft"],
        "Collaboration software maker known for practical OOP machine coding (rate limiters, routers), teamwork values, and crisp system design.",
        ["Practical Code Design", "CRDT / Real-Time Sync", "Teamwork Values"],
    ),
    (
        None, "ServiceNow", "SN", "#15803D", "Product & Technology",
        ["Associate Software Engineer", "Platform Backend Developer", "UI Workflow Engineer"],
        16.0, 26.0, "Hyderabad / Bengaluru", 7.0, "Medium", True,
        ["Java", "JavaScript", "DSA", "DBMS", "REST APIs", "System Design"],
        "Enterprise workflow automation platform testing balanced DSA, Java internals, workflow engine design, and relational query tuning.",
        ["Workflow State Machines", "Java Internals", "SQL Indexing"],
    ),
    (
        None, "Zoho", "ZH", "#DC2626", "Product & Technology",
        ["Software Developer", "Member Technical Staff", "QA & Product Engineer"],
        6.0, 10.0, "Chennai / Tenkasi / Madurai", 6.0, "Medium", True,
        ["C", "Java", "Data Structures", "OOP Machine Coding", "DBMS", "Problem Solving"],
        "Bootstrapped global SaaS suite known for hands-on C/Java console machine coding rounds (without third-party libraries) and deep logic.",
        ["Pure Logic Console Coding", "Matrix & String Parsing", "OOP Without Frameworks"],
    ),
    (
        None, "Freshworks", "FW", "#16A34A", "Product & Technology",
        ["Software Engineer", "Frontend Product Engineer", "SaaS Support Systems Engineer"],
        10.0, 16.0, "Chennai / Bengaluru / Hyderabad", 6.5, "Medium", True,
        ["Ruby / Python", "JavaScript", "React", "DSA", "SQL", "REST APIs"],
        "SaaS CRM and customer experience leader emphasizing product intuition, clean API design, React UI fluency, and practical DSA.",
        ["SaaS Multi-Tenancy", "Web Performance", "Practical Algorithms"],
    ),
    (
        None, "Dell", "DE", "#0284C7", "Product & Technology",
        ["Software Engineer I", "Storage & Cloud Infrastructure Engineer", "Data Analytics Developer"],
        9.0, 15.0, "Bengaluru / Hyderabad", 6.5, "Medium", True,
        ["Python", "Java", "C++", "Linux", "Storage & OS", "SQL"],
        "Enterprise hardware, storage, and edge infrastructure giant focusing on OS storage subsystems, Python/Java automation, and reliability.",
        ["Storage & File Systems", "Linux Debugging", "Structured Coding"],
    ),
    (
        None, "HP", "HP", "#0369A1", "Product & Technology",
        ["Software Engineer", "Firmware & Device Software Engineer", "Cloud Print & Security Dev"],
        8.5, 14.0, "Bengaluru / Pune", 6.5, "Medium", True,
        ["C++", "Python", "OS", "Networking", "Security", "OOP"],
        "Personal systems and print technology pioneer evaluating C++/Python engineering, OS device interfaces, and secure cloud connectivity.",
        ["Device & OS Interfaces", "Network Security", "Clean C++/Python"],
    ),
    (
        None, "Samsung", "SM", "#1E40AF", "Product & Technology",
        ["Software Engineer (SRI-B / SRI-D)", "On-Device AI Developer", "Android Systems Engineer"],
        14.0, 22.0, "Bengaluru / Noida / Delhi", 7.0, "Hard", True,
        ["C++", "DSA", "Graphs & Backtracking", "OS", "Android / Linux", "Algorithms"],
        "Samsung R&D centers run specialized 3-hour single-problem SWC coding tests emphasizing DFS/BFS, backtracking, and C++ constraint mastery.",
        ["DFS/BFS State Search", "Constraint Optimization", "On-Device Efficiency"],
    ),
    (
        None, "Nokia", "NK", "#1D4ED8", "Product & Technology",
        ["R&D Engineer", "5G Network Software Developer", "Cloud Telecom Automation Engineer"],
        8.0, 13.0, "Bengaluru / Chennai / Noida", 6.5, "Medium", True,
        ["C++", "Python", "Computer Networks", "Linux", "5G/Telecom", "OS"],
        "Telecom and optical networking innovator testing packet switching, Linux kernel basics, Python automation, and concurrent C++.",
        ["5G & Packet Core", "Linux Threading", "Protocol Diagnostics"],
    ),
    (
        None, "Ericsson", "ER", "#1E3A8A", "Product & Technology",
        ["Associate Software Engineer", "Telecom Cloud Engineer", "Network Automation Analyst"],
        7.0, 11.5, "Gurugram / Bengaluru / Chennai", 6.5, "Medium", True,
        ["Java", "Python", "Computer Networks", "Kubernetes", "SQL", "Linux"],
        "Global 5G connectivity and cloud-native OSS/BSS provider focused on distributed telecom APIs, Kubernetes observability, and networking.",
        ["Cloud-Native Telecom", "Network Troubleshooting", "Java/Python APIs"],
    ),
    (
        None, "AMD", "AM", "#DC2626", "Product & Technology",
        ["Silicon Software Engineer", "GPU Driver & Compiler Engineer", "Verification Software Engineer"],
        15.0, 25.0, "Bengaluru / Hyderabad", 7.0, "Hard", True,
        ["C", "C++", "Computer Architecture", "OS", "Parallel Computing", "DSA"],
        "High-performance CPU and Radeon/Instinct GPU leader emphasizing memory coherency, C++ templates, compilers, and low-level systems.",
        ["Cache Coherency & NUMA", "Compiler & Bitwise C++", "Parallel Synchronization"],
    ),
    (
        None, "VMware", "VM", "#0F766E", "Product & Technology",
        ["Member of Technical Staff", "Virtualization & Kernel Engineer", "Cloud Platform Developer"],
        15.0, 24.0, "Bengaluru / Pune", 7.0, "Hard", True,
        ["C++", "Java", "OS", "Virtualization", "Networking", "DSA"],
        "Enterprise virtualization and private cloud leader probing hypervisor basics, OS scheduling, software-defined networking, and strong DSA.",
        ["Virtualization & Namespaces", "Distributed Storage", "Systems Coding"],
    ),
    (
        None, "Intuit", "IT", "#2563EB", "Product & Technology",
        ["Software Engineer 1", "Full Stack Product Developer", "Data Engineering Associate"],
        20.0, 32.0, "Bengaluru", 7.0, "Hard", True,
        ["Java", "React", "DSA", "Clean Design", "SQL", "System Design"],
        "Global financial technology platform (TurboTax, QuickBooks) prioritizing customer-driven design craft, Craft Demo discussions, and solid DSA.",
        ["Craft & Code Walkthrough", "Financial Precision APIs", "Clean Architecture"],
    ),
    (
        None, "Databricks", "DB", "#EA580C", "Product & Technology",
        ["Software Engineer (New Grad)", "Distributed Data Systems Engineer", "Cloud Infrastructure Engineer"],
        26.0, 45.0, "Bengaluru", 7.5, "Hard", True,
        ["C++", "Scala / Java", "Distributed Systems", "Concurrency", "DSA", "Storage Engines"],
        "Lakehouse and Spark data platform leader testing high-bar concurrency, query execution engines, storage formats, and practical algorithms.",
        ["Concurrent Data Structures", "Query Execution & Parquet", "Lock-Free Systems"],
    ),

    # =========================================================================
    # 3. INDIAN STARTUPS AND DIGITAL COMPANIES (16 companies)
    # =========================================================================
    (
        "comp-flipkart", "Flipkart", "FL", "#2563EB", "Indian Startups & Digital",
        ["SDE-1", "Data Engineer", "UI Platform Engineer"],
        18.0, 32.0, "Bengaluru", 6.5, "Hard", True,
        ["Java", "DSA", "Machine Coding", "Redis", "System Design", "Kafka"],
        "India's leading e-commerce platform famous for clean OOP machine-coding rounds (e.g. Splitwise, Inventory) and flash-sale architecture.",
        ["90-Min Machine Coding", "Flash-Sale Cache & Locks", "Event-Driven Inventory"],
    ),
    (
        "comp-phonepe", "PhonePe", "PP", "#7C3AED", "Indian Startups & Digital",
        ["Software Engineer (Backend)", "Mobile Platform Engineer", "Site Reliability Engineer"],
        18.0, 30.0, "Bengaluru / Pune", 7.0, "Hard", True,
        ["Java", "Distributed Systems", "Kafka", "DBMS", "DSA", "Concurrency"],
        "Digital payments powerhouse handling extreme UPI throughput, testing transactional ledger correctness, idempotency, and low-latency Java.",
        ["UPI Switch & Ledger ACID", "Idempotent Retries", "Zero-Data-Loss Sharding"],
    ),
    (
        None, "Paytm", "PT", "#0284C7", "Indian Startups & Digital",
        ["Software Engineer", "Backend Payments Developer", "Android / iOS Associate"],
        10.0, 18.0, "Noida / Bengaluru", 6.5, "Medium", True,
        ["Java", "Spring Boot", "SQL", "Redis", "DSA", "REST APIs"],
        "Digital wallet, merchant payments, and financial services platform focused on Spring Boot microservices, Redis caching, and DSA.",
        ["Payment State Machines", "Redis Rate Limiting", "SQL Transaction Tuning"],
    ),
    (
        "comp-razorpay", "Razorpay", "RZ", "#3B82F6", "Indian Startups & Digital",
        ["Software Development Engineer", "Payments Infrastructure Engineer", "Frontend Product Engineer"],
        16.0, 26.0, "Bengaluru", 6.5, "Medium", True,
        ["Go / Python", "React", "Microservices", "Idempotency", "SQL", "Webhooks"],
        "Fintech payment gateway and Neo-banking leader focusing on practical debugging, idempotency keys, webhook reliability, and API clarity.",
        ["Payment Gateway Idempotency", "Webhook Isolation & DLQ", "Practical Coding"],
    ),
    (
        "comp-swiggy", "Swiggy", "SW", "#F97316", "Indian Startups & Digital",
        ["Software Development Engineer I", "ML / ETA Platform Engineer", "Data Platform Associate"],
        16.0, 28.0, "Bengaluru", 6.5, "Hard", True,
        ["Java / Go", "DSA", "Kafka", "Redis", "Machine Coding", "System Design"],
        "Hyperlocal food and quick-commerce leader evaluating live order state machines, ETA routing logic, and high-concurrency machine coding.",
        ["Order Lifecycle State Machine", "ETA Caching & Graphs", "Machine Coding"],
    ),
    (
        "comp-zomato", "Zomato", "ZM", "#E11D48", "Indian Startups & Digital",
        ["Software Development Engineer I", "Backend Infrastructure Engineer", "Full Stack Product Engineer"],
        15.0, 26.0, "Gurugram", 6.5, "Medium", True,
        ["Python / Go", "DSA", "SQL", "Redis", "WebSockets", "System Design"],
        "Food-tech and quick-commerce platform emphasizing pragmatic engineering, live delivery tracking fan-out, and graceful degradation.",
        ["Live GPS Fan-Out", "Circuit Breakers & Fallbacks", "Pragmatic SQL & DSA"],
    ),
    (
        None, "Meesho", "MS", "#DB2777", "Indian Startups & Digital",
        ["SDE-1 (Backend)", "Data Science Associate", "Frontend Engineer"],
        16.0, 27.0, "Bengaluru", 6.5, "Hard", True,
        ["Java", "DSA", "Kafka", "Elasticsearch", "MySQL", "System Design"],
        "Social e-commerce giant operating at massive Tier-2/3 scale, testing catalog search optimization, recommendation caches, and strong DSA.",
        ["High-Scale Catalog Search", "Cache Penetration Guards", "DSA Mastery"],
    ),
    (
        None, "CRED", "CR", "#334155", "Indian Startups & Digital",
        ["Backend Engineer", "Frontend / Design Engineer", "Data Platform Engineer"],
        18.0, 30.0, "Bengaluru", 6.5, "Hard", True,
        ["Java / Go", "System Design", "Clean Code", "React", "Microservices", "DSA"],
        "High-trust fintech and lifestyle app prized for design craftsmanship, crisp backend architecture, and latency-conscious problem solving.",
        ["Clean Machine Coding", "Credit Ledger Integrity", "UI Craft & Microinteractions"],
    ),
    (
        None, "Groww", "GW", "#10B981", "Indian Startups & Digital",
        ["Software Development Engineer I", "Platform Backend Engineer", "React / Web Engineer"],
        15.0, 24.0, "Bengaluru", 6.5, "Medium", True,
        ["Java", "React", "SQL", "DSA", "Concurrency", "System Design"],
        "Retail investing and wealth platform testing order-matching safety, real-time portfolio pricing streams, and rock-solid concurrency.",
        ["Order-Book Concurrency", "Real-Time Price Feeds", "React Rendering Performance"],
    ),
    (
        None, "Zerodha", "ZD", "#0284C7", "Indian Startups & Digital",
        ["Systems & Backend Developer", "Full Stack FOSS Engineer", "Tech Operations Engineer"],
        14.0, 24.0, "Bengaluru", 6.0, "Hard", True,
        ["Go", "Python", "PostgreSQL", "Linux", "Concurrency", "Systems Basics"],
        "India's largest brokerage built on lean FOSS stacks (Go, PostgreSQL, Linux), emphasizing first-principles systems knowledge over rote puzzles.",
        ["PostgreSQL Optimization", "Go Channels & Concurrency", "Lean Linux Systems"],
    ),
    (
        None, "MakeMyTrip", "MM", "#DC2626", "Indian Startups & Digital",
        ["Software Engineer I", "Full Stack Developer", "Data Engineering Associate"],
        12.0, 20.0, "Gurugram / Bengaluru", 6.5, "Medium", True,
        ["Java", "DSA", "SQL", "Redis", "React", "Caching"],
        "Travel-tech leader probing dynamic fare caching, inventory locking across flights/hotels, and crisp Java/DSA fundamentals.",
        ["Dynamic Inventory Locking", "Search & Fare Caching", "Medium-Hard DSA"],
    ),
    (
        None, "Ola", "OL", "#16A34A", "Indian Startups & Digital",
        ["Software Development Engineer", "Embedded EV Systems Engineer", "Data Platform Engineer"],
        12.0, 21.0, "Bengaluru", 6.5, "Medium", True,
        ["Java", "Python", "DSA", "Geospatial", "SQL", "Microservices"],
        "Mobility and electric vehicle platform blending ride-dispatch backend architectures with connected-scooter telemetry.",
        ["Ride Telemetry & Queues", "EV IoT Data Streams", "DSA & SQL"],
    ),
    (
        "comp-uber", "Uber", "UB", "#0F172A", "Indian Startups & Digital",
        ["Software Engineer I", "Backend Systems Engineer", "Data Infrastructure Engineer"],
        24.0, 42.0, "Bengaluru / Hyderabad", 7.0, "Hard", True,
        ["Go / Java", "DSA", "Geospatial Indexing", "Distributed Systems", "Concurrency", "System Design"],
        "Global real-time mobility and delivery platform focusing on H3/geohash spatial matching, high-concurrency CodeSignal rounds, and distributed scale.",
        ["H3 & Geospatial Indexing", "Streaming Surge Pricing", "Graph Shortest Paths"],
    ),
    (
        None, "Jio Platforms", "JP", "#1D4ED8", "Indian Startups & Digital",
        ["Graduate Engineer Trainee", "Software Developer (5G/Cloud)", "Data Analytics Engineer"],
        6.0, 12.0, "Navi Mumbai / Bengaluru / Hyderabad", 6.0, "Medium", True,
        ["Java", "Python", "Linux", "Networking", "Cloud", "SQL"],
        "India's telecom and digital ecosystem leader hiring at massive scale across 5G core systems, streaming media, and enterprise cloud.",
        ["High-Scale Media & 5G", "Cloud Native Microservices", "Core CS & SQL"],
    ),
    (
        None, "Nykaa", "NY", "#EC4899", "Indian Startups & Digital",
        ["Software Engineer I", "Frontend Developer", "Catalog & Search Engineer"],
        11.0, 18.0, "Mumbai / Gurugram / Bengaluru", 6.5, "Medium", True,
        ["Java", "React", "Node.js", "SQL", "Caching", "DSA"],
        "Omnichannel beauty and fashion e-commerce platform emphasizing storefront performance, personalized catalog ranking, and order reliability.",
        ["Storefront Performance", "Personalization & Caching", "Cart Consistency"],
    ),
    (
        None, "Urban Company", "UC", "#0F172A", "Indian Startups & Digital",
        ["Software Development Engineer 1", "Full Stack Product Engineer", "Matching Systems Developer"],
        16.0, 26.0, "Gurugram / Bengaluru", 6.5, "Hard", True,
        ["Node.js / TypeScript", "Java", "DSA", "Scheduling Algorithms", "SQL", "System Design"],
        "Home services marketplace tackling two-sided slot matching, hyperlocal routing, and pragmatic machine coding interviews.",
        ["Provider Slot Matching", "Machine Coding & Refactoring", "Geo-Scheduling"],
    ),

    # =========================================================================
    # 4. BANKING AND FINANCE (11 companies)
    # =========================================================================
    (
        None, "JPMorgan Chase", "JP", "#1E3A8A", "Banking & Finance",
        ["Software Engineer Program (SEP)", "Quantitative & Risk Analyst", "Cloud Infrastructure Engineer"],
        15.0, 22.0, "Mumbai / Bengaluru / Hyderabad", 7.0, "Medium", True,
        ["Java", "Python", "SQL", "System Design", "OOP", "Code for Good"],
        "Global banking leader recruiting through SEP and Code for Good hackathons with emphasis on clean OOP, Spring Boot, and financial reliability.",
        ["Financial Ledger Design", "Hackathon Collaboration", "Java & SQL Integrity"],
    ),
    (
        "comp-goldman", "Goldman Sachs", "GS", "#0EA5E9", "Banking & Finance",
        ["Engineering New Analyst", "Quantitative Strategist", "Risk Technology Engineer"],
        20.0, 32.0, "Bengaluru / Hyderabad", 7.5, "Hard", True,
        ["C++", "Java", "DSA", "Probability", "SQL", "Concurrency"],
        "Premier investment bank testing high-accuracy DSA, probability and brainteasers, deterministic ledgers, and low-latency engineering.",
        ["Quant Probability & Puzzles", "Deterministic Order Books", "Hard DSA"],
    ),
    (
        None, "Morgan Stanley", "MS", "#1D4ED8", "Banking & Finance",
        ["Technology Analyst", "Enterprise Infrastructure Analyst", "Risk Analytics Developer"],
        17.0, 28.0, "Mumbai / Bengaluru", 7.0, "Hard", True,
        ["Java", "C++", "SQL", "OOP", "OS Threading", "DSA"],
        "Institutional securities leader probing deep Java/C++ object models, database transaction isolation, and multi-threaded risk systems.",
        ["Java Concurrency & GC", "ACID Isolation Levels", "Design Patterns"],
    ),
    (
        None, "HSBC", "HS", "#DC2626", "Banking & Finance",
        ["Trainee Software Engineer", "Global Technology Graduate", "Data & Compliance Analyst"],
        9.0, 14.0, "Pune / Hyderabad / Bengaluru", 6.5, "Medium", True,
        ["Java", "Python", "SQL", "Cloud", "Testing", "Communication"],
        "International banking technology hub focusing on regulatory data pipelines, secure REST APIs, clean coding, and structured behavioral fit.",
        ["Secure Banking APIs", "Compliance & Audit Trails", "SQL & Core Java"],
    ),
    (
        None, "Barclays", "BC", "#0284C7", "Banking & Finance",
        ["Technology Graduate Analyst", "Backend Banking Engineer", "Cyber & Cloud Developer"],
        11.0, 16.0, "Pune / Chennai", 6.5, "Medium", True,
        ["Java", "Spring Boot", "SQL", "Cloud", "DSA", "Agile"],
        "British banking technology center assessing clean Java/SQL craftsmanship, payment messaging resiliency, and collaborative agile mindset.",
        ["ISO Payments & APIs", "Spring Boot & SQL", "Agile Engineering"],
    ),
    (
        None, "Wells Fargo", "WF", "#B91C1C", "Banking & Finance",
        ["Technology Associate", "Data & Risk Engineer", "Mainframe & Cloud Developer"],
        12.0, 18.0, "Bengaluru / Hyderabad / Chennai", 7.0, "Medium", True,
        ["Java", "Python", "SQL", "DBMS", "Communication", "Aptitude"],
        "Global financial services tech center combining quantitative aptitude, clean SQL joins, OOP backend tasks, and strong risk awareness.",
        ["Core Banking DBMS", "Quantitative & DI Speed", "Secure Application Code"],
    ),
    (
        None, "American Express", "AX", "#0369A1", "Banking & Finance",
        ["Software Engineer I", "Decision Science & Risk Analyst", "Platform API Engineer"],
        14.0, 22.0, "Gurugram / Bengaluru", 7.0, "Medium", True,
        ["Java / Go", "Python", "SQL", "Probability", "System Design", "DSA"],
        "Global payments and credit risk powerhouse evaluating card fraud streaming patterns, reward ledger consistency, and analytical reasoning.",
        ["Fraud Scoring Latency", "Credit & Reward Ledgers", "Data & SQL Modeling"],
    ),
    (
        None, "Visa", "VS", "#1D4ED8", "Banking & Finance",
        ["Associate Software Engineer", "Payment Network Reliability Engineer", "Security Systems Developer"],
        16.0, 25.0, "Bengaluru", 7.0, "Hard", True,
        ["Java", "C++", "Distributed Systems", "Networking", "Security", "DSA"],
        "Global card network processing tens of thousands of TPS, focusing on ultra-low latency network routing, TLS/cryptography, and reliability.",
        ["High-TPS Payment Switches", "Cryptography & Tokenization", "Distributed Resilience"],
    ),
    (
        None, "Mastercard", "MC", "#EA580C", "Banking & Finance",
        ["Software Engineer I", "Fraud Analytics Engineer", "API Gateway Developer"],
        15.0, 23.0, "Pune / Vadodara / Gurugram", 7.0, "Medium", True,
        ["Java", "Python", "SQL", "Microservices", "Security", "DSA"],
        "Payments network and cybersecurity provider evaluating microservice idempotency, real-time fraud rules, and clean API craftsmanship.",
        ["Real-Time Risk Engines", "Java Microservices", "Payment Token Security"],
    ),
    (
        None, "D. E. Shaw", "DE", "#0F766E", "Banking & Finance",
        ["Member Technical", "Quantitative Research Associate", "Financial Systems Engineer"],
        28.0, 46.0, "Hyderabad / Bengaluru / Gurugram", 8.0, "Hard", True,
        ["C++", "Python", "Algorithms", "Probability", "OS", "Linear Algebra"],
        "Quantitative investment and technology firm famous for rigorous mathematical brainteasers, hard algorithms, and deep C++/OS internals.",
        ["Math & Quant Puzzles", "Hard Graph/DP Algorithms", "C++ & OS Internals"],
    ),
    (
        None, "Citi", "CT", "#0369A1", "Banking & Finance",
        ["Technology Analyst", "Markets Quantitative Developer", "Cloud & Risk Associate"],
        13.0, 19.0, "Pune / Chennai / Bengaluru", 6.5, "Medium", True,
        ["Java", "Python", "SQL", "DSA", "OOP", "Financial Basics"],
        "Global institutional banking tech division assessing structured programming, SQL analytics, low-latency messaging, and team communication.",
        ["Trading Data Feeds", "SQL & RDBMS Joins", "Clean OOP Design"],
    ),

    # =========================================================================
    # 5. CORE ENGINEERING AND INDUSTRIAL (13 companies)
    # =========================================================================
    (
        None, "Bosch", "BS", "#DC2626", "Core Engineering & Industrial",
        ["Associate Software Engineer (Automotive)", "Embedded Controls Engineer", "IoT Platform Developer"],
        6.0, 11.0, "Bengaluru / Coimbatore / Pune", 6.5, "Medium", True,
        ["C", "Embedded C", "CAN / AUTOSAR", "Microcontrollers", "Control Systems", "Python"],
        "Automotive electronics and industrial IoT leader focusing on Embedded C, CAN communication protocols, RTOS timing, and sensor diagnostics.",
        ["Embedded C & Memory Maps", "CAN Bus & Automotive", "Control & Signal Logic"],
    ),
    (
        None, "Siemens", "SI", "#0D9488", "Core Engineering & Industrial",
        ["Graduate Engineer Trainee (Software/EDA)", "Industrial Automation Engineer", "Smart Grid Developer"],
        6.5, 12.0, "Bengaluru / Pune / Gurugram", 6.5, "Medium", True,
        ["C++", "Python", "OS", "Digital Twins / IoT", "DSA", "Control Engineering"],
        "Industrial automation, EDA, and smart infrastructure pioneer testing C++/Python engineering, digital twins, and industrial control logic.",
        ["EDA & C++ Geometry", "SCADA / Industrial IoT", "Control Systems"],
    ),
    (
        None, "Mercedes-Benz", "MB", "#475569", "Core Engineering & Industrial",
        ["Graduate Engineer Trainee (MBRDI)", "Connected Car Software Engineer", "ADAS / CAE Simulation Engineer"],
        10.0, 15.0, "Bengaluru / Pune", 7.0, "Medium", True,
        ["C++", "Embedded Linux", "CAN / DoIP", "Python", "ADAS Concepts", "OS"],
        "Automotive R&D center (MBRDI) testing C++ embedded middleware, in-vehicle infotainment Linux systems, ADAS perception, and mechanics.",
        ["Embedded Linux & C++", "Automotive Diagnostics", "Sensor Fusion Basics"],
    ),
    (
        None, "Toyota", "TY", "#B91C1C", "Core Engineering & Industrial",
        ["Graduate Engineer Trainee (Production/Quality)", "Manufacturing Systems Engineer", "EV Powertrain Engineer"],
        6.0, 10.0, "Bidadi (Bengaluru) / Gurugram", 6.5, "Medium", False,
        ["Thermodynamics", "Lean Manufacturing (TPS)", "CAD / Quality", "Automotive Systems", "Aptitude", "Communication"],
        "Global automotive manufacturing benchmark emphasizing Toyota Production System (Kaizen/Kanban), powertrain mechanics, and quality analysis.",
        ["Kaizen & Lean Operations", "EV Powertrain & Thermal", "Manufacturing Quality"],
    ),
    (
        None, "Honeywell", "HW", "#DC2626", "Core Engineering & Industrial",
        ["Software Engineer I", "Aerospace Embedded Engineer", "Industrial Controls Analyst"],
        8.5, 13.5, "Bengaluru / Hyderabad / Madurai", 6.5, "Medium", True,
        ["C", "C++", "Python", "RTOS", "Cloud IoT", "Safety Standards"],
        "Aerospace, building automation, and industrial safety technology company evaluating deterministic embedded software and industrial cloud telemetry.",
        ["Avionics & Safety-Critical C", "Telemetry Pipelines", "Control Loops"],
    ),
    (
        None, "Tata Motors", "TT", "#1D4ED8", "Core Engineering & Industrial",
        ["Graduate Engineer Trainee (EV/Auto)", "Manufacturing Excellence Engineer", "Vehicle Software & Diagnostics Trainee"],
        6.5, 10.5, "Pune / Jamshedpur / Sanand", 6.0, "Medium", False,
        ["EV Battery Systems", "Thermodynamics", "Strength of Materials", "Manufacturing Quality", "Aptitude", "Communication"],
        "India's leading passenger, commercial, and EV manufacturer assessing vehicle dynamics, battery management concepts, and shop-floor problem solving.",
        ["EV Battery & BMS", "Applied Mechanics & Thermal", "Six Sigma Quality"],
    ),
    (
        None, "ABB", "AB", "#EF4444", "Core Engineering & Industrial",
        ["Associate Engineer (Electrification/Robotics)", "Industrial Software Developer", "Grid Automation Trainee"],
        6.5, 11.0, "Bengaluru / Vadodara / Nashik", 6.5, "Medium", True,
        ["C++", "Python", "Power Systems", "PLC / Robotics", "Networking", "Control Theory"],
        "Electrification and industrial robotics leader bridging power electronics, PLC automation, and C++/Python industrial control software.",
        ["Power Grids & Protection", "Robotics Kinematics", "Industrial Control Software"],
    ),
    (
        None, "Schneider Electric", "SE", "#16A34A", "Core Engineering & Industrial",
        ["Graduate Engineer Trainee", "Energy Management Software Engineer", "Embedded IoT Developer"],
        6.5, 11.5, "Bengaluru / Hyderabad / Vadodara", 6.5, "Medium", True,
        ["Embedded C", "Power Electronics", "Python", "Modbus / IoT", "SQL", "Control Logic"],
        "Energy management and digital automation giant testing smart-grid telemetry, embedded C firmware, power systems, and sustainability analytics.",
        ["Smart Grid Telemetry", "Modbus / OPC-UA", "Energy Efficiency Math"],
    ),
    (
        None, "GE", "GE", "#0284C7", "Core Engineering & Industrial",
        ["Digital Technology Intern/Analyst (DTLP)", "Edison Engineering Trainee", "Aerospace & Grid Systems Dev"],
        9.0, 14.0, "Bengaluru / Hyderabad / Pune", 7.0, "Medium", True,
        ["Java", "Python", "C++", "Cloud IoT", "Thermodynamics / Controls", "DSA"],
        "Aerospace, healthcare, and vernova energy engineering leader combining strong software/IoT fundamentals with physics-driven systems.",
        ["Industrial Digital Twins", "Telemetry & Time-Series", "Core Engineering Physics"],
    ),
    (
        None, "Continental", "CN", "#D97706", "Core Engineering & Industrial",
        ["Graduate Engineer Trainee (Automotive SW)", "ADAS & Chassis Firmware Developer", "Hardware Verification Engineer"],
        6.5, 11.0, "Bengaluru / Gurugram", 6.5, "Medium", True,
        ["Embedded C", "C++", "RTOS", "CAN / Automotive", "MISRA C", "DSA"],
        "Tier-1 automotive safety and ADAS supplier focusing on MISRA C coding safety, real-time braking/chassis controls, and radar/camera pipelines.",
        ["MISRA C & Functional Safety", "CAN & ECU Bootloaders", "ADAS Processing"],
    ),
    (
        None, "Larsen & Toubro", "LN", "#0369A1", "Core Engineering & Industrial",
        ["Graduate Engineer Trainee (Core/Infra)", "Design & Structural Engineer", "Plant Operations & Automation Trainee"],
        6.0, 9.0, "Mumbai / Chennai / Vadodara", 6.5, "Medium", False,
        ["Engineering Mechanics", "Project Planning", "Electrical / Civil Core", "Quantitative Aptitude", "CAD", "Communication"],
        "Engineering, EPC, and infrastructure powerhouse testing core discipline fundamentals, structural/electrical math, and site execution acumen.",
        ["Core Discipline Mechanics", "EPC Planning & Estimation", "Technical Drawing & QA"],
    ),
    (
        None, "Maruti Suzuki", "MZ", "#1E40AF", "Core Engineering & Industrial",
        ["Graduate Engineer Trainee", "Supply Chain & Quality Engineer", "Powertrain & Testing Engineer"],
        7.5, 11.5, "Gurugram / Manesar", 6.5, "Medium", False,
        ["Thermodynamics", "Production Engineering", "Quality Control", "Automotive Systems", "Aptitude", "Communication"],
        "India's largest passenger vehicle OEM evaluating core mechanical/electrical problem solving, manufacturing throughput, and FMEA quality.",
        ["FMEA & Zero-Defect QA", "IC & Hybrid Powertrains", "Quantitative Throughput"],
    ),
    (
        None, "Texas Instruments", "TI", "#DC2626", "Core Engineering & Industrial",
        ["Analog / Digital Design Engineer", "Embedded Systems Software Engineer", "Applications Engineer"],
        16.0, 26.0, "Bengaluru", 7.5, "Hard", True,
        ["Embedded C", "VLSI / Digital Logic", "Analog Circuits", "Microcontrollers", "Control Systems", "Signal Processing"],
        "Analog and embedded processing semiconductor pioneer deeply testing CMOS/digital timing, op-amp circuits, DSP, and bare-metal C.",
        ["CMOS & Setup/Hold Timing", "Bare-Metal Interrupts", "Analog & Signal Circuits"],
    ),
]


def _default_rounds_for_company(name: str, industry: str, coding_available: bool, entry_roles: list[str]) -> list[dict[str, Any]]:
    primary_role = entry_roles[0]
    if not coding_available:
        return [
            {
                "round_number": 1,
                "name": "Indicative Stage 1: Aptitude, Data Interpretation & Analytical Screening",
                "round_type": "Aptitude",
                "duration_minutes": 45,
                "topics": ["Quantitative Speed", "Data Interpretation", "Logical & Critical Reasoning"],
                "is_mandatory": True,
                "note": f"Indicative screening format for {name} ({industry}). Exact pattern varies by hiring cycle.",
            },
            {
                "round_number": 2,
                "name": "Indicative Stage 2: Domain, Case & Analytical Knowledge Test",
                "round_type": "Technical",
                "duration_minutes": 40,
                "topics": [f"{industry} Fundamentals", "SQL / Quantitative Case Analysis", "Core Domain Concepts"],
                "is_mandatory": True,
                "note": "Non-coding domain & analytical assessment tailored to consulting/core engineering tracks.",
            },
            {
                "round_number": 3,
                "name": "Indicative Stage 3: Technical / Case Discussion Interview",
                "round_type": "Company Interview",
                "duration_minutes": 35,
                "topics": ["Scenario Problem Solving", "Project Walkthrough", f"{primary_role} Expectations"],
                "is_mandatory": True,
                "note": "Role-specific scenario & case interview preparation.",
            },
            {
                "round_number": 4,
                "name": "Indicative Stage 4: HR & Behavioral Leadership Fit",
                "round_type": "HR & Behavioral",
                "duration_minutes": 25,
                "topics": ["Teamwork", "Conflict Resolution", "Career Alignment"],
                "is_mandatory": True,
                "note": "Structured behavioral & communication fit round.",
            },
        ]

    return [
        {
            "round_number": 1,
            "name": "Indicative Stage 1: Online Aptitude & CS Screening",
            "round_type": "Aptitude",
            "duration_minutes": 40,
            "topics": ["Quantitative Aptitude", "Logical & Analytical Reasoning", "Verbal & DI"],
            "is_mandatory": True,
            "note": f"Indicative early screening pattern for {name} ({industry}). Varies by role & campus cycle.",
        },
        {
            "round_number": 2,
            "name": "Indicative Stage 2: Core Technical & Coding Assessment",
            "round_type": "Coding",
            "duration_minutes": 60,
            "topics": ["DSA & Algorithmic Coding", "DBMS / SQL", "OS / CN / OOP"],
            "is_mandatory": True,
            "note": "Combines technical MCQs and timed coding problems with sample and hidden edge test cases.",
        },
        {
            "round_number": 3,
            "name": "Indicative Stage 3: Company-Style Technical & Design Interview",
            "round_type": "Company Interview",
            "duration_minutes": 45,
            "topics": ["Live Problem Solving", "Deep Project Discussion", f"{primary_role} Architecture"],
            "is_mandatory": True,
            "note": "Commonly reported interview topic themes adapted into original practice prompts.",
        },
        {
            "round_number": 4,
            "name": "Indicative Stage 4: HR, Culture & Behavioral Fit",
            "round_type": "HR & Behavioral",
            "duration_minutes": 30,
            "topics": ["Ownership & Teamwork", "Handling Pressure", f"Motivation for {name}"],
            "is_mandatory": True,
            "note": "Behavioral evaluation focused on communication clarity and culture alignment.",
        },
    ]


def _default_roadmap_for_company(name: str, industry: str, coding_available: bool, skills: list[str], focus_domains: list[str]) -> list[dict[str, Any]]:
    step2_title = "Core CS & Coding Problem Mastery" if coding_available else "Domain, SQL & Analytical Case Mastery"
    step2_topics = (
        ["Arrays, Hashing, Trees & Graphs", "Time/Space Optimization", "SQL Joins & OS Concurrency"]
        if coding_available
        else [f"{industry} Core Principles", "Data Interpretation & SQL", "Structured Case Math"]
    )
    return [
        {
            "stage": 1,
            "title": "Aptitude & Speed Calibration",
            "duration_weeks": 2,
            "focus_topics": ["Quantitative Shortcuts", "Logical & Analytical Sets", "Data Interpretation"],
            "milestones": [f"Complete 25+ {name}-aligned aptitude practice MCQs", "Achieve >= 75% accuracy under 40-minute timer"],
        },
        {
            "stage": 2,
            "title": step2_title,
            "duration_weeks": 3,
            "focus_topics": step2_topics + skills[:2],
            "milestones": [
                f"Complete {name} Technical Assessment (20+ questions)",
                "Solve Beginner to Hard coding challenges with edge cases" if coding_available else "Practice 5+ structured domain & business case scenarios",
            ],
        },
        {
            "stage": 3,
            "title": "Company-Aligned Technical Depth & Projects",
            "duration_weeks": 2,
            "focus_topics": focus_domains,
            "milestones": [
                f"Review 10+ {name} mock technical interview prompts",
                "Prepare a crisp 3-minute architecture walkthrough of your flagship project",
            ],
        },
        {
            "stage": 4,
            "title": "HR, Behavioral & Mock Voice Simulation",
            "duration_weeks": 1,
            "focus_topics": ["STAR Behavioral Storytelling", "Company Motivation", "Live Audio Mock Interview"],
            "milestones": [
                "Practice 15 HR & behavioral questions with measurable outcomes",
                f"Complete a full {name} AI Voice/Text Mock Interview session",
            ],
        },
    ]


def _learning_resources(name: str, industry: str, coding_available: bool, skills: list[str]) -> list[dict[str, str]]:
    resources = [
        {
            "title": f"{name} Aptitude & Analytical Pattern Guide",
            "topic": "Quantitative, Logical & DI Screening",
            "resource_type": "Practice Guide",
            "route": "/aptitude",
        },
        {
            "title": f"{industry} Technical Core Fundamentals ({', '.join(skills[:3])})",
            "topic": "Core Concepts & MCQs",
            "resource_type": "Assessment Module",
            "route": "/technical",
        },
        {
            "title": f"STAR Behavioral & HR Communication Playbook",
            "topic": "HR & Leadership Stories",
            "resource_type": "Mock Interview",
            "route": "/interview",
        },
    ]
    if coding_available:
        resources.insert(
            2,
            {
                "title": f"{name} Coding Practice Lab (Easy to Hard)",
                "topic": "Algorithmic Coding & Complexity",
                "resource_type": "Coding Lab",
                "route": "/coding",
            },
        )
    return resources


def build_company_dataset() -> dict[str, list[dict[str, Any]]]:
    companies: list[dict[str, Any]] = []
    company_roles: list[dict[str, Any]] = []
    recruitment_rounds: list[dict[str, Any]] = []
    company_roadmaps: list[dict[str, Any]] = []

    seen_ids: set[str] = set()
    for spec in COMPANY_SPECS:
        (
            fixed_id,
            name,
            short_code,
            brand_color,
            industry,
            entry_roles,
            min_lpa,
            max_lpa,
            location,
            min_cgpa,
            difficulty,
            coding_available,
            required_skills,
            overview,
            focus_domains,
        ) = spec

        comp_id = fixed_id or _slug(name)
        if comp_id in seen_ids:
            raise ValueError(f"Duplicate company id generated: {comp_id}")
        seen_ids.add(comp_id)

        package_str = f"Indicative: {min_lpa:g} - {max_lpa:g} LPA"
        stages = _default_rounds_for_company(name, industry, coding_available, entry_roles)
        roadmap_steps = _default_roadmap_for_company(name, industry, coding_available, required_skills, focus_domains)
        resources = _learning_resources(name, industry, coding_available, required_skills)
        coding_note = (
            "Includes Beginner, Intermediate, and Advanced coding assessments with test cases."
            if coding_available
            else "Non-coding primary track: focuses on aptitude, analytical cases, domain expertise, and communication rather than algorithmic coding."
        )

        company_doc = {
            "id": comp_id,
            "name": name,
            "short_code": short_code,
            "brand_color": brand_color,
            "industry": industry,
            "overview": overview,
            "description": overview,
            "role": entry_roles[0],
            "entry_roles": entry_roles,
            "required_skills": required_skills,
            "focus_domains": focus_domains,
            "package_ctc": package_str,
            "package_min_lpa": min_lpa,
            "package_max_lpa": max_lpa,
            "package_note": "Indicative compensation range; varies by role, location, and hiring cycle.",
            "location": location,
            "eligibility_criteria": f"B.E./B.Tech / Relevant Degree • Min {min_cgpa} CGPA (indicative) • No active backlogs",
            "min_cgpa": min_cgpa,
            "difficulty": difficulty,
            "interview_rounds": [s["name"].split(": ", 1)[-1] for s in stages],
            "recruitment_stages": stages,
            "aptitude_available": True,
            "technical_available": True,
            "coding_available": coding_available,
            "coding_note": coding_note,
            "hr_prep_available": True,
            "behavioral_prep_available": True,
            "learning_resources": resources,
            "preparation_roadmap": roadmap_steps,
            "disclaimer": INDICATIVE_DISCLAIMER,
        }
        companies.append(company_doc)

        for r_idx, role_title in enumerate(entry_roles):
            role_coding = coding_available
            if industry == "Core Engineering & Industrial" and ("Operations" in role_title or "Production" in role_title or "Quality" in role_title):
                role_coding = False
            elif industry == "IT Services" and ("Advisory" in role_title or "Risk" in role_title or "Consulting" in role_title):
                role_coding = False

            company_roles.append({
                "id": f"role-{comp_id}-{r_idx + 1}",
                "company_id": comp_id,
                "company_name": name,
                "role_title": role_title,
                "industry": industry,
                "track": (
                    "Consulting & Business"
                    if not role_coding and industry == "IT Services"
                    else ("Core Engineering" if industry == "Core Engineering & Industrial" else "Software & Technology")
                ),
                "coding_required": role_coding,
                "required_skills": required_skills,
                "indicative_package_lpa": package_str,
                "eligibility": company_doc["eligibility_criteria"],
                "difficulty": difficulty,
            })

        for st in stages:
            recruitment_rounds.append({
                "id": f"round-{comp_id}-{st['round_number']}",
                "company_id": comp_id,
                "company_name": name,
                **st,
            })

        company_roadmaps.append({
            "id": f"roadmap-{comp_id}",
            "company_id": comp_id,
            "company_name": name,
            "industry": industry,
            "stages": roadmap_steps,
            "learning_resources": resources,
            "disclaimer": INDICATIVE_DISCLAIMER,
        })

    return {
        "companies": companies,
        "company_roles": company_roles,
        "recruitment_rounds": recruitment_rounds,
        "company_roadmaps": company_roadmaps,
    }
