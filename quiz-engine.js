// Topic-Based Quiz Engine
// Uses live Gemini API ONLY when the user configures a Gemini API key.
// Otherwise uses a clearly labeled topic-matched fallback question bank (never pretends static bank output is live AI).

const QUESTION_BANK = [
  {
    keywords: ["differential equation", "ode", "pde", "laplace", "maths", "math", "calculus"],
    questions: [
      {
        q: "What is the order of the differential equation (d^2y/dx^2) + 3(dy/dx)^4 + y = 0?",
        options: ["Order 1", "Order 2", "Order 4", "Order 6"],
        answerIndex: 1,
        explanation: "The order of a differential equation is determined by the highest-order derivative present, which is d^2y/dx^2 (order 2).",
      },
      {
        q: "Which method is best suited to solve a first-order linear differential equation dy/dx + P(x)y = Q(x)?",
        options: ["Integrating Factor e^(∫P(x)dx)", "Newton-Raphson Iteration", "Simpson's 1/3 Rule", "Gauss-Jordan Elimination"],
        answerIndex: 0,
        explanation: "Multiplying both sides by the integrating factor μ(x) = e^(∫P(x)dx) turns the left side into d/dx[μ(x)y].",
      },
      {
        q: "A differential equation is called homogeneous (linear with constant coefficients) when:",
        options: [
          "The right-hand forcing term g(x) equals 0",
          "All coefficients are negative",
          "It has no initial conditions",
          "The degree is greater than 2",
        ],
        answerIndex: 0,
        explanation: "A linear ODE a·y'' + b·y' + c·y = g(x) is homogeneous when g(x) = 0.",
      },
      {
        q: "For y'' - 5y' + 6y = 0, what are the roots of the characteristic equation r^2 - 5r + 6 = 0?",
        options: ["r = 1, 6", "r = -2, -3", "r = 2, 3", "r = 5, 6"],
        answerIndex: 2,
        explanation: "Factoring r^2 - 5r + 6 = (r - 2)(r - 3) = 0 yields roots r = 2 and r = 3.",
      },
      {
        q: "An exact differential equation M(x,y)dx + N(x,y)dy = 0 satisfies which condition?",
        options: ["∂M/∂x = ∂N/∂y", "∂M/∂y = ∂N/∂x", "M + N = 1", "M · N = 0"],
        answerIndex: 1,
        explanation: "By Clairaut's theorem on mixed partials, M dx + N dy = 0 is exact when ∂M/∂y = ∂N/∂x.",
      },
    ],
  },
  {
    keywords: ["data structure", "algorithm", "tree", "graph", "dsa", "dynamic programming", "sorting"],
    questions: [
      {
        q: "Which traversal of a Binary Search Tree (BST) outputs its keys in sorted ascending order?",
        options: ["Preorder Traversal", "Inorder Traversal", "Postorder Traversal", "Level-order Traversal"],
        answerIndex: 1,
        explanation: "Inorder traversal visits Left → Root → Right, producing keys in sorted ascending order for a valid BST.",
      },
      {
        q: "Which graph traversal algorithm uses a Queue and guarantees shortest path in unweighted graphs?",
        options: ["Depth-First Search (DFS)", "Breadth-First Search (BFS)", "Prim's Algorithm", "Topological Sort"],
        answerIndex: 1,
        explanation: "BFS explores vertices level by level using a FIFO queue, finding minimum-edge paths in unweighted graphs.",
      },
      {
        q: "What is the worst-case time complexity of binary search on a sorted array of n elements?",
        options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
        answerIndex: 1,
        explanation: "Binary search halves the remaining search interval on every comparison, taking O(log n) steps.",
      },
      {
        q: "Which property is required for a problem to be solved effectively using Dynamic Programming?",
        options: [
          "Overlapping subproblems and optimal substructure",
          "Disjoint subproblems with no reuse",
          "Strictly cyclic dependencies",
          "Constant-size input only",
        ],
        answerIndex: 0,
        explanation: "DP caches solutions to overlapping subproblems and builds the global optimum from optimal sub-solutions.",
      },
      {
        q: "What is the average-case time complexity of Merge Sort?",
        options: ["O(n)", "O(n log n)", "O(n^2)", "O(log n)"],
        answerIndex: 1,
        explanation: "Merge Sort divides the array in log n levels and merges in O(n) per level, yielding O(n log n).",
      },
    ],
  },
  {
    keywords: ["operating system", "os", "cpu scheduling", "deadlock", "memory", "paging"],
    questions: [
      {
        q: "Which CPU scheduling algorithm minimizes average waiting time for a given set of processes?",
        options: ["First-Come, First-Served (FCFS)", "Shortest Job First (SJF)", "Round Robin", "Priority Aging"],
        answerIndex: 1,
        explanation: "SJF (and preemptive SRTF) is provably optimal for minimizing average waiting time when burst times are known.",
      },
      {
        q: "Which of the following is NOT one of the four Coffman conditions for a deadlock?",
        options: ["Mutual Exclusion", "Hold and Wait", "Preemption Allowed", "Circular Wait"],
        answerIndex: 2,
        explanation: "Deadlock requires *No Preemption*, along with Mutual Exclusion, Hold and Wait, and Circular Wait.",
      },
      {
        q: "What problem occurs when a system spends more time paging than executing instructions?",
        options: ["Spooling", "Thrashing", "Fragmentation", "Deadlock"],
        answerIndex: 1,
        explanation: "Thrashing occurs when working sets exceed physical frames, causing constant page faults.",
      },
      {
        q: "In Round Robin scheduling, what happens if the time quantum becomes very large?",
        options: [
          "It behaves like FCFS",
          "It behaves like SJF",
          "Starvation increases",
          "Context switches become infinite",
        ],
        answerIndex: 0,
        explanation: "If the time quantum exceeds all CPU bursts, processes finish in arrival order just like FCFS.",
      },
      {
        q: "Which algorithm is used to avoid deadlocks by checking whether a resource allocation leaves the system in a safe state?",
        options: ["Banker's Algorithm", "Bellman-Ford Algorithm", "LRU Replacement", "Peterson's Solution"],
        answerIndex: 0,
        explanation: "Dijkstra's Banker's Algorithm simulates allocation to verify a safe execution sequence exists.",
      },
    ],
  },
  {
    keywords: ["database", "dbms", "sql", "normalization", "transaction", "acid", "joins"],
    questions: [
      {
        q: "A relation is in Third Normal Form (3NF) if it is in 2NF and has:",
        options: [
          "No transitive dependencies of non-prime attributes on candidate keys",
          "Only one column",
          "No foreign keys",
          "Duplicate primary keys allowed",
        ],
        answerIndex: 0,
        explanation: "3NF eliminates transitive functional dependencies from non-prime attributes.",
      },
      {
        q: "In ACID properties of database transactions, what does 'I' stand for?",
        options: ["Indexing", "Isolation", "Integrity", "Inheritance"],
        answerIndex: 1,
        explanation: "ACID stands for Atomicity, Consistency, Isolation, and Durability.",
      },
      {
        q: "Which SQL JOIN returns all rows from the left table and matched rows from the right table?",
        options: ["INNER JOIN", "LEFT JOIN", "CROSS JOIN", "SELF JOIN"],
        answerIndex: 1,
        explanation: "LEFT (OUTER) JOIN keeps every row from the left table, filling NULL where no right match exists.",
      },
      {
        q: "Which SQL clause is used to filter aggregated groups created by GROUP BY?",
        options: ["WHERE", "HAVING", "ORDER BY", "DISTINCT"],
        answerIndex: 1,
        explanation: "WHERE filters individual rows before grouping, whereas HAVING filters groups after aggregation.",
      },
      {
        q: "What is a candidate key in a relational table?",
        options: [
          "Any column that allows NULL values",
          "A minimal superkey that uniquely identifies each tuple",
          "A key referencing another table's column",
          "An index created on non-unique text",
        ],
        answerIndex: 1,
        explanation: "A candidate key uniquely identifies rows without any redundant attributes.",
      },
    ],
  },
  {
    keywords: ["network", "tcp", "ip", "routing", "osi", "http", "dns"],
    questions: [
      {
        q: "Which layer of the OSI model is responsible for logical addressing (IP) and packet routing?",
        options: ["Data Link Layer", "Network Layer", "Transport Layer", "Session Layer"],
        answerIndex: 1,
        explanation: "Layer 3 (Network Layer) handles IP addressing and routing across networks.",
      },
      {
        q: "Which transport protocol is connection-oriented and guarantees reliable, ordered delivery?",
        options: ["UDP", "TCP", "ICMP", "ARP"],
        answerIndex: 1,
        explanation: "TCP uses a three-way handshake, sequence numbers, and acknowledgments for reliable delivery.",
      },
      {
        q: "What does DNS primarily translate?",
        options: [
          "MAC addresses to IP addresses",
          "Human-readable domain names to IP addresses",
          "HTTP requests to SQL queries",
          "Private IPs to port numbers",
        ],
        answerIndex: 1,
        explanation: "Domain Name System (DNS) resolves hostnames like example.com into IP addresses.",
      },
      {
        q: "Which port number is the default for HTTPS traffic?",
        options: ["21", "53", "80", "443"],
        answerIndex: 3,
        explanation: "HTTPS uses port 443 by default (whereas plain HTTP uses port 80).",
      },
      {
        q: "In a TCP three-way handshake, what is the correct sequence of flags?",
        options: ["SYN → SYN-ACK → ACK", "ACK → SYN → FIN", "FIN → ACK → SYN", "SYN → FIN → ACK"],
        answerIndex: 0,
        explanation: "Client sends SYN, server replies with SYN-ACK, and client confirms with ACK.",
      },
    ],
  },
  {
    keywords: ["physics", "mechanics", "optics", "electromagnetism", "thermodynamics", "quantum"],
    questions: [
      {
        q: "According to Newton's Second Law, net force on a constant-mass object equals:",
        options: ["Mass divided by acceleration", "Mass multiplied by acceleration", "Velocity squared", "Momentum divided by time squared"],
        answerIndex: 1,
        explanation: "Newton's Second Law states F = m · a for constant mass.",
      },
      {
        q: "What is the SI unit of electrical resistance?",
        options: ["Volt", "Ampere", "Ohm", "Watt"],
        answerIndex: 2,
        explanation: "Resistance is measured in Ohms (Ω = V / A).",
      },
      {
        q: "The First Law of Thermodynamics is a statement of conservation of:",
        options: ["Momentum", "Charge", "Energy", "Entropy"],
        answerIndex: 2,
        explanation: "ΔU = Q - W expresses conservation of energy in thermodynamic systems.",
      },
      {
        q: "Which phenomenon demonstrates the wave nature of light when passing through a narrow slit?",
        options: ["Photoelectric effect", "Diffraction", "Compton scattering", "Pair production"],
        answerIndex: 1,
        explanation: "Diffraction and interference are characteristic wave behaviors of light.",
      },
      {
        q: "What happens to gravitational force between two point masses if the distance between them doubles?",
        options: ["It doubles", "It halves", "It becomes one-fourth", "It stays constant"],
        answerIndex: 2,
        explanation: "By the inverse-square law F ∝ 1/r^2, doubling r reduces F by a factor of 4.",
      },
    ],
  },
  {
    keywords: ["chemistry", "organic", "periodic", "bond", "reaction", "acid", "mole"],
    questions: [
      {
        q: "What is the pH of a neutral aqueous solution at 25°C?",
        options: ["0", "5", "7", "14"],
        answerIndex: 2,
        explanation: "At 25°C, pure water has [H+] = 10^-7 M, giving pH = 7.",
      },
      {
        q: "Which type of chemical bond involves the sharing of electron pairs between atoms?",
        options: ["Ionic bond", "Covalent bond", "Metallic bond", "Hydrogen bond"],
        answerIndex: 1,
        explanation: "Covalent bonds form when atoms share valence electron pairs.",
      },
      {
        q: "Avogadro's number represents approximately how many particles in one mole?",
        options: ["6.022 × 10^23", "3.14 × 10^8", "1.602 × 10^-19", "9.81 × 10^2"],
        answerIndex: 0,
        explanation: "One mole contains 6.022 × 10^23 elementary entities.",
      },
      {
        q: "In a redox reaction, oxidation corresponds to:",
        options: ["Gain of electrons", "Loss of electrons", "Gain of protons", "Decrease in oxidation state"],
        answerIndex: 1,
        explanation: "OIL RIG: Oxidation Is Loss of electrons; Reduction Is Gain.",
      },
      {
        q: "Which functional group characterizes alcohols?",
        options: ["-COOH", "-OH", "-NH2", "-CHO"],
        answerIndex: 1,
        explanation: "Alcohols contain a hydroxyl (-OH) functional group bonded to carbon.",
      },
    ],
  },
];

