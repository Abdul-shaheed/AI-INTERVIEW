import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, BookOpen, Shuffle, Filter, CheckCircle2, ChevronRight, 
  Code, Database, Cpu, Network, Layout, UserCheck, Terminal, 
  Sparkles, ArrowLeft, Eye, Award, ExternalLink, HelpCircle
} from 'lucide-react';

export type QuestionCategory = 
  | 'DSA'
  | 'Java'
  | 'Python'
  | 'JavaScript'
  | 'React'
  | 'SQL'
  | 'DBMS'
  | 'OS'
  | 'CN'
  | 'System Design'
  | 'HR';

export type QuestionDifficulty = 'Easy' | 'Medium' | 'Hard';

export interface QuestionBankItem {
  id: string;
  category: QuestionCategory;
  difficulty: QuestionDifficulty;
  title: string;
  question: string;
  keyConcepts: string[];
  companies?: string[];
  modelAnswer: string;
  codeSnippet?: {
    lang: string;
    code: string;
  };
  complexity?: {
    time: string;
    space: string;
  };
}

export const QUESTION_BANK_DATA: QuestionBankItem[] = [
  // --- DSA ---
  {
    id: 'dsa-1',
    category: 'DSA',
    difficulty: 'Easy',
    title: 'Two Sum with Hash Map',
    question: 'Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target. Can you do it in O(N) time complexity?',
    keyConcepts: ['Hash Map lookup', 'One-pass traversal', 'Complement indexing'],
    companies: ['Google', 'Amazon', 'Meta'],
    modelAnswer: 'Use a hash map to store the value as key and its index as value. As we iterate through nums, calculate complement = target - nums[i]. If complement is already in the map, return [map[complement], i]. Otherwise insert nums[i] with index i. This provides optimal O(N) time and O(N) space.',
    codeSnippet: {
      lang: 'typescript',
      code: `function twoSum(nums: number[], target: number): number[] {
  const map = new Map<number, number>();
  for (let i = 0; i < nums.length; i++) {
    const comp = target - nums[i];
    if (map.has(comp)) {
      return [map.get(comp)!, i];
    }
    map.set(nums[i], i);
  }
  return [];
}`
    },
    complexity: { time: 'O(N)', space: 'O(N)' }
  },
  {
    id: 'dsa-2',
    category: 'DSA',
    difficulty: 'Medium',
    title: 'LRU Cache Design',
    question: 'Design a data structure that follows the constraints of a Least Recently Used (LRU) cache with get(key) and put(key, value) in O(1) average time complexity.',
    keyConcepts: ['Doubly Linked List', 'Hash Map', 'O(1) Eviction', 'Head/Tail Sentinel Nodes'],
    companies: ['Amazon', 'Google', 'Microsoft', 'Bloomberg'],
    modelAnswer: 'Combine a Doubly Linked List with a Hash Map. The Hash Map stores key -> Node references for O(1) lookup. The Doubly Linked List maintains access ordering where the most recently accessed node is moved right after the head dummy node, and the least recently used node stays right before the tail dummy node. On cache capacity overflow, remove tail.prev in O(1).',
    complexity: { time: 'O(1) Get / O(1) Put', space: 'O(Capacity)' }
  },
  {
    id: 'dsa-3',
    category: 'DSA',
    difficulty: 'Hard',
    title: 'Trapping Rain Water',
    question: 'Given n non-negative integers representing an elevation map where the width of each bar is 1, compute how much water it can trap after raining.',
    keyConcepts: ['Two Pointers', 'Dynamic Programming', 'Monotonic Stack', 'Prefix Max'],
    companies: ['Google', 'Meta', 'Amazon', 'Apple'],
    modelAnswer: 'Optimal solution uses Two Pointers (left, right) with leftMax and rightMax tracking. If height[left] < height[right], water trapped at left is determined by leftMax: if height[left] >= leftMax update leftMax, else add leftMax - height[left]. Advance left pointer. Mirror logic on the right. Runs in single pass O(N) time and O(1) auxiliary space.',
    complexity: { time: 'O(N)', space: 'O(1)' }
  },

  // --- JAVA ---
  {
    id: 'java-1',
    category: 'Java',
    difficulty: 'Easy',
    title: 'HashMap Internal Working & Hash Collisions',
    question: 'How does Java HashMap work internally? How does it resolve hash collisions, and what changed in Java 8?',
    keyConcepts: ['Bucket Array', 'hashCode() & equals() contract', 'LinkedList chaining', 'Red-Black Tree conversion (Treeify threshold: 8)'],
    companies: ['Oracle', 'Amazon', 'Morgan Stanley'],
    modelAnswer: 'Java HashMap is backed by an array of Node<K,V> buckets. When put(K, V) is invoked, hash(K) determines bucket index = (n - 1) & hash. Collisions are handled via linked-list chaining. In Java 8, when a bucket exceeds TREEIFY_THRESHOLD (8 entries) and table capacity >= 64, the linked list transitions to a balanced Red-Black Tree (TreeNode), reducing worst-case search complexity from O(N) to O(log N).',
    complexity: { time: 'O(1) average, O(log N) worst-case', space: 'O(N)' }
  },
  {
    id: 'java-2',
    category: 'Java',
    difficulty: 'Medium',
    title: 'Garbage Collection: Generational GC & G1 vs ZGC',
    question: 'Explain the Generational Hypothesis in JVM garbage collection. How does the G1 Garbage Collector partition memory and manage pause times?',
    keyConcepts: ['Young Gen (Eden, S0, S1)', 'Tenured/Old Gen', 'Minor vs Major GC', 'G1 Region-based heap', 'Garbage-First priority'],
    companies: ['Uber', 'Goldman Sachs', 'Netflix'],
    modelAnswer: 'The Weak Generational Hypothesis states most objects die young. JVM divides heap into Young Generation (Eden and Survivor spaces S0/S1) and Old Generation. Surviving objects get promoted after a threshold age. G1 GC divides heap into ~2048 equal-sized regions (1MB to 32MB) dynamically marked Eden, Survivor, or Old. G1 estimates the amount of live data in each region and collects regions with the most garbage first within a target max pause time (Garbage First).',
    complexity: { time: 'Concurrent marking & incremental sweep', space: 'JVM Heap' }
  },
  {
    id: 'java-3',
    category: 'Java',
    difficulty: 'Hard',
    title: 'Java Concurrency: volatile, happens-before & CAS',
    question: 'What is the Java Memory Model (JMM) happens-before guarantee? How does the volatile keyword prevent instruction reordering, and how does AtomicInteger achieve lock-free thread safety?',
    keyConcepts: ['Java Memory Model (JMM)', 'CPU Caches & Memory Barriers', 'Instruction Reordering', 'Compare-And-Swap (CAS)', 'Lock-Free concurrency'],
    companies: ['Citadel', 'Jane Street', 'Google', 'Meta'],
    modelAnswer: 'The happens-before principle guarantees that memory writes by one thread are visibly observed by another thread. The volatile keyword provides two guarantees: 1. Visibility (reads/writes go directly to main memory, bypassing CPU L1/L2 caches). 2. Ordering: prevents compiler and CPU hardware instruction reordering by inserting memory barriers (LoadLoad, LoadStore, StoreStore, StoreLoad). AtomicInteger leverages hardware-level CPU instructions via CAS (Unsafe.compareAndSwapInt) to atomically check if current value equals expected value before swapping, avoiding heavyweight OS kernel context switching.',
    complexity: { time: 'O(1) lock-free atomic primitive', space: 'Atomic word' }
  },

  // --- PYTHON ---
  {
    id: 'python-1',
    category: 'Python',
    difficulty: 'Easy',
    title: 'Python Memory Management & Reference Counting',
    question: 'How does Python manage memory? Explain reference counting and how cyclic references are garbage collected.',
    keyConcepts: ['Reference Counting (PyObject ob_refcnt)', 'Cyclic Garbage Collector', 'Generational GC (Gen 0, 1, 2)', 'gc module'],
    companies: ['Dropbox', 'Reddit', 'Stripe'],
    modelAnswer: 'Python primarily uses Reference Counting. Every object contains an `ob_refcnt` integer tracking active references. When `ob_refcnt` drops to 0, memory is immediately deallocated. To collect self-referential cycles (e.g. node.child.parent = node where ref count never reaches 0), Python employs a cyclic garbage collector using three generational heaps (Generation 0, 1, 2). It tracks container objects using doubly-linked lists and detects unreachable isolated subgraphs by simulating reference decrement.',
    complexity: { time: 'Immediate deallocation + cyclic GC sweeps', space: 'O(Allocated objects)' }
  },
  {
    id: 'python-2',
    category: 'Python',
    difficulty: 'Medium',
    title: 'GIL (Global Interpreter Lock) & Asyncio vs Multiprocessing',
    question: 'What is the Python GIL, why does it exist, and how should a backend engineer choose between asyncio, threading, and multiprocessing for high-throughput services?',
    keyConcepts: ['CPython GIL', 'I/O-Bound vs CPU-Bound', 'Event Loop (asyncio)', 'Process IPC & Forking', 'multiprocessing.Pool'],
    companies: ['Instagram', 'DoorDash', 'Uber'],
    modelAnswer: 'The GIL is a mutex in CPython that prevents multiple native threads from executing Python bytecode simultaneously, ensuring memory safety for CPython\'s non-thread-safe reference counting. For I/O-bound tasks (database queries, network calls), the GIL is released during socket waits; hence `asyncio` (single-thread event loop with cooperative coroutines) or `threading` achieves massive concurrency with minimal overhead. For CPU-bound tasks (data crunching, ML transforms), use `multiprocessing` or native C/Rust extensions (numpy, polars) to bypass the GIL across multiple cores.',
    complexity: { time: 'Event Loop O(1) tick dispatch', space: 'Process heap isolation' }
  },
  {
    id: 'python-3',
    category: 'Python',
    difficulty: 'Hard',
    title: 'Metaclasses, Descriptors & Python Execution Internals',
    question: 'What are Python descriptors (__get__, __set__, __delete__)? How are they used internally in @property, method binding, and ORMs like SQLAlchemy?',
    keyConcepts: ['Descriptor Protocol', 'Attribute lookup priority (__getattribute__)', 'Data vs Non-data descriptors', 'type vs object metaclass'],
    companies: ['Google', 'Meta', 'Databricks'],
    modelAnswer: 'A descriptor is any object defining at least one of `__get__`, `__set__`, or `__delete__`. Python\'s `object.__getattribute__` enforces a strict resolution priority: 1. Data descriptor (defines both __get__ and __set__). 2. Instance `__dict__`. 3. Non-data descriptor (defines only __get__, e.g. functions/methods). 4. Class `__dict__`. Functions in Python are non-data descriptors: accessing `obj.method` calls `func.__get__(obj, type(obj))`, which returns a `MethodType` object with `self` bound as the first argument.',
    complexity: { time: 'O(1) MRO dictionary resolution', space: 'Minimal closure pointer' }
  },

  // --- JAVASCRIPT ---
  {
    id: 'js-1',
    category: 'JavaScript',
    difficulty: 'Easy',
    title: 'Event Loop: Microtasks vs Macrotasks',
    question: 'Explain the JavaScript Event Loop execution order. What is the execution sequence between Promise.then, setTimeout, queueMicrotask, and requestAnimationFrame?',
    keyConcepts: ['Call Stack', 'Microtask Queue (Promises, queueMicrotask)', 'Macrotask / Task Queue (setTimeout, setInterval)', 'Rendering pipeline'],
    companies: ['Netflix', 'Meta', 'Atlassian'],
    modelAnswer: 'JavaScript executes synchronous code on the single Call Stack. When the Call Stack empties, the Event Loop processes ALL tasks in the Microtask Queue (Promise.then, MutationObserver, queueMicrotask) until exhaustion, including microtasks queued during execution. Only after all microtasks drain does the engine perform DOM render repaints, and then pick ONE task from the Macrotask Queue (setTimeout, setInterval, setImmediate).',
    codeSnippet: {
      lang: 'javascript',
      code: `console.log('1'); // Sync
setTimeout(() => console.log('2'), 0); // Macrotask
Promise.resolve().then(() => console.log('3')); // Microtask
console.log('4'); // Sync
// Output: 1, 4, 3, 2`
    },
    complexity: { time: 'Deterministic event queue execution', space: 'Heap & Stack memory' }
  },
  {
    id: 'js-2',
    category: 'JavaScript',
    difficulty: 'Medium',
    title: 'Closures, Lexical Scoping & Memory Leaks',
    question: 'How do closures work in JavaScript? When can closures inadvertently cause memory leaks in production applications?',
    keyConcepts: ['Lexical Environment', 'Scope Chain', 'Heap retention', 'Dangling listeners & interval closures'],
    companies: ['Spotify', 'Airbnb', 'Twitter'],
    modelAnswer: 'A closure is the combination of a function bundled together with references to its surrounding lexical environment. Functions maintain an internal [[Environment]] pointer to parent scope variables. A memory leak occurs when an outer scope variable (such as large buffers, DOM nodes, or WebSocket instances) is retained by an inner function that is stored in a long-lived scope (e.g. global window listeners, recurring setInterval callbacks) long after its immediate lifecycle has completed.',
    complexity: { time: 'O(1) lexical pointer traversal', space: 'Retained scope object' }
  },
  {
    id: 'js-3',
    category: 'JavaScript',
    difficulty: 'Hard',
    title: 'V8 Engine Optimization: Hidden Classes & Inline Caching',
    question: 'How does Google V8 compile and optimize JavaScript? What are Hidden Classes (Shapes) and Inline Caching (IC), and how does writing polymorphic code degrade performance?',
    keyConcepts: ['V8 Pipeline (Ignition bytecode + TurboFan compiler)', 'Hidden Classes (Shapes / Maps)', 'Transition Trees', 'Monomorphic vs Polymorphic Inline Cache'],
    companies: ['Google', 'Microsoft', 'Bloomberg'],
    modelAnswer: 'Since JS is dynamically typed, V8 creates synthetic C++ structures called "Hidden Classes" (Shapes) that track property offsets. When properties are initialized in the exact same order, objects share identical hidden class transition paths. Inline Caching (IC) remembers the memory offset for property lookups at call sites. If a function receives objects with identical shapes (Monomorphic), property lookup is a single assembly dereference. If objects have varying shapes (Polymorphic/Megamorphic), TurboFan deoptimizes to dictionary lookup.',
    complexity: { time: 'Monomorphic O(1) direct offset, Polymorphic O(N) lookup', space: 'V8 Hidden Class Map' }
  },

  // --- REACT ---
  {
    id: 'react-1',
    category: 'React',
    difficulty: 'Easy',
    title: 'Virtual DOM, Diffing Algorithm & Keys',
    question: 'How does React Virtual DOM and reconciliation work? Why is using array index as key considered an anti-pattern in dynamic lists?',
    keyConcepts: ['Virtual DOM tree representation', 'Fiber reconciliation heuristic (O(N))', 'Component identity by key', 'Unintended state preservation'],
    companies: ['Meta', 'Uber', 'Airbnb'],
    modelAnswer: 'React maintains a lightweight Virtual DOM tree in memory. On state changes, it generates a new VDOM tree and diffs it with the previous tree using heuristic O(N) rules: 1. Elements of different types produce different trees. 2. Elements with identical `key` props are preserved. When using array index as `key`, if items are sorted, prepended, or filtered, item indices change: React matches elements by index rather than entity identity, causing incorrect component re-use, lost uncontrolled input states, and broken animations.',
    complexity: { time: 'O(N) reconciliation heuristic', space: 'O(Component Tree Depth)' }
  },
  {
    id: 'react-2',
    category: 'React',
    difficulty: 'Medium',
    title: 'React 18 Concurrent Rendering & Transition Priorities',
    question: 'What is Concurrent React? Explain how startTransition, useDeferredValue, and automatic batching improve user responsiveness.',
    keyConcepts: ['Concurrent Mode interruptible rendering', 'Urgent vs Non-Urgent transitions', 'useTransition / startTransition', 'Automatic batching in async callbacks'],
    companies: ['Meta', 'Vercel', 'Stripe'],
    modelAnswer: 'Concurrent React decouples rendering from synchronous thread blocking. React can pause, resume, or discard a render in-progress if higher-priority events (e.g. keystrokes, pointer clicks) arrive. `startTransition` lets developers designate expensive re-renders (filtering large charts, list updates) as low-priority transitions, allowing urgent typing inputs to remain 60FPS responsive. In React 18, all state updates inside promises, timeouts, and native events are automatically batched together.',
    complexity: { time: 'Time-sliced scheduler.postTask()', space: 'Dual-buffer Fiber workInProgress tree' }
  },
  {
    id: 'react-3',
    category: 'React',
    difficulty: 'Hard',
    title: 'React Server Components (RSC) vs Client Components Architecture',
    question: 'How do React Server Components (RSC) fundamentally differ from traditional SSR (Server-Side Rendering)? What is the wire protocol format and how is hydration eliminated?',
    keyConcepts: ['Zero-bundle size on client', 'Direct database/filesystem access', 'RSC wire stream format', 'Hydration vs HTML streaming'],
    companies: ['Vercel', 'Meta', 'Shopify'],
    modelAnswer: 'Traditional SSR generates HTML strings on the server and sends JS bundles to the client, requiring complete Client-side Hydration (attaching event listeners and rebuilding state tree). RSC executes exclusively on the server, producing a compact JSON-like serialized stream of React elements and client component module references. RSC packages never enter the client bundle, reducing bundle size to zero for pure presentation nodes, eliminating hydration costs for static server subtrees while seamlessly streaming client interactive islands.',
    complexity: { time: 'Zero client hydration time for server leaf nodes', space: '0 KB client JS overhead' }
  },

  // --- SQL ---
  {
    id: 'sql-1',
    category: 'SQL',
    difficulty: 'Easy',
    title: 'SQL Indexing & B-Tree vs Hash Index',
    question: 'How do B-Tree indexes accelerate SQL SELECT queries? When should you avoid adding an index on a database column?',
    keyConcepts: ['B-Tree sorted balanced tree', 'Range queries & equality scans', 'Index overhead on INSERT/UPDATE/DELETE', 'Low cardinality columns'],
    companies: ['Oracle', 'Amazon', 'PayPal'],
    modelAnswer: 'B-Tree indexes maintain a balanced multi-way search tree where leaf nodes form a doubly-linked list ordered by column value. This supports O(log N) equality searches and efficient range scans (BETWEEN, >, <). Avoid indexes on: 1. Low cardinality columns (e.g. gender, boolean flags) where query optimizer prefers full table scan. 2. Frequently updated/inserted tables where index maintenance introduces severe write amplification. 3. Tables with very small row counts.',
    complexity: { time: 'O(log N) search & range traversal', space: 'O(Index leaf & interior pages)' }
  },
  {
    id: 'sql-2',
    category: 'SQL',
    difficulty: 'Medium',
    title: 'EXPLAIN ANALYZE, Joins & Query Optimization',
    question: 'How do you interpret EXPLAIN ANALYZE output? Explain the difference between Nested Loop Join, Hash Join, and Merge Join.',
    keyConcepts: ['Sequential Scan vs Index Scan', 'Nested Loop (small inner table)', 'Hash Join (in-memory hash table)', 'Merge Join (pre-sorted inputs)'],
    companies: ['PostgreSQL', 'Snowflake', 'Lyft'],
    modelAnswer: 'EXPLAIN ANALYZE runs the query and displays actual execution time, rows returned, and cost metrics. Join strategies: 1. Nested Loop Join: For each outer row, scans inner table; optimal when outer table is small and inner table has indexed lookup. 2. Hash Join: Builds in-memory hash table of smaller table, then streams larger table checking for matches; optimal for large unsorted datasets. 3. Merge Join: Scans two inputs sorted by join key simultaneously; fastest join algorithm for pre-indexed or sorted sets.',
    complexity: { time: 'Hash Join: O(M + N), Merge Join: O(M + N)', space: 'Hash table memory work_mem' }
  },
  {
    id: 'sql-3',
    category: 'SQL',
    difficulty: 'Hard',
    title: 'ACID Isolation Levels & Phantom Reads',
    question: 'Define the 4 ANSI SQL Transaction Isolation Levels. What are Dirty Reads, Non-Repeatable Reads, and Phantom Reads, and how does MVCC resolve them?',
    keyConcepts: ['Read Uncommitted', 'Read Committed', 'Repeatable Read', 'Serializable', 'MVCC (Multi-Version Concurrency Control)'],
    companies: ['Goldman Sachs', 'Coinbase', 'Stripe'],
    modelAnswer: '1. Read Uncommitted: vulnerable to Dirty Reads (reading uncommitted writes). 2. Read Committed: prevents dirty reads; vulnerable to Non-Repeatable Reads (reading different row values within same transaction). 3. Repeatable Read: prevents non-repeatable reads; ANSI standard allows Phantom Reads (new rows matching filter inserted by another transaction). 4. Serializable: strictest isolation, prevents phantom reads via 2PL (two-phase locking) or SSI (Serializable Snapshot Isolation). Modern engines (PostgreSQL/MySQL InnoDB) implement MVCC: each row stores transaction IDs (xmin/xmax), allowing reads to access snapshot versions without blocking concurrent writes.',
    complexity: { time: 'Non-blocking snapshot reads', space: 'Undo log / dead tuple storage' }
  },

  // --- DBMS ---
  {
    id: 'dbms-1',
    category: 'DBMS',
    difficulty: 'Easy',
    title: 'Normalization (1NF, 2NF, 3NF, BCNF)',
    question: 'Explain the principles of Database Normalization. Why do we normalize databases, and when is intentional denormalization preferred in production?',
    keyConcepts: ['Data redundancy elimination', '1NF (Atomic values)', '2NF (No partial dependencies)', '3NF (No transitive dependencies)', 'Denormalization for read performance'],
    companies: ['Salesforce', 'Adobe', 'Cisco'],
    modelAnswer: 'Normalization organizes relational tables to minimize data redundancy and avoid update/insertion/deletion anomalies. 1NF mandates atomic column values. 2NF satisfies 1NF and removes partial dependencies on composite primary keys. 3NF satisfies 2NF and removes transitive dependencies (non-key columns depending on other non-key columns). In high-throughput read-heavy architectures (analytics, e-commerce catalog), denormalization is intentionally used to pre-compute joins and reduce expensive multi-table query latencies.',
    complexity: { time: 'Reduced write anomalies, faster single-table scans', space: 'Normalized minimal storage' }
  },
  {
    id: 'dbms-2',
    category: 'DBMS',
    difficulty: 'Medium',
    title: 'WAL (Write-Ahead Logging) & Checkpointing',
    question: 'How do databases guarantee durability and atomicity during sudden power failure? Explain Write-Ahead Logging (WAL) and Checkpoints.',
    keyConcepts: ['Write-Ahead Logging (WAL)', 'Append-Only disk writes', 'Dirty buffer pool flush', 'Crash recovery (ARIES algorithm: Analysis, Redo, Undo)'],
    companies: ['Amazon AWS (RDS/Aurora)', 'MongoDB', 'Microsoft'],
    modelAnswer: 'Directly writing random disk pages for every update is too slow. DBMS writes modifications first to an append-only Write-Ahead Log (WAL) on sequential disk before updating in-memory buffer pool pages. A transaction commits only after its WAL entries are flushed to persistent disk (fsync). Checkpoints periodically flush all dirty in-memory pages to table storage and record a checkpoint LSN (Log Sequence Number). On crash restart, the recovery engine reads the checkpoint and replays WAL changes (REDO) and rolls back uncommitted transactions (UNDO).',
    complexity: { time: 'O(1) sequential append log write', space: 'Bounded by checkpoint interval' }
  },
  {
    id: 'dbms-3',
    category: 'DBMS',
    difficulty: 'Hard',
    title: 'Distributed Consensus: Raft vs Paxos in Distributed Databases',
    question: 'How do distributed databases (e.g. CockroachDB, Spanner, YugabyteDB) maintain quorum consistency and partition resilience across replicas?',
    keyConcepts: ['CAP Theorem', 'Raft Consensus (Leader election, Log replication, Safety)', 'Quorum reads/writes (R + W > N)', 'Split-Brain prevention'],
    companies: ['Google Cloud', 'Cockroach Labs', 'HashiCorp'],
    modelAnswer: 'Distributed databases use consensus protocols like Raft to achieve CP guarantees under network partitions. A Raft cluster contains nodes in Leader, Follower, or Candidate states. All client writes route through the Leader, which appends the entry to its log and broadcasts AppendEntries RPCs. When a majority quorum (e.g. 3 of 5 nodes) confirms replication, the entry is committed and applied to the state machine. If network splits occur, the minority partition cannot form a quorum and refuses writes, preventing split-brain data corruption.',
    complexity: { time: 'O(Round-trip network latency)', space: 'Replicated state machine log' }
  },

  // --- OS ---
  {
    id: 'os-1',
    category: 'OS',
    difficulty: 'Easy',
    title: 'Processes vs Threads & Context Switching',
    question: 'What is the fundamental difference between a Process and a Thread? What happens during an operating system Context Switch?',
    keyConcepts: ['Isolated address space vs Shared memory', 'PCB (Process Control Block)', 'TCB (Thread Control Block)', 'TLB invalidation cost'],
    companies: ['Microsoft', 'Intel', 'Apple'],
    modelAnswer: 'A Process is an executing instance of a program with its own isolated virtual address space, file descriptors, and security tokens stored in a Process Control Block (PCB). A Thread is the smallest unit of CPU scheduling residing inside a process, sharing code, heap, and open files, but maintaining its own register set, program counter, and stack. A Process context switch is significantly more expensive than a thread switch because the OS must swap MMU page directory pointers (CR3 register in x86), which flushes the CPU Translation Lookaside Buffer (TLB), triggering costly memory cache misses.',
    complexity: { time: 'Thread switch ~1-2µs, Process switch ~5-10µs', space: 'PCB / TCB structures' }
  },
  {
    id: 'os-2',
    category: 'OS',
    difficulty: 'Medium',
    title: 'Virtual Memory, Paging & Page Faults',
    question: 'How does the OS Virtual Memory manager translate virtual addresses to physical RAM? Explain Page Fault handling step-by-step.',
    keyConcepts: ['Memory Management Unit (MMU)', 'Multi-level Page Tables', 'TLB (Translation Lookaside Buffer)', 'Page Fault Interrupt (Trap 14)', 'Swap disk I/O'],
    companies: ['VMware', 'Google', 'Qualcomm'],
    modelAnswer: 'Virtual memory isolates processes and creates the illusion of contiguous memory. The CPU MMU translates virtual addresses to physical frames using Multi-level Page Tables, cached by the high-speed hardware TLB. When a process accesses a page marked invalid/present-bit=0: 1. MMU triggers a Page Fault hardware interrupt. 2. CPU switches to kernel mode and looks up the VMA (Virtual Memory Area). 3. If access is legal but page is swapped to disk, OS allocates a physical frame and reads page from disk. 4. OS updates the page table entry, restores CPU registers, and re-executes the faulting instruction.',
    complexity: { time: 'TLB hit: <1ns, Page Fault: ~5-10ms (disk I/O)', space: 'Page tables in RAM' }
  },
  {
    id: 'os-3',
    category: 'OS',
    difficulty: 'Hard',
    title: 'Deadlock: Coffman Conditions & Prevention Strategies',
    question: 'What are the 4 Coffman conditions required for a Deadlock? How do modern operating systems and database engines detect and resolve deadlocks?',
    keyConcepts: ['Mutual Exclusion', 'Hold and Wait', 'No Preemption', 'Circular Wait', 'Banker\'s Algorithm', 'Wait-For Graph (Cycle detection)'],
    companies: ['Red Hat', 'Amazon', 'Cisco'],
    modelAnswer: 'A deadlock occurs if and only if all 4 Coffman conditions hold: 1. Mutual Exclusion (resources non-shareable). 2. Hold and Wait (process holds resource while requesting another). 3. No Preemption (resources cannot be forcibly revoked). 4. Circular Wait (chain of processes waiting on next process). Prevention strategies eliminate at least one condition: enforcing global resource ordering breaks Circular Wait; requiring processes to acquire all resources atomically breaks Hold and Wait. Detection strategies use a directed Wait-For Graph (DFS cycle detection) to find circular waits and abort/rollback the lowest-cost transaction.',
    complexity: { time: 'Wait-For Graph cycle detection O(V + E)', space: 'Dependency matrix' }
  },

  // --- CN (Computer Networks) ---
  {
    id: 'cn-1',
    category: 'CN',
    difficulty: 'Easy',
    title: 'TCP 3-Way Handshake & 4-Way Teardown',
    question: 'Explain the TCP 3-Way Handshake connection establishment and the 4-Way Handshake teardown. Why is the TIME_WAIT state essential?',
    keyConcepts: ['SYN, SYN-ACK, ACK', 'Initial Sequence Numbers (ISN)', 'FIN, ACK sequence', 'TIME_WAIT state (2 * MSL)'],
    companies: ['Cloudflare', 'Cisco', 'Amazon'],
    modelAnswer: 'Establishment: 1. Client sends SYN (seq=x). 2. Server responds with SYN-ACK (seq=y, ack=x+1). 3. Client replies with ACK (ack=y+1). Connection is ESTABLISHED. Teardown: 1. Initiator sends FIN. 2. Receiver responds with ACK. 3. Receiver finishes tasks and sends FIN. 4. Initiator replies with ACK. The initiator enters TIME_WAIT for 2 * MSL (Maximum Segment Lifetime, typically 60-120s) to: 1. Ensure the final ACK was received by peer (resending if lost). 2. Allow lingering duplicate packets from the old connection to expire in network before re-using the port.',
    complexity: { time: '1.5 RTT connection handshake', space: 'Socket TCP control block' }
  },
  {
    id: 'cn-2',
    category: 'CN',
    difficulty: 'Medium',
    title: 'HTTPS, TLS 1.3 Handshake & Cipher Suites',
    question: 'How does HTTPS secure web traffic? Walk through the TLS 1.3 handshake and explain how Perfect Forward Secrecy (PFS) protects past conversations.',
    keyConcepts: ['Asymmetric vs Symmetric encryption', 'X.509 Certificate & CA chain', 'Ephemeral Diffie-Hellman (ECDHE)', '1-RTT TLS 1.3 Handshake', 'Perfect Forward Secrecy'],
    companies: ['Cloudflare', 'Google', 'Meta'],
    modelAnswer: 'HTTPS wraps HTTP over TLS. In TLS 1.3: 1. Client sends ClientHello containing supported cipher suites and key share (ECDHE public key). 2. Server responds with ServerHello (its key share), encrypted certificate, and certificate verify signature. 3. Both sides independently derive symmetric master encryption key via Diffie-Hellman mathematics. Handshake finishes in 1-RTT (down from 2-RTT in TLS 1.2). Perfect Forward Secrecy (PFS) ensures session keys are generated from ephemeral keys rather than the server\'s static private key, so compromising the private key in the future cannot decrypt past recorded sessions.',
    complexity: { time: '1-RTT TLS 1.3 handshake', space: 'Symmetric AES-GCM session key' }
  },
  {
    id: 'cn-3',
    category: 'CN',
    difficulty: 'Hard',
    title: 'HTTP/2 vs HTTP/3 (QUIC over UDP)',
    question: 'What is Head-of-Line (HoL) Blocking, and how does HTTP/3 using QUIC over UDP solve TCP-level Head-of-Line blocking seen in HTTP/2?',
    keyConcepts: ['HTTP/1.1 pipelining limitations', 'HTTP/2 multiplexing streams over single TCP connection', 'TCP Head-of-Line blocking on packet loss', 'QUIC independent streams over UDP'],
    companies: ['Fastly', 'Akamai', 'Google', 'YouTube'],
    modelAnswer: 'HTTP/2 introduced binary framing and multiplexed concurrent streams over a single TCP connection. However, if a single TCP packet is dropped in transit, the OS TCP stack pauses delivery of ALL subsequent packets across ALL multiplexed streams until the missing packet is retransmitted—this is TCP Head-of-Line (HoL) blocking. HTTP/3 replaces TCP with QUIC over UDP. In QUIC, each stream is independent: packet loss on Stream A only delays Stream A, while Streams B and C continue uninterrupted. QUIC also combines connection and encryption into 0-RTT handshakes and supports connection migration across changing candidate IPs (e.g. WiFi to 5G).',
    complexity: { time: '0-1 RTT connection, independent stream recovery', space: 'QUIC packet state table' }
  },

  // --- SYSTEM DESIGN ---
  {
    id: 'sd-1',
    category: 'System Design',
    difficulty: 'Easy',
    title: 'Designing a Scalable URL Shortener (TinyURL)',
    question: 'Design a distributed URL shortener service like TinyURL. What is your hashing strategy, database schema, and caching approach for 100M daily writes?',
    keyConcepts: ['Base62 Encoding', 'MD5 / MurmurHash truncation', 'Counter-based range generator (ZooKeeper / Snowflake)', 'Redis LRU Cache', '301 vs 302 Redirects'],
    companies: ['Google', 'Amazon', 'Microsoft', 'Twitter'],
    modelAnswer: '1. Scale: 100M writes/day = ~1,160 writes/sec; 10:1 read ratio = ~11,600 reads/sec. 2. Hashing Strategy: Use Base62 encoding ([a-zA-Z0-9]) on an auto-incrementing 64-bit distributed integer ID (Snowflake/ZooKeeper range ticket server). A 7-character string supports 62^7 = 3.5 trillion URLs. 3. Storage: NoSQL Key-Value (DynamoDB/Cassandra) or PostgreSQL partitioned by hash(id). 4. Caching: Redis cluster caching top 20% URLs (80/20 Pareto principle) with LRU eviction. 5. HTTP Redirect: Return 302 Temporary Redirect to track click analytics, or 301 Permanent Redirect to offload traffic to browser caches.',
    complexity: { time: 'Read: <5ms (Redis), Write: <20ms', space: '500 bytes per URL entry' }
  },
  {
    id: 'sd-2',
    category: 'System Design',
    difficulty: 'Medium',
    title: 'Designing a Distributed Rate Limiter',
    question: 'Design an API Rate Limiter to protect downstream microservices from DDoS and brute-force abuse. Compare Token Bucket, Leaky Bucket, and Sliding Window Log algorithms.',
    keyConcepts: ['Token Bucket vs Sliding Window', 'Redis Sorted Sets (ZADD, ZREMRANGEBYSCORE)', 'Race condition resolution (Lua scripts)', 'Distributed edge deployment'],
    companies: ['Stripe', 'Cloudflare', 'GitHub', 'Uber'],
    modelAnswer: 'Algorithms: 1. Token Bucket: Tokens replenish at fixed rate; supports bursts. 2. Sliding Window Log: Stores request timestamps in Redis Sorted Sets; highly accurate but high memory overhead. 3. Sliding Window Counter: Blends previous window count with current window percentage; optimal low memory and high accuracy. Implementation: Deploy rate limiters at the API Gateway layer using Redis. To prevent race conditions between read-and-decrement steps across concurrent server instances, execute Redis Lua scripts atomically (e.g. EVAL SHA), ensuring strict thread-safe token deduction in single network round trip.',
    complexity: { time: 'O(1) Redis Lua atomic execution', space: 'O(Active API client keys)' }
  },
  {
    id: 'sd-3',
    category: 'System Design',
    difficulty: 'Hard',
    title: 'Designing a Distributed Notification System (WhatsApp / Slack)',
    question: 'Design a high-scale real-time messaging system supporting 1 billion active users, end-to-end encryption, group chats, message ordering, and offline queuing.',
    keyConcepts: ['WebSocket Gateway cluster', 'Consistent Hashing & Connection Managers', 'Kafka Message Broker', 'Cassandra Chat Storage', 'Push Notification Fallback (APNs/FCM)'],
    companies: ['Meta', 'Slack', 'Discord', 'Telegram'],
    modelAnswer: '1. Connection Tier: Stateful WebSocket Gateway cluster maintaining millions of persistent duplex TCP connections. A Session Registry (Redis Cluster) maps userId -> Gateway Server IP. 2. Ingestion & Fanout: When User A sends message, API Gateway validates authorization and publishes to Apache Kafka partitioned by chatId. Message Service consumes from Kafka. 3. Online vs Offline Delivery: If recipient is online, route to their Gateway node via gRPC; if offline, queue message in persistent store (Cassandra optimized for high-volume time-series writes) and trigger push notification via Apple APNs / Google FCM. 4. Group Chat Fanout: For small groups (<500), write fanout to each member\'s inbox; for large channels, use read fanout with global channel sequence offsets.',
    complexity: { time: 'End-to-end delivery <50ms', space: 'Distributed horizontally scalable Cassandra' }
  },

  // --- HR / BEHAVIORAL ---
  {
    id: 'hr-1',
    category: 'HR',
    difficulty: 'Easy',
    title: 'Tell Me About Yourself & Flagship Project',
    question: 'Walk me through your background and discuss your most significant software engineering achievement.',
    keyConcepts: ['Present -> Past -> Future trajectory', 'STAR Framework', 'Quantifiable impact (latency, revenue, users)', 'Technical ownership'],
    companies: ['All Companies'],
    modelAnswer: 'Structure in 3 phases: 1. Present: State your current role, core tech stack, and primary domain focus. 2. Past: Highlight 1-2 career milestones that demonstrated fast learning and technical growth. 3. Flagship Achievement using STAR: Situation (high-concurrency bottleneck or critical business requirement), Task (your exact ownership), Action (architectural decisions, technologies chosen, engineering tradeoffs), Result (quantifiable metrics: "reduced p99 latency from 850ms to 92ms, scaled to 500K daily users, saved $40K/month in AWS egress costs"). Finish with why you are excited for this specific engineering team.',
    complexity: { time: 'Target delivery: 90 - 120 seconds', space: 'Clear, concise verbal delivery' }
  },
  {
    id: 'hr-2',
    category: 'HR',
    difficulty: 'Medium',
    title: 'Handling Technical Disagreements & Conflicts',
    question: 'Describe a time you strongly disagreed with a senior engineer or product manager on a technical architecture decision. How did you handle it?',
    keyConcepts: ['Disagree and Commit', 'Objective benchmarking over opinions', 'Customer & business focus', 'Constructive communication'],
    companies: ['Amazon', 'Google', 'Apple', 'Meta'],
    modelAnswer: 'Framework: 1. Situation: Describe the disagreement clearly without assigning blame (e.g. monolithic database vs microservice event-driven architecture). 2. Action: Rather than arguing abstract opinions, construct a lightweight Proof-of-Concept (PoC) or benchmark stress test with concrete metrics (throughput, developer complexity, deployment risk). 3. Resolution: Present findings objectively in a joint RFC/design review. If the team or senior lead decides on the alternative approach, practice "Disagree and Commit"—fully support the chosen direction with complete ownership and zero passive resistance.',
    complexity: { time: 'Target delivery: 90 - 120 seconds', space: 'High emotional intelligence (EQ)' }
  },
  {
    id: 'hr-3',
    category: 'HR',
    difficulty: 'Hard',
    title: 'Navigating Production Outages & System Failures',
    question: 'Tell me about a major production bug or outage you were responsible for or had to resolve under pressure. What was the post-mortem and learning?',
    keyConcepts: ['Blameless Post-Mortem', 'Mean Time To Recovery (MTTR)', 'Root Cause Analysis (5 Whys)', 'Blast radius mitigation & automated safeguards'],
    companies: ['Netflix', 'Amazon', 'Cloudflare', 'Stripe'],
    modelAnswer: 'Framework: 1. Incident: A deployment caused a memory leak that degraded production payment processing. 2. Immediate Response: Prioritized service restoration over debugging—rolled back the canary deployment immediately to recover customer traffic within 4 minutes. 3. Investigation: Analyzed distributed tracing and heap dumps to identify an unclosed connection pool resource leak in a newly introduced retry loop. 4. Blameless Post-Mortem: Conducted a 5-Whys post-mortem focusing on systemic safety rather than individual error. 5. Permanent Safeguards: Added automated load-test canary stages in CI/CD, enhanced p99 error alerting thresholds, and integrated static linting rules to prevent unclosed pool leaks.',
    complexity: { time: 'Target delivery: 100 - 130 seconds', space: 'Engineering maturity & leadership' }
  }
];

