// Technical Interview Simulator Taxonomy & Classification System
// Defines 12 Question Categories, 24+ Professional Roles, Company Simulation Styles,
// 8-Level Adaptive Difficulty Scale, and System Design Progression Engine.

export type DifficultyLevelNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type DifficultyDescriptor = 'Beginner' | 'Easy' | 'Intermediate' | 'Medium' | 'Medium-Hard' | 'Hard' | 'Very Hard' | 'Expert';

export interface DifficultyConfig {
  level: DifficultyLevelNumber;
  name: DifficultyDescriptor;
  description: string;
  expectedComplexityDepth: string;
  ambiguityScore: number; // 1-10
}

export const DIFFICULTY_SCALE: Record<DifficultyLevelNumber, DifficultyConfig> = {
  1: {
    level: 1,
    name: 'Beginner',
    description: 'Fundamental syntax, basic data structures, foundational definitions without heavy constraints.',
    expectedComplexityDepth: 'Direct O(N) or simple brute force, basic syntax familiarity.',
    ambiguityScore: 1,
  },
  2: {
    level: 2,
    name: 'Easy',
    description: 'Standard library usage, linear traversals, basic hash maps, straightforward edge cases.',
    expectedComplexityDepth: 'O(N) time, O(N) space, standard edge cases (null, empty).',
    ambiguityScore: 2,
  },
  3: {
    level: 3,
    name: 'Intermediate',
    description: 'Two pointers, sliding window, prefix sums, binary search basics, component lifecycle understanding.',
    expectedComplexityDepth: 'Optimal single-pass, O(N) or O(log N), awareness of auxiliary memory.',
    ambiguityScore: 3,
  },
  4: {
    level: 4,
    name: 'Medium',
    description: 'Trees, heaps, graph BFS/DFS, basic DP, system component interactions, database indexing.',
    expectedComplexityDepth: 'O(N log N) or O(V+E), memory boundary management, clear trade-off analysis.',
    ambiguityScore: 5,
  },
  5: {
    level: 5,
    name: 'Medium-Hard',
    description: 'Dynamic programming, intervals, trie, cache stampede mitigation, concurrency, database sharding.',
    expectedComplexityDepth: 'Optimal DP transitions, space optimization to O(1) or O(K), handling race conditions.',
    ambiguityScore: 6,
  },
  6: {
    level: 6,
    name: 'Hard',
    description: 'Advanced graph algorithms, segment trees, distributed rate limiters, consensus mechanisms, memory compaction.',
    expectedComplexityDepth: 'Strict sub-quadratic bounds, lock-free structures, multi-region distributed consistency.',
    ambiguityScore: 8,
  },
  7: {
    level: 7,
    name: 'Very Hard',
    description: 'Multi-variable optimization, distributed consensus (Raft/Paxos), extreme throughput constraints (1M+ QPS), fault injection.',
    expectedComplexityDepth: 'Provable theoretical bounds, zero-copy I/O, partition-tolerant architectural guarantees.',
    ambiguityScore: 9,
  },
  8: {
    level: 8,
    name: 'Expert',
    description: 'Principal/Staff level engineering: ambiguous multi-tier distributed architectures, kernel-level networking, custom storage engines.',
    expectedComplexityDepth: 'Holistic system trade-offs, cost-performance frontier analysis, extreme failure domain resilience.',
    ambiguityScore: 10,
  }
};

export const mapDifficultyToString = (level: DifficultyLevelNumber): DifficultyDescriptor => {
  return DIFFICULTY_SCALE[level]?.name || 'Medium';
};

export const mapStringToDifficulty = (name: string): DifficultyLevelNumber => {
  const norm = name.toLowerCase().trim();
  if (norm.includes('beginner') || norm === '1') return 1;
  if (norm === 'easy' || norm === '2') return 2;
  if (norm.includes('intermediate') || norm === '3') return 3;
  if (norm === 'medium' || norm === '4') return 4;
  if (norm.includes('medium-hard') || norm === '5') return 5;
  if (norm === 'hard' || norm === '6') return 6;
  if (norm.includes('very hard') || norm === '7') return 7;
  if (norm.includes('expert') || norm === '8') return 8;
  return 4;
};

// 12 Core Interview Question Categories
export interface QuestionCategoryInfo {
  id: string;
  name: string;
  description: string;
  topics: string[];
  evaluationFocus: string[];
}