function buildContextualFallbackQuestions(subjectName, topicName) {
  const subj = subjectName || "Study Subject";
  const topic = topicName || subj;

  return [
    {
      q: `When studying "${topic}" in ${subj}, which active-recall technique improves long-term retention most?`,
      options: [
        "Re-reading the same notes silently without testing yourself",
        "Solving practice problems and explaining key concepts from memory",
        "Copying definitions word-for-word without examples",
        "Skipping review until the night before the exam",
      ],
      answerIndex: 1,
      explanation: `Active recall and problem-solving on "${topic}" builds retrieval pathways far better than passive re-reading.`,
    },
    {
      q: `What should be verified first before attempting advanced problems in "${topic}" (${subj})?`,
      options: [
        "Core definitions, formulas, and boundary assumptions",
        "Only the final numerical answers in the textbook",
        "Memorizing page numbers of the syllabus",
        "Skipping foundational examples",
      ],
      answerIndex: 0,
      explanation: `Mastering core definitions and assumptions in "${topic}" prevents conceptual errors on complex questions.`,
    },
    {
      q: `If you make a mistake on a "${topic}" practice question, what is the best next step?`,
      options: [
        "Ignore it and move to an unrelated subject",
        "Identify which step failed, write a short error note, and re-solve a similar problem",
        "Delete the topic from your timetable",
        "Only memorize that single question's option letter",
      ],
      answerIndex: 1,
      explanation: `Analyzing the exact misconception in "${topic}" turns mistakes into high-value exam preparation.`,
    },
    {
      q: `How should "${topic}" be scheduled for spaced repetition after today's ${subj} session?`,
      options: [
        "Review briefly after 1 day, 3 days, and 7 days",
        "Never review it again once completed",
        "Study it continuously for 10 hours with no breaks",
        "Review only after the exam finishes",
      ],
      answerIndex: 0,
      explanation: "Spaced repetition intervals (1, 3, 7 days) counteract the forgetting curve efficiently.",
    },
    {
      q: `Which artifact best confirms mastery of "${topic}" in ${subj} after a study block?`,
      options: [
        "A neat cover page for your notebook",
        "Solving unseen timed questions accurately without looking at solutions",
        "Highlighting every sentence in the chapter",
        "Watching a lecture at 2x speed without notes",
      ],
      answerIndex: 1,
      explanation: `Independently solving unseen problems on "${topic}" verifies true conceptual understanding.`,
    },
  ];
}