interface QuestionBankProps {
  onBack: () => void;
  onSelectPracticeQuestion?: (question: QuestionBankItem) => void;
}

export default function QuestionBank({ onBack, onSelectPracticeQuestion }: QuestionBankProps) {
  const [selectedCategory, setSelectedCategory] = useState<QuestionCategory | 'ALL'>('ALL');
  const [selectedDifficulty, setSelectedDifficulty] = useState<QuestionDifficulty | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeModalQuestion, setActiveModalQuestion] = useState<QuestionBankItem | null>(null);
  
  // Track practiced questions via localStorage
  const [practicedIds, setPracticedIds] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem('ai_interview_practiced_questions');
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  });

  const categories: QuestionCategory[] = [
    'DSA', 'Java', 'Python', 'JavaScript', 'React', 
    'SQL', 'DBMS', 'OS', 'CN', 'System Design', 'HR'
  ];

  const difficulties: QuestionDifficulty[] = ['Easy', 'Medium', 'Hard'];

  const togglePracticed = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setPracticedIds(prev => {
      const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id];
      try {
        localStorage.setItem('ai_interview_practiced_questions', JSON.stringify(next));
      } catch (err) {}
      return next;
    });
  };

  const filteredQuestions = useMemo(() => {
    return QUESTION_BANK_DATA.filter(item => {
      const matchesCategory = selectedCategory === 'ALL' || item.category === selectedCategory;
      const matchesDifficulty = selectedDifficulty === 'ALL' || item.difficulty === selectedDifficulty;
      const q = searchQuery.toLowerCase();
      const matchesSearch = 
        !searchQuery ||
        item.title.toLowerCase().includes(q) ||
        item.question.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.keyConcepts.some(c => c.toLowerCase().includes(q));

      return matchesCategory && matchesDifficulty && matchesSearch;
    });
  }, [selectedCategory, selectedDifficulty, searchQuery]);

  const handleRandomPractice = () => {
    const pool = filteredQuestions.length > 0 ? filteredQuestions : QUESTION_BANK_DATA;
    const randomIndex = Math.floor(Math.random() * pool.length);
    setActiveModalQuestion(pool[randomIndex]);
  };

  return (
    <div style={styles.container}>
      {/* Top Header */}
      <div style={styles.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <button 
            onClick={onBack}
            className="btn-premium btn-premium-secondary"
            style={{ padding: '8px 14px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <ArrowLeft size={16} /> Back to Dashboard
          </button>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={styles.badge}>PHASE 15 • QUESTION BANK</span>
              <span style={{ fontSize: '0.78rem', color: 'hsl(var(--accent-emerald))', fontWeight: 600 }}>
                {practicedIds.length} of {QUESTION_BANK_DATA.length} Practiced
              </span>
            </div>
            <h1 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'white', margin: '4px 0 0' }}>
              Engineering Question Bank
            </h1>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            onClick={handleRandomPractice}
            className="btn-premium btn-premium-primary"
            style={{ padding: '10px 18px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            <Shuffle size={16} /> Random Practice
          </button>
        </div>
      </div>

      {/* Search and Filter Controls */}
      <div className="glass-panel" style={styles.controlsPanel}>
        {/* Search Bar */}
        <div style={styles.searchWrapper}>
          <Search size={18} color="hsl(var(--text-muted))" style={{ position: 'absolute', left: '14px', top: '13px' }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by topic, concept, algorithm or keyword (e.g., 'B-Tree', 'Closure', 'Two Sum')..."
            style={styles.searchInput}
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery('')}
              style={{ position: 'absolute', right: '14px', top: '12px', background: 'none', border: 'none', color: 'hsl(var(--text-muted))', cursor: 'pointer' }}
            >
              ✕
            </button>
          )}
        </div>

        {/* Categories Bar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.72rem', color: 'hsl(var(--text-muted))', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.04em' }}>
              Practice By Topic ({categories.length} Categories)
            </span>
            <span style={{ fontSize: '0.72rem', color: 'hsl(var(--accent-secondary))' }}>
              Showing {filteredQuestions.length} Questions
            </span>
          </div>

          <div style={styles.categoryScroll}>
            <button
              onClick={() => setSelectedCategory('ALL')}
              style={{
                ...styles.pillButton,
                backgroundColor: selectedCategory === 'ALL' ? 'hsl(var(--accent-primary))' : 'rgba(255, 255, 255, 0.04)',
                color: selectedCategory === 'ALL' ? 'white' : 'hsl(var(--text-muted))',
                borderColor: selectedCategory === 'ALL' ? 'hsl(var(--accent-primary))' : 'rgba(255, 255, 255, 0.08)'
              }}
            >
              All Topics ({QUESTION_BANK_DATA.length})
            </button>

            {categories.map((cat) => {
              const count = QUESTION_BANK_DATA.filter(q => q.category === cat).length;
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  style={{
                    ...styles.pillButton,
                    backgroundColor: isSelected ? 'rgba(6, 182, 212, 0.15)' : 'rgba(255, 255, 255, 0.04)',
                    color: isSelected ? 'hsl(var(--accent-secondary))' : 'hsl(var(--text-muted))',
                    borderColor: isSelected ? 'hsl(var(--accent-secondary))' : 'rgba(255, 255, 255, 0.08)'
                  }}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Difficulties Bar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', borderTop: '1px solid rgba(255,255,255,0.04)', paddingTop: '10px' }}>
          <span style={{ fontSize: '0.72rem', color: 'hsl(var(--text-muted))', textTransform: 'uppercase', fontWeight: 700 }}>
            Difficulty:
          </span>

          <button
            onClick={() => setSelectedDifficulty('ALL')}
            style={{
              ...styles.diffButton,
              backgroundColor: selectedDifficulty === 'ALL' ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
              color: selectedDifficulty === 'ALL' ? 'white' : 'hsl(var(--text-muted))'
            }}
          >
            All Difficulties
          </button>

          {difficulties.map(diff => {
            const isSel = selectedDifficulty === diff;
            const diffColor = diff === 'Easy' ? '#10b981' : diff === 'Medium' ? '#f59e0b' : '#f43f5e';
            return (
              <button
                key={diff}
                onClick={() => setSelectedDifficulty(diff)}
                style={{
                  ...styles.diffButton,
                  backgroundColor: isSel ? `${diffColor}22` : 'transparent',
                  color: isSel ? diffColor : 'hsl(var(--text-muted))',
                  borderColor: isSel ? diffColor : 'transparent'
                }}
              >
                ● {diff}
              </button>
            );
          })}
        </div>
      </div>

      {/* Question Cards Grid */}
      <div style={styles.questionsGrid}>
        {filteredQuestions.length === 0 ? (
          <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', gridColumn: '1 / -1' }}>
            <HelpCircle size={36} color="hsl(var(--text-muted))" style={{ margin: '0 auto 12px' }} />
            <h3 style={{ fontSize: '1.1rem', color: 'white', marginBottom: '6px' }}>No Questions Found</h3>
            <p style={{ color: 'hsl(var(--text-muted))', fontSize: '0.85rem' }}>
              No questions matched your filter or search query. Try choosing "All Topics" or clearing the search text.
            </p>
          </div>
        ) : (
          filteredQuestions.map((item) => {
            const isPracticed = practicedIds.includes(item.id);
            const diffColor = item.difficulty === 'Easy' ? 'hsl(var(--accent-emerald))' : item.difficulty === 'Medium' ? 'hsl(var(--accent-amber))' : 'hsl(var(--accent-rose))';

            return (
              <div 
                key={item.id} 
                className="glass-card" 
                style={{
                  ...styles.questionCard,
                  borderColor: isPracticed ? 'rgba(16, 185, 129, 0.25)' : 'rgba(255, 255, 255, 0.06)'
                }}
                onClick={() => setActiveModalQuestion(item)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <span style={styles.catBadge}>{item.category}</span>
                    <span style={{
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: '6px',
                      backgroundColor: `${diffColor}18`,
                      color: diffColor,
                      border: `1px solid ${diffColor}40`
                    }}>
                      {item.difficulty}
                    </span>
                  </div>

                  <button
                    onClick={(e) => togglePracticed(item.id, e)}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: isPracticed ? 'hsl(var(--accent-emerald))' : 'rgba(255,255,255,0.2)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '0.72rem',
                      padding: '4px'
                    }}
                    title={isPracticed ? "Mark as unpracticed" : "Mark as practiced"}
                  >
                    <CheckCircle2 size={16} />
                    <span style={{ fontSize: '0.68rem' }}>{isPracticed ? 'Practiced' : 'Pending'}</span>
                  </button>
                </div>

                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'white', margin: '10px 0 6px', lineHeight: '1.4' }}>
                  {item.title}
                </h3>

                <p style={{ fontSize: '0.82rem', color: 'hsl(var(--text-muted))', lineHeight: '1.5', margin: '0 0 12px', flex: 1 }}>
                  {item.question.length > 150 ? item.question.slice(0, 150) + '...' : item.question}
                </p>

                {/* Concepts tags */}
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '14px' }}>
                  {item.keyConcepts.slice(0, 3).map((concept, cIdx) => (
                    <span key={cIdx} style={styles.conceptTag}>
                      {concept}
                    </span>
                  ))}
                  {item.keyConcepts.length > 3 && (
                    <span style={{ fontSize: '0.68rem', color: 'hsl(var(--text-muted))', padding: '2px 4px' }}>
                      +{item.keyConcepts.length - 3} more
                    </span>
                  )}
                </div>

                {/* Bottom Row */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(255,255,255,0.04)', paddingTop: '10px', marginTop: 'auto' }}>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    {item.companies?.slice(0, 2).map((comp, compIdx) => (
                      <span key={compIdx} style={{ fontSize: '0.68rem', color: 'rgba(255,255,255,0.4)' }}>
                        {comp}{compIdx === 0 && item.companies && item.companies.length > 1 ? ' •' : ''}
                      </span>
                    ))}
                  </div>

                  <span style={{ fontSize: '0.75rem', color: 'hsl(var(--accent-secondary))', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                    Model Solution <ChevronRight size={13} />
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Model Answer & Practice Modal */}
      {activeModalQuestion && (
        <div style={styles.modalOverlay} onClick={() => setActiveModalQuestion(null)}>
          <div 
            className="glass-panel" 
            style={styles.modalContent} 
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={styles.catBadge}>{activeModalQuestion.category}</span>
                <span style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '6px',
                  backgroundColor: 'rgba(255, 255, 255, 0.05)',
                  color: activeModalQuestion.difficulty === 'Easy' ? '#10b981' : activeModalQuestion.difficulty === 'Medium' ? '#f59e0b' : '#f43f5e'
                }}>
                  {activeModalQuestion.difficulty}
                </span>
                {activeModalQuestion.companies && (
                  <span style={{ fontSize: '0.72rem', color: 'hsl(var(--text-muted))' }}>
                    Asked at: {activeModalQuestion.companies.join(', ')}
                  </span>
                )}
              </div>

              <button 
                onClick={() => setActiveModalQuestion(null)}
                style={{ background: 'none', border: 'none', color: 'hsl(var(--text-muted))', cursor: 'pointer', fontSize: '1.2rem', padding: '4px' }}
              >
                ✕
              </button>
            </div>

            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'white', marginBottom: '8px' }}>
              {activeModalQuestion.title}
            </h2>

            <div style={{ backgroundColor: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.06)', borderRadius: '10px', padding: '14px', marginBottom: '18px' }}>
              <span style={{ fontSize: '0.72rem', color: 'hsl(var(--text-muted))', fontWeight: 700, textTransform: 'uppercase' }}>
                Interview Question Prompt
              </span>
              <p style={{ fontSize: '0.92rem', color: 'white', margin: '6px 0 0', lineHeight: '1.5' }}>
                {activeModalQuestion.question}
              </p>
            </div>

            {/* Expected Core Concepts */}
            <div style={{ marginBottom: '18px' }}>
              <span style={{ fontSize: '0.75rem', color: 'hsl(var(--accent-secondary))', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>
                Expected Core Concepts & Keywords
              </span>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {activeModalQuestion.keyConcepts.map((concept, cIdx) => (
                  <span key={cIdx} style={{ ...styles.conceptTag, padding: '4px 10px', fontSize: '0.78rem' }}>
                    ✓ {concept}
                  </span>
                ))}
              </div>
            </div>

            {/* Model Answer */}
            <div style={{ marginBottom: '18px' }}>
              <span style={{ fontSize: '0.75rem', color: 'hsl(var(--accent-emerald))', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>
                Architectural & Technical Model Answer
              </span>
              <div style={{ backgroundColor: 'rgba(16, 185, 129, 0.04)', border: '1px solid rgba(16, 185, 129, 0.2)', borderRadius: '10px', padding: '14px', fontSize: '0.88rem', color: 'white', lineHeight: '1.6' }}>
                {activeModalQuestion.modelAnswer}
              </div>
            </div>

            {/* Code Snippet if applicable */}
            {activeModalQuestion.codeSnippet && (
              <div style={{ marginBottom: '18px' }}>
                <span style={{ fontSize: '0.75rem', color: 'hsl(var(--accent-secondary))', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>
                  Optimal Implementation Pattern ({activeModalQuestion.codeSnippet.lang})
                </span>
                <pre style={{
                  backgroundColor: '#07090e',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: '10px',
                  padding: '14px',
                  fontFamily: 'Fira Code, monospace',
                  fontSize: '0.8rem',
                  color: '#38bdf8',
                  overflowX: 'auto',
                  lineHeight: '1.45'
                }}>
                  {activeModalQuestion.codeSnippet.code}
                </pre>
              </div>
            )}

            {/* Complexity Badges */}
            {activeModalQuestion.complexity && (
              <div style={{ display: 'flex', gap: '14px', marginBottom: '20px' }}>
                <div style={{ backgroundColor: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.2)', padding: '6px 12px', borderRadius: '8px' }}>
                  <span style={{ fontSize: '0.68rem', color: 'hsl(var(--accent-amber))', textTransform: 'uppercase', display: 'block' }}>Time Complexity</span>
                  <strong style={{ fontSize: '0.82rem', color: 'white' }}>{activeModalQuestion.complexity.time}</strong>
                </div>
                <div style={{ backgroundColor: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.2)', padding: '6px 12px', borderRadius: '8px' }}>
                  <span style={{ fontSize: '0.68rem', color: 'hsl(var(--accent-amber))', textTransform: 'uppercase', display: 'block' }}>Space Complexity</span>
                  <strong style={{ fontSize: '0.82rem', color: 'white' }}>{activeModalQuestion.complexity.space}</strong>
                </div>
              </div>
            )}

            {/* Actions */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '16px' }}>
              <button
                onClick={(e) => togglePracticed(activeModalQuestion.id, e)}
                className="btn-premium btn-premium-secondary"
                style={{
                  padding: '8px 16px',
                  fontSize: '0.82rem',
                  color: practicedIds.includes(activeModalQuestion.id) ? 'hsl(var(--accent-emerald))' : 'white'
                }}
              >
                <CheckCircle2 size={15} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                {practicedIds.includes(activeModalQuestion.id) ? 'Marked as Practiced' : 'Mark as Practiced'}
              </button>

              <button
                onClick={() => setActiveModalQuestion(null)}
                className="btn-premium btn-premium-primary"
                style={{ padding: '8px 20px', fontSize: '0.82rem' }}
              >
                Close & Continue Browsing
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    maxWidth: '1240px',
    margin: '0 auto',
    padding: '30px 20px 80px',
    display: 'flex',
    flexDirection: 'column',
    gap: '24px'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '16px'
  },
  badge: {
    fontSize: '0.68rem',
    fontWeight: 800,
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    padding: '3px 8px',
    borderRadius: '4px',
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    color: 'hsl(var(--accent-primary))',
    border: '1px solid rgba(139, 92, 246, 0.3)'
  },
  controlsPanel: {
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px'
  },
  searchWrapper: {
    position: 'relative',
    width: '100%'
  },
  searchInput: {
    width: '100%',
    padding: '12px 40px 12px 42px',
    borderRadius: '12px',
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    color: 'white',
    fontSize: '0.9rem',
    outline: 'none',
    boxSizing: 'border-box'
  },
  categoryScroll: {
    display: 'flex',
    gap: '8px',
    overflowX: 'auto',
    paddingBottom: '4px'
  },
  pillButton: {
    padding: '6px 14px',
    borderRadius: '8px',
    border: '1px solid transparent',
    fontSize: '0.78rem',
    fontWeight: 600,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'all 0.2s ease'
  },
  diffButton: {
    padding: '4px 10px',
    borderRadius: '6px',
    border: '1px solid transparent',
    fontSize: '0.75rem',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.2s ease'
  },
  questionsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))',
    gap: '16px'
  },
  questionCard: {
    padding: '18px',
    display: 'flex',
    flexDirection: 'column',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    borderRadius: '14px'
  },
  catBadge: {
    fontSize: '0.7rem',
    fontWeight: 700,
    padding: '2px 8px',
    borderRadius: '6px',
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    color: 'hsl(var(--accent-primary))',
    border: '1px solid rgba(139, 92, 246, 0.25)'
  },
  conceptTag: {
    fontSize: '0.7rem',
    color: 'hsl(var(--text-muted))',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    border: '1px solid rgba(255, 255, 255, 0.06)',
    padding: '2px 8px',
    borderRadius: '4px'
  },
  modalOverlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    backdropFilter: 'blur(8px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10000,
    padding: '20px'
  },
  modalContent: {
    maxWidth: '720px',
    width: '100%',
    maxHeight: '90vh',
    overflowY: 'auto',
    padding: '28px',
    borderRadius: '20px',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    boxShadow: '0 25px 60px rgba(0, 0, 0, 0.7)'
  }
};