export const QUESTION_CATEGORIES: Record<string, QuestionCategoryInfo> = {
  INTRODUCTION: {
    id: 'INTRODUCTION',
    name: 'A. Introduction & Background',
    description: 'Evaluates candidate introduction, communication clarity, engineering motivation, and role alignment.',
    topics: [
      'Tell me about yourself',
      'Walk me through your background',
      'Why this role & company',
      'Strongest technical skill deep dive',
      'Engineering philosophy & values'
    ],
    evaluationFocus: ['Clarity', 'Conciseness', 'Technical Passion', 'Relevance to Role']
  },
  RESUME: {
    id: 'RESUME',
    name: 'B. Resume & Project Deep Dive',
    description: 'In-depth probing of candidate listed projects, architectural decisions, failures, testing, and impact.',
    topics: [
      'Project architecture breakdown',
      'Individual technical contribution',
      'Technology stack rationale (Why X over Y)',
      'Hardest technical roadblock & resolution',
      'Testing strategy (Unit, Integration, E2E)',
      'Deployment pipeline & CI/CD workflow',
      'Failure handling & incident post-mortems',
      'Quantitative impact & metrics evaluation'
    ],
    evaluationFocus: ['Authenticity', 'Technical Depth', 'Ownership', 'Quantifiable Impact', 'Architectural Rationale']
  },
  DSA: {
    id: 'DSA',
    name: 'C. Data Structures & Algorithms',
    description: 'Comprehensive algorithmic problem solving and data structure optimization.',
    topics: [
      'Arrays & Strings',
      'Hash Maps & Hash Sets',
      'Two Pointers & Sliding Window',
      'Prefix Sums & Intervals',
      'Stacks & Queues',
      'Linked Lists',
      'Trees & Binary Search Trees',
      'Heaps & Priority Queues',
      'Graphs (BFS, DFS, Dijkstra, Topological Sort)',
      'Recursion & Backtracking',
      'Dynamic Programming (1D, 2D, Memoization, Tabulation)',
      'Greedy Algorithms',
      'Searching & Binary Search Variations',
      'Bit Manipulation',
      'Tries & Suffix Structures',
      'Union-Find (Disjoint Set Union)'
    ],
    evaluationFocus: ['Optimal Time Complexity', 'Space Complexity', 'Data Structure Selection', 'Edge Case Coverage', 'Correct Algorithm Invariants']
  },
  CODING: {
    id: 'CODING',
    name: 'D. Practical Coding & Implementation',
    description: 'Evaluating clean code, modular structure, testability, and edge-case handling in an interactive sandbox.',
    topics: [
      'Clean Code & Readability',
      'Edge Case Validation (null, empty, negative, overflow)',
      'Defensive Programming',
      'Refactoring & Modularity',
      'Unit Test Authoring',
      'Optimization of Initial Solution'
    ],
    evaluationFocus: ['Correctness', 'Code Elegance', 'Naming Conventions', 'Test Completeness', 'Iterative Optimization']
  },
  SYSTEM_DESIGN: {
    id: 'SYSTEM_DESIGN',
    name: 'E. System Design & Scalability',
    description: 'Realistic 20-step progressive architectural design of large-scale distributed systems.',
    topics: [
      'URL Shortener (Bit.ly)',
      'Real-Time Chat & Messaging (WhatsApp/Slack)',
      'Notification System (Push, Email, SMS)',
      'Distributed File Storage (S3/Google Drive)',
      'Ride-Sharing Dispatch & Spatial Indexing (Uber/Ola)',
      'Food Delivery Tracking & Routing (Swiggy/DoorDash)',
      'Video Streaming & Transcoding Pipeline (Netflix/YouTube)',
      'Social Media News Feed & Fanout (Twitter/Instagram)',
      'Distributed Search & Indexing Engine (Elasticsearch)',
      'High-Availability Payment Gateway (Stripe/Razorpay)',
      'Distributed Rate Limiter (Token Bucket/Leaky Bucket)',
      'Distributed Job Scheduler & Cron Engine',
      'Distributed Logging & Tracing Pipeline (ELK/OpenTelemetry)',
      'Real-Time Recommendation System',
      'Collaborative Document Editor (OT/CRDT)',
      'High-Throughput E-commerce Platform (Amazon/Flipkart)'
    ],
    evaluationFocus: [
      'Requirement Clarification',
      'Scale Estimation (QPS, Storage, Bandwidth)',
      'API Design',
      'Data Modeling & DB Choice',
      'Caching Strategies',
      'Message Queues & Asynchronous Flow',
      'Load Balancing & Gateways',
      'Sharding & Replication',
      'CAP Theorem & Consistency Guarantees',
      'Resilience & Failover Handling',
      'Observability & Security'
    ]
  },
  DATABASES: {
    id: 'DATABASES',
    name: 'F. Databases & Storage Engines',
    description: 'Relational, NoSQL, query optimization, concurrency control, and storage internals.',
    topics: [
      'SQL & Advanced Querying',
      'PostgreSQL vs MySQL vs SQLite',
      'NoSQL & Document Stores (MongoDB, DynamoDB, Cassandra)',
      'B-Tree & LSM-Tree Indexes',
      'Joins & Execution Plans (Explain Analyze)',
      'Transactions, ACID Properties & WAL',
      'Isolation Levels & Concurrency (Dirty Reads, Phantom Reads, MVCC)',
      'Database Normalization vs Denormalization',
      'Query Optimization & Index Covering',
      'Database Replication (Leader-Follower, Multi-Leader)',
      'Horizontal Sharding & Partitioning Strategies',
      'Connection Pooling & Connection Starvation'
    ],
    evaluationFocus: ['Query Performance Tuning', 'Index Path Analysis', 'Consistency vs Availability', 'Storage Engine Trade-offs']
  },
  OPERATING_SYSTEMS: {
    id: 'OPERATING_SYSTEMS',
    name: 'G. Operating Systems & Concurrency',
    description: 'Low-level systems, processes, memory management, and concurrent synchronization.',
    topics: [
      'Processes vs Threads vs Coroutines',
      'Process Scheduling & Context Switching',
      'Synchronization Primitives (Mutex, Semaphore, Spinlocks, RW-Locks)',
      'Deadlocks, Livelocks & Starvation (Banker Algorithm)',
      'Race Conditions & Atomic Operations (CAS)',
      'Memory Management & Page Tables',
      'Virtual Memory, Demand Paging & Page Replacement Algorithms',
      'Inter-Process Communication (IPC, Shared Memory, Pipes, Sockets)',
      'File Systems & Inodes',
      'System Calls & User vs Kernel Mode'
    ],
    evaluationFocus: ['Thread Safety', 'Deadlock Avoidance', 'Memory Hierarchy Understanding', 'Kernel Mechanics']
  },
  COMPUTER_NETWORKS: {
    id: 'COMPUTER_NETWORKS',
    name: 'H. Computer Networks & Protocols',
    description: 'Networking fundamentals, OSI/TCP-IP models, modern web protocols, and security.',
    topics: [
      'HTTP/1.1 vs HTTP/2 vs HTTP/3 (QUIC)',
      'TCP 3-Way Handshake, Flow Control & Congestion Control',
      'UDP vs TCP Use Cases & Streaming',
      'DNS Resolution Flow & Anycast Routing',
      'TLS/SSL Handshake & Certificate Validation',
      'REST APIs vs GraphQL vs gRPC',
      'WebSockets, Server-Sent Events (SSE) & Long Polling',
      'Cookies, Session Stores, JWT Token Rotation',
      'Reverse Proxies, API Gateways & Load Balancers (L4 vs L7)',
      'Content Delivery Networks (CDN) & Edge Caching'
    ],
    evaluationFocus: ['Protocol Mechanics', 'Latency Optimization', 'Transport Reliability', 'Network Security Architecture']
  },
  OOP_DESIGN: {
    id: 'OOP_DESIGN',
    name: 'I. OOP & Low-Level Design',
    description: 'Object-oriented programming, design patterns, and modular class architecture.',
    topics: [
      'Encapsulation, Inheritance, Polymorphism & Abstraction',
      'SOLID Principles with Real-world Refactoring',
      'Creational Patterns (Factory, Builder, Singleton, Prototype)',
      'Structural Patterns (Adapter, Decorator, Facade, Proxy)',
      'Behavioral Patterns (Observer, Strategy, Command, State, Chain of Responsibility)',
      'Composition vs Inheritance',
      'Low-Level Design (Parking Lot, Elevator, Chess, Library, Vending Machine)',
      'Domain-Driven Design (DDD) & Clean Architecture'
    ],
    evaluationFocus: ['Extensibility', 'Maintainability', 'Interface Segregation', 'Decoupling']
  },
  SOFTWARE_ENGINEERING: {
    id: 'SOFTWARE_ENGINEERING',
    name: 'J. Software Engineering Practices & DevOps',
    description: 'Tooling, CI/CD, testing methodologies, code reviews, and containerization.',
    topics: [
      'Git Workflows (Rebase, Cherry-Pick, Merge Strategies, Conflict Resolution)',
      'CI/CD Pipelines (GitHub Actions, GitLab CI, Jenkins)',
      'Unit Testing, Integration Testing, Mocking & Test Coverage',
      'Debugging Techniques & Memory Leak Profiling',
      'Code Review Best Practices & Peer Feedback',
      'Logging, Metrics & Distributed Tracing (Prometheus, Grafana, OpenTelemetry)',
      'Docker Containerization & Multi-Stage Builds',
      'Kubernetes Basics (Pods, Deployments, Services, HPA)',
      'Cloud Fundamentals (AWS/GCP/Azure Compute, Storage, Serverless)'
    ],
    evaluationFocus: ['Reliability', 'Production Readiness', 'Operational Excellence', 'Automation']
  },
  AI_ML: {
    id: 'AI_ML',
    name: 'K. AI, Machine Learning & LLM Systems',
    description: 'Machine learning fundamentals, deep learning, LLMs, RAG, and AI engineering.',
    topics: [
      'Supervised vs Unsupervised vs Reinforcement Learning',
      'Model Training, Loss Functions, Gradient Descent & Backpropagation',
      'Overfitting, Underfitting, Regularization & Cross-Validation',
      'Feature Engineering & Data Preprocessing Pipelines',
      'Neural Networks & Transformer Architecture (Self-Attention)',
      'Large Language Models (LLMs) & Tokenization',
      'Retrieval-Augmented Generation (RAG) Architecture & Vector Embeddings',
      'Vector Databases (Pinecone, Milvus, Qdrant, ChromaDB)',
      'Prompt Engineering, Few-Shot Prompting & Chain-of-Thought',
      'AI System Design (Low-latency LLM inference, Caching, Function Calling)',
      'Model Evaluation Metrics (Accuracy, Precision, Recall, F1, ROUGE, BLEU)',
      'Quantization, Pruning & Distillation for Edge Deployment'
    ],
    evaluationFocus: ['Mathematical Foundations', 'Architectural Rationale', 'RAG Retrieval Quality', 'Cost & Latency Optimization']
  },
  BEHAVIORAL: {
    id: 'BEHAVIORAL',
    name: 'L. Behavioral & Leadership (STAR)',
    description: 'STAR-based evaluation of leadership, ownership, teamwork, technical disagreements, and conflict.',
    topics: [
      'Leadership & Initiative (Taking ownership beyond role)',
      'Handling Technical Disagreements with Peers or Tech Leads',
      'Navigating Ambiguity & Incomplete Requirements',
      'Handling Critical Production Incidents & Failures',
      'Overcoming Tight Deadlines & Prioritization Conflicts',
      'Delivering Critical Feedback & Mentoring Engineers',
      'Learning from Failure & Retrospectives',
      'Customer Obsession & Cross-Functional Collaboration'
    ],
    evaluationFocus: ['STAR Structure (Situation, Task, Action, Result)', 'Self-Awareness', 'Ownership', 'Collaboration', 'Executive Presence']
  }
};