function findFallbackQuestions(subjectName, topicName) {
  const haystack = `${subjectName || ""} ${topicName || ""}`.toLowerCase();
  const matched = QUESTION_BANK.find((bucket) =>
    bucket.keywords.some((kw) => haystack.includes(kw))
  );
  if (matched) {
    return matched.questions;
  }
  return buildContextualFallbackQuestions(subjectName, topicName);
}

async function generateWithGeminiApi(apiKey, subjectName, topicName) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
    apiKey.trim()
  )}`;
  const prompt = `Create exactly 5 multiple-choice questions for a college/school student who just finished studying:
Subject: "${subjectName}"
Topic: "${topicName}"

Return ONLY valid JSON array of 5 objects with this exact schema:
[
  {
    "q": "Question text",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "answerIndex": 0,
    "explanation": "Brief 1-sentence explanation"
  }
]`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json" },
    }),
  });

  if (!response.ok) {
    throw new Error(`Gemini API HTTP ${response.status}`);
  }

  const data = await response.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  const parsed = JSON.parse(rawText);
  if (!Array.isArray(parsed) || parsed.length < 5) {
    throw new Error("Unexpected Gemini quiz format");
  }

  return parsed.slice(0, 5).map((item) => ({
    q: String(item.q || ""),
    options: Array.isArray(item.options) && item.options.length === 4 ? item.options.map(String) : ["A", "B", "C", "D"],
    answerIndex: Number.isInteger(item.answerIndex) ? item.answerIndex : 0,
    explanation: String(item.explanation || ""),
  }));
}

export async function generateTopicQuiz({ subjectName, topicName, geminiApiKey = "" }) {
  const cleanSubject = String(subjectName || "General Study").trim();
  const cleanTopic = String(topicName || cleanSubject).trim();

  if (geminiApiKey && geminiApiKey.trim().length > 12) {
    try {
      const questions = await generateWithGeminiApi(geminiApiKey, cleanSubject, cleanTopic);
      return {
        sourceLabel: "Live Gemini AI",
        isLiveAi: true,
        questions,
      };
    } catch {
      // Fall back cleanly to the offline question bank and label honestly
    }
  }

  return {
    sourceLabel: "Topic-Matched Fallback Question Bank",
    isLiveAi: false,
    questions: findFallbackQuestions(cleanSubject, cleanTopic),
  };
}