// 24+ Comprehensive Professional Roles
export interface RoleProfile {
  id: string;
  name: string;
  domain: 'Frontend' | 'Backend' | 'Fullstack' | 'Systems' | 'Data & AI' | 'Cloud & DevOps' | 'Mobile & QA' | 'Product & Management';
  description: string;
  primarySkills: string[];
  categoryDistribution: Record<string, number>; // Weights totaling 100
  boilerplateLang: 'javascript' | 'typescript' | 'python' | 'java' | 'sql' | 'go' | 'cpp';
}

export const ROLE_PROFILES: Record<string, RoleProfile> = {
  'Software Engineer': {
    id: 'Software Engineer',
    name: 'Software Engineer (Generalist)',
    domain: 'Fullstack',
    description: 'Balanced technical interview covering algorithms, system design, coding, and CS fundamentals.',
    primarySkills: ['Data Structures', 'Algorithms', 'System Design', 'Clean Code', 'Databases', 'Git'],
    categoryDistribution: { DSA: 35, CODING: 20, SYSTEM_DESIGN: 15, DATABASES: 10, OPERATING_SYSTEMS: 10, BEHAVIORAL: 10 },
    boilerplateLang: 'typescript'
  },
  'Frontend Developer': {
    id: 'Frontend Developer',
    name: 'Frontend Developer (React / TS / Web Perf)',
    domain: 'Frontend',
    description: 'Specialized in JavaScript/TypeScript, modern frameworks, DOM reconciliation, state, CSS, and Core Web Vitals.',
    primarySkills: ['JavaScript (ES6+)', 'TypeScript', 'React', 'Virtual DOM', 'CSS Architecture', 'State Management', 'Web Performance', 'REST/GraphQL'],
    categoryDistribution: { CODING: 30, SOFTWARE_ENGINEERING: 20, SYSTEM_DESIGN: 20, COMPUTER_NETWORKS: 15, BEHAVIORAL: 15 },
    boilerplateLang: 'typescript'
  },
  'Backend Developer': {
    id: 'Backend Developer',
    name: 'Backend Developer (APIs / DBs / Concurrency)',
    domain: 'Backend',
    description: 'Specialized in server-side architecture, high-throughput APIs, database tuning, caching, and concurrency.',
    primarySkills: ['Node.js', 'Python', 'Go', 'PostgreSQL', 'Redis', 'Kafka', 'Microservices', 'REST & gRPC', 'Concurrency'],
    categoryDistribution: { SYSTEM_DESIGN: 30, DATABASES: 25, CODING: 20, OPERATING_SYSTEMS: 15, BEHAVIORAL: 10 },
    boilerplateLang: 'javascript'
  },
  'Full Stack Developer': {
    id: 'Full Stack Developer',
    name: 'Full Stack Developer (Next.js / Node / SQL)',
    domain: 'Fullstack',
    description: 'End-to-end web engineering from responsive UI components to distributed backend microservices and databases.',
    primarySkills: ['React', 'Next.js', 'Node.js', 'TypeScript', 'PostgreSQL', 'Redis', 'Docker', 'API Design'],
    categoryDistribution: { CODING: 25, SYSTEM_DESIGN: 20, DATABASES: 20, SOFTWARE_ENGINEERING: 20, BEHAVIORAL: 15 },
    boilerplateLang: 'typescript'
  },
  'Python Developer': {
    id: 'Python Developer',
    name: 'Python Developer (FastAPI / Django / Concurrency)',
    domain: 'Backend',
    description: 'Deep Python internals (GIL, async/await, generators, memory management), web frameworks, and backend systems.',
    primarySkills: ['Python 3', 'FastAPI', 'Django', 'Asyncio & Multiprocessing', 'PostgreSQL', 'Redis', 'Docker'],
    categoryDistribution: { CODING: 30, DATABASES: 25, SYSTEM_DESIGN: 20, OPERATING_SYSTEMS: 15, BEHAVIORAL: 10 },
    boilerplateLang: 'python'
  },
  'Java Developer': {
    id: 'Java Developer',
    name: 'Java Developer (Spring Boot / JVM / Multithreading)',
    domain: 'Backend',
    description: 'JVM internals, garbage collection, multithreading, Spring Boot microservices, and enterprise architecture.',
    primarySkills: ['Java 17+', 'Spring Boot', 'JVM Memory Tuning', 'Multithreading & Locks', 'PostgreSQL', 'Kafka', 'Design Patterns'],
    categoryDistribution: { OOP_DESIGN: 25, SYSTEM_DESIGN: 25, DATABASES: 20, DSA: 20, BEHAVIORAL: 10 },
    boilerplateLang: 'java'
  },
  'JavaScript Developer': {
    id: 'JavaScript Developer',
    name: 'JavaScript Developer (ESNext / Event Loop / V8)',
    domain: 'Frontend',
    description: 'Deep JavaScript engine mechanics (Event Loop, V8, Prototypes, Closures, Async/Await) and modern JS programming.',
    primarySkills: ['JavaScript ESNext', 'Event Loop & Microtasks', 'Async Programming', 'DOM API', 'Node.js Internals', 'Clean Code'],
    categoryDistribution: { CODING: 35, COMPUTER_NETWORKS: 20, SOFTWARE_ENGINEERING: 20, DSA: 15, BEHAVIORAL: 10 },
    boilerplateLang: 'javascript'
  },
  'React Developer': {
    id: 'React Developer',
    name: 'React Developer (Hooks / Fiber / Architecture)',
    domain: 'Frontend',
    description: 'Advanced React patterns (Fiber, Concurrent Mode, Suspense, Custom Hooks, Zustand, SSR/RSC) and performance tuning.',
    primarySkills: ['React 18/19', 'Fiber Architecture', 'Custom Hooks', 'State Management (Zustand/Redux)', 'Next.js RSC', 'Core Web Vitals'],
    categoryDistribution: { CODING: 35, SOFTWARE_ENGINEERING: 25, SYSTEM_DESIGN: 20, BEHAVIORAL: 20 },
    boilerplateLang: 'typescript'
  },
  'Node.js Developer': {
    id: 'Node.js Developer',
    name: 'Node.js Developer (Libuv / Streams / Microservices)',
    domain: 'Backend',
    description: 'Node.js runtime, Libuv event loop, streams, clustering, Worker Threads, and high-concurrency API microservices.',
    primarySkills: ['Node.js', 'Libuv & Event Loop', 'Streams & Buffers', 'Worker Threads', 'Express / Fastify', 'Redis', 'MongoDB'],
    categoryDistribution: { CODING: 25, SYSTEM_DESIGN: 25, DATABASES: 20, OPERATING_SYSTEMS: 20, BEHAVIORAL: 10 },
    boilerplateLang: 'javascript'
  },
  'Data Analyst': {
    id: 'Data Analyst',
    name: 'Data Analyst (SQL / BI / Statistical Insights)',
    domain: 'Data & AI',
    description: 'Advanced SQL queries, window functions, statistical analysis, KPI dashboards, and business data storytelling.',
    primarySkills: ['Advanced SQL', 'Window Functions', 'Python / Pandas', 'Data Modeling', 'A/B Testing', 'Business Metrics'],
    categoryDistribution: { DATABASES: 40, CODING: 20, INTRODUCTION: 15, BEHAVIORAL: 25 },
    boilerplateLang: 'sql'
  },
  'Data Scientist': {
    id: 'Data Scientist',
    name: 'Data Scientist (ML Modeling / Statistics / Python)',
    domain: 'Data & AI',
    description: 'Statistical modeling, hypothesis testing, predictive algorithms, feature engineering, and production ML evaluation.',
    primarySkills: ['Python', 'Scikit-Learn', 'Statistics & Probability', 'Feature Engineering', 'A/B Experimentation', 'SQL'],
    categoryDistribution: { AI_ML: 40, CODING: 25, DATABASES: 20, BEHAVIORAL: 15 },
    boilerplateLang: 'python'
  },
  'Machine Learning Engineer': {
    id: 'Machine Learning Engineer',
    name: 'Machine Learning Engineer (PyTorch / MLOps / Scale)',
    domain: 'Data & AI',
    description: 'Deep learning architectures, PyTorch/TensorFlow, model training at scale, distributed inference, and MLOps pipelines.',
    primarySkills: ['PyTorch', 'Model Optimization (Quantization/Pruning)', 'MLOps', 'Distributed Training', 'Python', 'Docker & GPU CUDA'],
    categoryDistribution: { AI_ML: 40, SYSTEM_DESIGN: 25, CODING: 20, BEHAVIORAL: 15 },
    boilerplateLang: 'python'
  },
  'AI Engineer': {
    id: 'AI Engineer',
    name: 'AI Engineer (LLMs / RAG / Agents / Vector DBs)',
    domain: 'Data & AI',
    description: 'Applied Generative AI, LLM fine-tuning, advanced RAG architectures, multi-agent systems, embeddings, and prompt systems.',
    primarySkills: ['LLMs & Transformers', 'RAG Pipelines', 'Vector Databases (Pinecone/Milvus)', 'LangChain / LlamaIndex', 'Python', 'AI Cost/Latency Optimization'],
    categoryDistribution: { AI_ML: 45, SYSTEM_DESIGN: 25, CODING: 15, BEHAVIORAL: 15 },
    boilerplateLang: 'python'
  },
  'DevOps Engineer': {
    id: 'DevOps Engineer',
    name: 'DevOps Engineer (Kubernetes / CI-CD / IaC)',
    domain: 'Cloud & DevOps',
    description: 'Infrastructure as Code, container orchestration with Kubernetes, continuous delivery pipelines, and cloud reliability.',
    primarySkills: ['Kubernetes', 'Docker', 'Terraform', 'CI/CD Pipelines', 'Linux Shell', 'AWS/GCP', 'Helm'],
    categoryDistribution: { SOFTWARE_ENGINEERING: 40, SYSTEM_DESIGN: 25, OPERATING_SYSTEMS: 20, BEHAVIORAL: 15 },
    boilerplateLang: 'javascript'
  },
  'Cloud Engineer': {
    id: 'Cloud Engineer',
    name: 'Cloud Engineer (AWS / GCP / Cloud Architecture)',
    domain: 'Cloud & DevOps',
    description: 'Multi-region cloud infrastructure, networking VPCs, IAM security, serverless compute, and cost-effective scaling.',
    primarySkills: ['AWS / GCP / Azure', 'VPC Networking & Security', 'IAM & Cloud Security', 'Serverless', 'Terraform', 'Cost Optimization'],
    categoryDistribution: { SYSTEM_DESIGN: 35, SOFTWARE_ENGINEERING: 30, COMPUTER_NETWORKS: 20, BEHAVIORAL: 15 },
    boilerplateLang: 'javascript'
  },
  'Cybersecurity Engineer': {
    id: 'Cybersecurity Engineer',
    name: 'Cybersecurity Engineer (AppSec / Cryptography / Auth)',
    domain: 'Systems',
    description: 'Application security, penetration testing, cryptographic protocols, OAuth/OIDC, network perimeter defense, and compliance.',
    primarySkills: ['OWASP Top 10', 'OAuth 2.0 / OIDC', 'Cryptography (AES/RSA/TLS)', 'Penetration Testing', 'Network Security', 'Zero Trust'],
    categoryDistribution: { COMPUTER_NETWORKS: 30, SOFTWARE_ENGINEERING: 25, OPERATING_SYSTEMS: 25, BEHAVIORAL: 20 },
    boilerplateLang: 'python'
  },
  'QA Engineer': {
    id: 'QA Engineer',
    name: 'QA Engineer (Testing Strategies / Quality Assurance)',
    domain: 'Mobile & QA',
    description: 'Test planning, edge-case analysis, regression testing, bug reporting, and quality assurance lifecycles.',
    primarySkills: ['Test Case Authoring', 'Boundary Value Analysis', 'Regression Testing', 'Bug Triaging', 'API Testing (Postman)', 'Agile QA'],
    categoryDistribution: { SOFTWARE_ENGINEERING: 45, CODING: 25, INTRODUCTION: 15, BEHAVIORAL: 15 },
    boilerplateLang: 'javascript'
  },
  'Automation Tester': {
    id: 'Automation Tester',
    name: 'Automation Tester (Playwright / Cypress / Selenium)',
    domain: 'Mobile & QA',
    description: 'End-to-End test automation frameworks, CI test execution, parallel testing, performance testing, and API automation.',
    primarySkills: ['Playwright', 'Cypress / Selenium', 'TypeScript / Python', 'API Automation', 'CI Test Runners', 'Load Testing (k6)'],
    categoryDistribution: { CODING: 35, SOFTWARE_ENGINEERING: 35, COMPUTER_NETWORKS: 15, BEHAVIORAL: 15 },
    boilerplateLang: 'typescript'
  },
  'Mobile Developer': {
    id: 'Mobile Developer',
    name: 'Mobile Developer (React Native / Flutter / Cross-Platform)',
    domain: 'Mobile & QA',
    description: 'Cross-platform mobile engineering, native bridge communication, offline storage, memory profiling, and smooth UI animations.',
    primarySkills: ['React Native / Flutter', 'Mobile State Management', 'Native Bridges', 'Offline Caching & SQLite', 'App Store Deployment', 'Mobile Perf'],
    categoryDistribution: { CODING: 35, SYSTEM_DESIGN: 25, SOFTWARE_ENGINEERING: 25, BEHAVIORAL: 15 },
    boilerplateLang: 'typescript'
  },
  'Android Developer': {
    id: 'Android Developer',
    name: 'Android Developer (Kotlin / Jetpack / Coroutines)',
    domain: 'Mobile & QA',
    description: 'Native Android architecture, Kotlin coroutines, Jetpack Compose, Room database, lifecycle management, and memory leaks.',
    primarySkills: ['Kotlin', 'Jetpack Compose', 'Coroutines & Flow', 'Android Architecture (MVVM/MVI)', 'Room SQLite', 'Dagger Hilt'],
    categoryDistribution: { CODING: 35, OOP_DESIGN: 25, SYSTEM_DESIGN: 20, BEHAVIORAL: 20 },
    boilerplateLang: 'java'
  },
  'iOS Developer': {
    id: 'iOS Developer',
    name: 'iOS Developer (Swift / SwiftUI / Memory ARC)',
    domain: 'Mobile & QA',
    description: 'Native iOS engineering, Swift concurrency (async/await, Actors), SwiftUI/UIKit, CoreData, and ARC memory management.',
    primarySkills: ['Swift', 'SwiftUI & Combine', 'Actors & Concurrency', 'ARC Memory Management', 'CoreData / Realm', 'App Performance'],
    categoryDistribution: { CODING: 35, OOP_DESIGN: 25, SYSTEM_DESIGN: 20, BEHAVIORAL: 20 },
    boilerplateLang: 'typescript'
  },
  'Data Engineer': {
    id: 'Data Engineer',
    name: 'Data Engineer (Spark / Kafka / ETL / Data Warehousing)',
    domain: 'Data & AI',
    description: 'Large-scale distributed data pipelines, batch & streaming ETL, Apache Spark, Kafka, Snowflake/BigQuery, and data lakehouses.',
    primarySkills: ['Apache Spark', 'Kafka Streaming', 'SQL & Data Modeling', 'Airflow / Dagster', 'Snowflake / BigQuery', 'Python / Scala'],
    categoryDistribution: { DATABASES: 35, SYSTEM_DESIGN: 30, CODING: 20, BEHAVIORAL: 15 },
    boilerplateLang: 'python'
  },
  'Database Engineer': {
    id: 'Database Engineer',
    name: 'Database Engineer (DBA / Clustering / Query Engine Tuning)',
    domain: 'Systems',
    description: 'Database engine internals, clustering, automated failover, replication lag mitigation, high-performance indexing, and backup recovery.',
    primarySkills: ['PostgreSQL / MySQL Internals', 'Query Execution Tuning', 'High Availability & Replication', 'Storage Engine Architecture', 'Disaster Recovery'],
    categoryDistribution: { DATABASES: 45, OPERATING_SYSTEMS: 25, SYSTEM_DESIGN: 20, BEHAVIORAL: 10 },
    boilerplateLang: 'sql'
  },
  'Product Manager': {
    id: 'Product Manager',
    name: 'Technical Product Manager (TPM / Product Strategy)',
    domain: 'Product & Management',
    description: 'Technical product strategy, system tradeoffs, metric definition, user journey optimization, and cross-engineering stakeholder alignment.',
    primarySkills: ['Product Strategy', 'System Tradeoff Analysis', 'A/B Testing & Metrics', 'Technical Roadmap Planning', 'STAR Behavioral', 'Execution'],
    categoryDistribution: { BEHAVIORAL: 40, SYSTEM_DESIGN: 30, INTRODUCTION: 20, SOFTWARE_ENGINEERING: 10 },
    boilerplateLang: 'javascript'
  },
  'Technical Program Manager': {
    id: 'Technical Program Manager',
    name: 'Technical Program Manager (TPM / Cross-Org Delivery)',
    domain: 'Product & Management',
    description: 'Cross-functional engineering program execution, dependency management, critical path scheduling, and risk mitigation.',
    primarySkills: ['Cross-Functional Execution', 'Risk Mitigation', 'Architecture Tradeoff Communication', 'Dependency Management', 'STAR Leadership'],
    categoryDistribution: { BEHAVIORAL: 45, SYSTEM_DESIGN: 25, SOFTWARE_ENGINEERING: 20, INTRODUCTION: 10 },
    boilerplateLang: 'javascript'
  }
};

// Configurable Company Interview Styles
export interface CompanyStyleConfig {
  id: string;
  name: string;
  badge: string;
  description: string;
  interviewPhilosophy: string;
  primaryEmphasis: string[];
  followUpStyle: string;
  rubricPillars: string[];
}

export const COMPANY_STYLES: Record<string, CompanyStyleConfig> = {
  GOOGLE: {
    id: 'GOOGLE',
    name: 'Google-Style Interview',
    badge: 'Algorithms & Rigorous Scale',
    description: 'Strong problem solving, algorithms, data structures, complexity analysis, ambiguous requirements, and distributed system scale.',
    interviewPhilosophy: 'Assess how candidates think through ambiguity, write clean code without boilerplate crutches, and analyze asymptotic efficiency.',
    primaryEmphasis: ['Algorithmic Rigor', 'Complexity (Time/Space)', 'Follow-Up Constraints', 'Ambiguous Problem Solving', 'Scale Reasoning'],
    followUpStyle: 'Probes edge cases, increases scale by 1000x, asks to optimize memory bounds to O(1).',
    rubricPillars: ['Analytical Skills', 'Coding Correctness', 'Systematic Complexity Analysis', 'Engineering Judgment']
  },
  MICROSOFT: {
    id: 'MICROSOFT',
    name: 'Microsoft-Style Interview',
    badge: 'Code Quality & Deep Knowledge',
    description: 'Balanced problem solving, coding correctness, unit testing & edge cases, competency questions, and clear engineering reasoning.',
    interviewPhilosophy: 'Values solid software craftsmanship, clean edge case handling, ability to explain solutions clearly, and technical agility.',
    primaryEmphasis: ['Coding Correctness', 'Edge Cases & Defensive Checks', 'Testing Strategy', 'Clear Communication', 'Agile Design'],
    followUpStyle: 'Asks candidate to write edge-case unit tests, verify pointer nullability, and explain refactoring decisions.',
    rubricPillars: ['Code Correctness', 'Testing & Verification', 'Communication & Collaboration', 'Technical Breadth']
  },
  AMAZON: {
    id: 'AMAZON',
    name: 'Amazon-Style Interview',
    badge: 'Leadership Principles & Distributed Systems',
    description: 'DSA, high-throughput distributed systems, object-oriented design, databases, and deep STAR-format behavioral evaluation.',
    interviewPhilosophy: 'Focuses heavily on Leadership Principles (Customer Obsession, Ownership, Bias for Action, Dive Deep) alongside robust system design.',
    primaryEmphasis: ['Leadership Principles (STAR)', 'Distributed Architecture', 'OOP & Low-Level Design', 'Database Consistency', 'Ownership'],
    followUpStyle: 'Drills deep into exact candidate actions, asks "What was the quantitative trade-off?" and tests failure recovery.',
    rubricPillars: ['Ownership & Leadership', 'System Scalability', 'Customer Impact', 'Technical Competence']
  },
  META: {
    id: 'META',
    name: 'Meta-Style Interview',
    badge: 'Speed & Practical Algorithms',
    description: 'Fast problem solving, data structures, rapid coding, product engineering architecture, and behavioral collaboration.',
    interviewPhilosophy: 'Rewards fast and accurate problem solving, ability to iterate quickly, and product-focused system design decisions.',
    primaryEmphasis: ['Speed & Accuracy', 'Data Structures & Algorithms', 'Product Architecture', 'Trade-off Pragmatism', 'Fast Execution'],
    followUpStyle: 'Moves quickly through multiple questions or asks candidate to immediately pivot to a higher scale variation.',
    rubricPillars: ['Execution Velocity', 'Algorithmic Mastery', 'Product Architecture', 'Communication Clarity']
  },
  STARTUP: {
    id: 'STARTUP',
    name: 'High-Growth Startup Style',
    badge: 'Practical Shipping & Full-Stack Autonomy',
    description: 'Practical coding, live debugging, REST/GraphQL APIs, database queries, Git, deployment, and autonomous problem solving.',
    interviewPhilosophy: 'Seeks pragmatic builders who write production-ready code quickly, understand real developer workflows, and take extreme ownership.',
    primaryEmphasis: ['Hands-On Coding & Debugging', 'APIs & Modern Frameworks', 'Database Query Tuning', 'Pragmatic Tradeoffs', 'Speed of Shipping'],
    followUpStyle: 'Asks "How would you deploy this today?", introduces production bug scenarios, and evaluates pragmatic trade-offs.',
    rubricPillars: ['Pragmatic Execution', 'Debugging Skills', 'Full-Stack Depth', 'Ownership & Autonomy']
  },
  BENGALURU_TECH: {
    id: 'BENGALURU_TECH',
    name: 'Bengaluru Tech Unicorn (Flipkart / Swiggy / Razorpay)',
    badge: 'High-Throughput Distributed Microservices',
    description: 'Extreme scale, Redis distributed locks, Kafka event streaming, idempotency keys, Geohashes, Saga transactions, and microservices.',
    interviewPhilosophy: 'Simulates intense high-scale Indian tech product interviews tackling millions of concurrent orders, payments, and events.',
    primaryEmphasis: ['Redis Atomic Locks', 'Kafka Event Streaming', 'Payment Idempotency', 'Spatial Search (Geohash)', 'Saga Distributed Transactions'],
    followUpStyle: 'Simulates flash sale concurrency (100k requests/second hitting payment database) and asks how to prevent double spending.',
    rubricPillars: ['High-Concurrency Architecture', 'Data Consistency', 'Idempotency', 'Distributed Failover']
  },
  CUSTOM: {
    id: 'CUSTOM',
    name: 'Custom Company Simulation',
    badge: 'Tailored Competency Framework',
    description: 'Configurable interview simulation adapted to candidate selected target company and job description requirements.',
    interviewPhilosophy: 'Combines general tech interview excellence with specific domain requirements.',
    primaryEmphasis: ['Role Relevance', 'Core Fundamentals', 'Problem Solving', 'Behavioral STAR'],
    followUpStyle: 'Adapts dynamically to the candidate responses.',
    rubricPillars: ['Core Competence', 'Communication', 'Problem Solving', 'Culture Fit']
  }
};

// Interview Session Modes
export interface SessionModeConfig {
  id: string;
  name: string;
  durationMinutes: number;
  questionCount: number;
  description: string;
  recommendedBreakdown: string;
}

export const SESSION_MODES: Record<string, SessionModeConfig> = {
  QUICK_SCREEN: {
    id: 'QUICK_SCREEN',
    name: 'Quick Screen (10–15 Mins)',
    durationMinutes: 15,
    questionCount: 3,
    description: 'Rapid technical recruiter / phone screening round to test core fundamentals and communication.',
    recommendedBreakdown: '1 Introduction + 2 Core Technical Fundamentals'
  },
  TECHNICAL: {
    id: 'TECHNICAL',
    name: 'Technical Round (30–45 Mins)',
    durationMinutes: 40,
    questionCount: 5,
    description: 'Standard technical interview evaluating algorithms, coding, problem solving, and architecture.',
    recommendedBreakdown: '1 Warm-up + 2 Coding/DSA + 1 Architecture/DB + 1 Trade-off'
  },
  FULL_INTERVIEW: {
    id: 'FULL_INTERVIEW',
    name: 'Full Loop Interview (45–60 Mins)',
    durationMinutes: 60,
    questionCount: 8,
    description: 'Comprehensive FAANG-grade interview simulating a complete on-site interview loop.',
    recommendedBreakdown: '10% Intro/Resume + 35% Coding/DSA + 15% CS Fundamentals + 15% System Design + 15% Deep Dive + 10% Behavioral'
  },
  HARDCORE: {
    id: 'HARDCORE',
    name: 'Hardcore Staff/Lead Simulation (60–90 Mins)',
    durationMinutes: 80,
    questionCount: 10,
    description: 'Intense senior/staff level interview with high ambiguity, deep follow-ups, and extreme scale constraints.',
    recommendedBreakdown: '10 Rigorous multi-stage problems spanning extreme distributed scale, concurrency, and architecture.'
  }
};

// Interviewer Personalities
export interface InterviewerPersonality {
  id: string;
  name: string;
  title: string;
  tone: string;
  avatarBg: string;
  avatarColor: string;
  avatarEmoji: string;
  description: string;
  interruptionBehavior: string;
}

export const INTERVIEWER_PERSONALITIES: Record<string, InterviewerPersonality> = {
  'Friendly': {
    id: 'Friendly',
    name: 'Alex Rivera',
    title: 'Senior Engineering Peer',
    tone: 'Encouraging, supportive, and conversational while maintaining high technical rigor.',
    avatarBg: 'rgba(16, 185, 129, 0.1)',
    avatarColor: 'hsl(var(--accent-emerald))',
    avatarEmoji: '😊',
    description: 'Provides gentle nudges if you get stuck, encourages collaborative brainstorming, and asks thoughtful follow-ups.',
    interruptionBehavior: 'Patiently waits for full responses before asking clarifying guidance questions.'
  },
  'Professional': {
    id: 'Professional',
    name: 'Jordan Vance',
    title: 'Principal Software Engineer',
    tone: 'Neutral, objective, structured, and focused on clear engineering specifications.',
    avatarBg: 'rgba(59, 130, 246, 0.1)',
    avatarColor: 'hsl(var(--accent-blue))',
    avatarEmoji: '💼',
    description: 'Evaluates systematic thinking, modular code design, complexity bounds, and clear communication.',
    interruptionBehavior: 'Interjects with targeted follow-ups when ambiguity or missing edge cases are detected.'
  },
  'Strict': {
    id: 'Strict',
    name: 'Sarah Chen',
    title: 'Staff Tech Lead (Strict Griller)',
    tone: 'Direct, sharp, no-nonsense, and rigorous. Challenges vague claims immediately.',
    avatarBg: 'rgba(244, 63, 94, 0.1)',
    avatarColor: 'hsl(var(--accent-rose))',
    avatarEmoji: '🧐',
    description: 'Will not let hand-wavy or vague answers pass. Probes the "Why?", asks for exact Big-O complexity, and tests edge cases.',
    interruptionBehavior: 'Interrupts shallow or memorized answers to test true conceptual understanding.'
  },
  'Senior': {
    id: 'Senior',
    name: 'David Okafor',
    title: 'Senior Distributed Systems Lead',
    tone: 'Analytical, pragmatic, and focused on production reliability and engineering trade-offs.',
    avatarBg: 'rgba(139, 92, 246, 0.1)',
    avatarColor: 'hsl(var(--accent-primary))',
    avatarEmoji: '💻',
    description: 'Focuses on concurrency, database locking, failover scenarios, and real-world system bottlenecks.',
    interruptionBehavior: 'Asks "What happens when node X crashes or network partitions occur?"'
  },
  'Staff': {
    id: 'Staff',
    name: 'Dr. Elena Rostova',
    title: 'Staff Architect & Fellow',
    tone: 'Deeply architectural, visionary, and focused on long-term maintainability and extreme scale.',
    avatarBg: 'rgba(6, 182, 212, 0.1)',
    avatarColor: 'hsl(var(--accent-secondary))',
    avatarEmoji: '🚀',
    description: 'Probes cross-domain trade-offs, CAP theorem boundaries, high-throughput pipelines, and team design decisions.',
    interruptionBehavior: 'Challenges assumptions and asks for alternative paradigm comparisons.'
  },
  'HiringManager': {
    id: 'HiringManager',
    name: 'Marcus Sterling',
    title: 'Director of Engineering',
    tone: 'Strategic, holistic, leadership-focused, assessing technical leadership and team alignment.',
    avatarBg: 'rgba(245, 158, 11, 0.1)',
    avatarColor: 'hsl(var(--accent-amber))',
    avatarEmoji: '👔',
    description: 'Evaluates how you handle disagreements, prioritize roadmap debt, lead technical migrations, and mentor peers.',
    interruptionBehavior: 'Drills into individual contribution vs team contribution using the STAR framework.'
  },
  'Recruiter': {
    id: 'Recruiter',
    name: 'Chloe Zhang',
    title: 'Lead Technical Talent Partner',
    tone: 'Warm, fast-paced, calibrating role alignment, core skills, and past trajectory.',
    avatarBg: 'rgba(168, 85, 247, 0.1)',
    avatarColor: '#c084fc',
    avatarEmoji: '🎯',
    description: 'Validates resume claims, compensation alignment, primary technical tools, and communication style.',
    interruptionBehavior: 'Keeps candidate focused on concise answers within target time limits.'
  }
};

// 6 Core Professional Interview Modes
export type InterviewTrackMode = 
  | 'TECHNICAL'
  | 'CODING'
  | 'HR_BEHAVIORAL'
  | 'SYSTEM_DESIGN'
  | 'FULL_MOCK'
  | 'RESUME_BASED';

export interface InterviewTrackConfig {
  id: InterviewTrackMode;
  name: string;
  tagline: string;
  description: string;
  iconName: string;
  color: string;
  defaultMode: 'VOICE' | 'CODING';
  topics: string[];
  questionStrategy: string;
  sampleQuestions: string[];
}

export const INTERVIEW_TRACK_MODES: Record<InterviewTrackMode, InterviewTrackConfig> = {
  TECHNICAL: {
    id: 'TECHNICAL',
    name: 'Technical Interview',
    tagline: 'Core CS Fundamentals & Engineering Stack',
    description: 'Rigorous technical probing across DSA, languages, frameworks, databases, operating systems, and computer networks.',
    iconName: 'Terminal',
    color: '#06b6d4',
    defaultMode: 'VOICE',
    topics: [
      'DSA', 'Java', 'Python', 'JavaScript', 'React',
      'SQL', 'OOP', 'DBMS', 'Operating Systems', 'Computer Networks'
    ],
    questionStrategy: 'Deep theoretical and implementation fundamentals, syntax internals, database engines, query optimization, concurrency, and protocols.',
    sampleQuestions: [
      'How does Virtual DOM reconciliation and Fiber slice rendering work in React?',
      'Explain B-Tree indexing in PostgreSQL and how index scans differ from sequential table scans.',
      'What happens during a TCP three-way handshake and how does TLS 1.3 optimize round trips?'
    ]
  },
  CODING: {
    id: 'CODING',
    name: 'Coding Interview',
    tagline: 'Data Structures, Algorithms & Sandbox Editor',
    description: 'Hands-on programming problems with interactive code editor, test case execution, edge-case validation, and Big-O complexity analysis.',
    iconName: 'Code',
    color: '#10b981',
    defaultMode: 'CODING',
    topics: [
      'Arrays & Strings', 'Hash Maps', 'Two Pointers & Sliding Window',
      'Trees & Graphs', 'Dynamic Programming', 'Test Cases & Edge Cases', 'Big-O Complexity'
    ],
    questionStrategy: 'Algorithmic problem solving inside interactive code editor with runnable test cases and Big-O complexity evaluation.',
    sampleQuestions: [
      'Implement an optimal algorithm to find the longest substring without repeating characters in O(N) time.',
      'Serialize and deserialize a binary tree with boundary edge-case handling.',
      'Design a Least Recently Used (LRU) Cache with O(1) get and put operations.'
    ]
  },
  HR_BEHAVIORAL: {
    id: 'HR_BEHAVIORAL',
    name: 'HR / Behavioral Interview',
    tagline: 'STAR Framework, Culture Fit & Leadership',
    description: 'Structured behavioral assessment evaluating communication, team conflict resolution, failure retrospectives, ownership, and career goals.',
    iconName: 'Users',
    color: '#f59e0b',
    defaultMode: 'VOICE',
    topics: [
      'Tell Me About Yourself', 'Strengths & Weaknesses', 'Team Conflicts',
      'Handling Failure', 'Technical Leadership', 'Flagship Projects', 'Career Goals'
    ],
    questionStrategy: 'STAR methodology (Situation, Task, Action, Result) evaluating situational leadership, culture fit, collaboration, and ownership.',
    sampleQuestions: [
      'Tell me about a time you had a strong technical disagreement with a colleague or lead. How did you resolve it?',
      'Describe a critical production bug or outage caused by your code. How did you handle the situation and post-mortem?',
      'Walk me through a situation where you had to deliver a critical project under ambiguous requirements and tight deadlines.'
    ]
  },
  SYSTEM_DESIGN: {
    id: 'SYSTEM_DESIGN',
    name: 'System Design Interview',
    tagline: 'Distributed Architecture, Scalability & Storage',
    description: 'Architecting high-scale distributed systems covering requirements, capacity estimation, databases, APIs, caching, load balancing, and failover.',
    iconName: 'Layers',
    color: '#8b5cf6',
    defaultMode: 'VOICE',
    topics: [
      'Requirements & Capacity Estimation', 'High-Level Architecture', 'Database & Storage Models',
      'APIs (REST/gRPC/GraphQL)', 'Caching & In-Memory Stores', 'Scalability & Sharding',
      'Load Balancing & Gateways', 'Fault Tolerance & Resilience'
    ],
    questionStrategy: 'Progressive architectural evolution from single host to distributed multi-region scale handling millions of requests with trade-off analysis.',
    sampleQuestions: [
      'Design a globally distributed URL shortener (like Bit.ly) handling 500 million links and 100k reads/sec.',
      'Architect a real-time messaging system like WhatsApp or Slack with message ordering and offline delivery.',
      'How would you prevent a Cache Stampede when high-traffic Redis keys expire simultaneously during a flash sale?'
    ]
  },
  FULL_MOCK: {
    id: 'FULL_MOCK',
    name: 'Full Mock Interview',
    tagline: 'Comprehensive End-to-End Simulation',
    description: 'Full FAANG/Unicorn loop simulation seamlessly blending candidate introduction, technical core, coding challenge, system design, and behavioral questions.',
    iconName: 'Award',
    color: '#ec4899',
    defaultMode: 'VOICE',
    topics: [
      'Candidate Background', 'Technical Fundamentals', 'Algorithmic Problem',
      'System Architecture', 'STAR Behavioral'
    ],
    questionStrategy: 'Full on-site loop simulation seamlessly mixing technical fundamentals, algorithmic coding, architectural scaling, and behavioral leadership.',
    sampleQuestions: [
      'Introduction & Flagship Project Architecture walkthrough.',
      'Algorithmic data structure design & complexity analysis.',
      'System scaling and database partitioning scenario.',
      'STAR behavioral question on cross-functional engineering conflict.'
    ]
  },
  RESUME_BASED: {
    id: 'RESUME_BASED',
    name: 'Resume-Based Interview',
    tagline: 'Deep Dive into Candidate Projects & Stack',
    description: 'Direct, focused verification of your actual projects, claimed tech stack, architectural tradeoffs, and quantifiable achievements without generic fluff.',
    iconName: 'FileText',
    color: '#3b82f6',
    defaultMode: 'VOICE',
    topics: [
      'Flagship Projects Breakdown', 'Technology Stack Rationale', 'Individual Contribution',
      'Testing & CI/CD Pipeline', 'Production Roadblocks', 'Quantifiable Impact'
    ],
    questionStrategy: 'Direct verification and probing of candidate actual resume items, claimed technologies, and production projects without inventing candidate experience.',
    sampleQuestions: [
      'In your flagship project, what architectural tradeoffs drove your decision to choose this specific database?',
      'Walk me through the hardest technical bottleneck you personally debugged and solved in your recent role.',
      'How did you structure unit and integration tests to ensure reliable deployments in that project?'
    ]
  }
};

