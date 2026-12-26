import { assetUrl } from '../utils/assetUrl';

export const PROFILE = {
  name: 'Ayan Salim Shaikh',
  shortName: 'AYAN',
  handle: 'nonutsayan',
  role: 'Computer Engineering Student & Full-Stack Builder',
  tagline:
    'Second-year Computer Engineering student building AI compliance systems, Go in-memory databases, and full-stack web applications.',
  objective:
    'Seeking an entry-level role or internship in software development, technical support, or customer operations to gain hands-on corporate experience, solve user problems effectively, and contribute to a collaborative team.',
  location: 'Mumbai, Maharashtra, India',
  phone: '+91 8976305884',
  email: 'ayanshaikh4542@gmail.com',
  github: 'https://github.com/nonutsayan',
  linkedin: 'https://www.linkedin.com/in/ayan-shaikh-7b53503b3',
  education: {
    degree: 'Bachelor of Engineering (B.E.) in Computer Engineering',
    institution: 'M.H. Saboo Siddik College of Engineering, Mumbai (University of Mumbai)',
    duration: 'September 2025 – Present (Expected Graduation: 2029)',
    year: 'Second Year (S.E.)',
    cgpa: '7.0 / 10',
  },
};

export const PROJECTS = [
  {
    id: 'ciphercore-verify',
    index: '01',
    title: 'CipherCore Verify',
    shortSubtitle: 'AI-Powered Document Authentication & Regulatory Compliance Platform',
    year: '2026',
    status: 'Live Academic Prototype | SIH 2026',
    badge: 'SIH26261 · Team 199022',
    summary:
      'CipherCore Verify is an AI-assisted document authentication and regulatory compliance platform developed for Smart India Hackathon 2026 (Problem Statement: SIH26261). It streamlines institutional AICTE EoA document verification through intelligent processing, forensic analysis, automated validation, and human-in-the-loop review.',
    extendedNote:
      'Features a Three.js 6-sheet APH corpus showcase, RBAC login gate (AICTE Admin & Institute Officer demo accounts), live browser SHA-256 & PDF /ByteRange binary forensics, and pre-rendered Python/ReportLab scrutiny exports.',
    features: [
      'AI-assisted document analysis and information extraction.',
      'OCR-based text recognition via Tesseract OCR.',
      'PDF forensic analysis, ELA diffing, and tampering detection.',
      'SHA-256 document integrity & /ByteRange signature boundary verification.',
      'Automated AICTE regulatory compliance validation.',
      'Evidence-based verification workflows across 6 mandatory EoA documents.',
      'Human-in-the-loop officer review dashboard with RBAC scopes.',
      'Downloadable audit trails and PDF/JSON document verification records.',
    ],
    technologies: [
      'React',
      'Vite',
      'JavaScript',
      'Python',
      'FastAPI',
      'Spring Boot',
      'SQLite',
      'OpenCV',
      'Tesseract OCR',
      'Gemini API',
      'ChromaDB',
      'Three.js',
    ],
    liveUrl: 'https://nonutsayan.github.io/CipherCore-verify/',
    portalUrl: 'https://nonutsayan.github.io/CipherCore-verify/login.html',
    githubUrl: 'https://github.com/nonutsayan/CipherCore-verify',
    image: assetUrl('images/projects/ciphercore-live.png'),
    secondaryImage: assetUrl('images/projects/ciphercore-portal.png'),
    metrics: [
      { label: 'Problem Statement', value: 'SIH26261' },
      { label: 'Verification Flow', value: '7 Stages' },
      { label: 'Browser Forensics', value: 'SHA-256' },
    ],
  },
  {
    id: 'mini-redis',
    index: '02',
    title: 'Mini Redis',
    shortSubtitle: 'Redis-Compatible In-Memory Database Engine Built from Scratch in Go',
    year: '2026',
    status: 'Live on Railway',
    badge: 'Go Systems · 57,173 ops/sec',
    summary:
      'Mini Redis is a systems programming project implementing a Redis-inspired in-memory key-value database engine and Leader–Follower TCP replication cluster from scratch in Go. It explores internal database architecture including concurrent TCP networking, RESP2 wire protocol parsing, O(1) memory eviction, disk durability, and real-time SSE telemetry.',
    extendedNote:
      'Benchmarked at 57,173 ops/sec (0.138 ms p50 on Railway) and 36,741 ops/sec locally with AOF & LRU enabled. Deployed live on Railway with an embedded observability web dashboard (/api/stream SSE), clickable LRU chain visualizer, and ShopFast e-commerce Cache-Aside + Rate-Limiter demo.',
    features: [
      'Custom concurrent TCP server supporting multiple simultaneous client connections.',
      'Full RESP2 & quoted-inline protocol parsing and serialization (compatible with redis-cli).',
      'Thread-safe in-memory key-value storage engine using Go concurrency primitives.',
      'O(1) LRU cache eviction combining a Hash Map and Doubly Linked List.',
      'Dual TTL expiration engine: passive lazy check + active background sweeper.',
      'Crash-safe Append-Only File (AOF) persistence using absolute PXAT/PEXPIREAT timestamps.',
      'Atomic AOF log compaction and storage recovery on startup.',
      'Real-time observability web dashboard powered by Server-Sent Events (SSE).',
      'Built-in multi-client TCP benchmark runner with p50/p95/p99 latency percentiles.',
      'Included Cache-Aside (<1 ms hit vs 140 ms SQL) & Fixed-Window Rate-Limiter domain demo.',
    ],
    technologies: [
      'Go (Golang)',
      'TCP/IP',
      'RESP2',
      'Data Structures',
      'Goroutines',
      'Concurrency',
      'File I/O (AOF)',
      'SSE',
      'Docker / Railway',
      'HTML',
      'CSS',
      'JavaScript',
    ],
    liveUrl: 'https://mini-redis-production.up.railway.app',
    portalUrl: 'https://mini-redis-production.up.railway.app/demo.html',
    githubUrl: 'https://github.com/nonutsayan/mini-redis',
    image: assetUrl('images/projects/mini-redis-live.png'),
    secondaryImage: assetUrl('images/projects/mini-redis-demo.png'),
    metrics: [
      { label: 'Throughput', value: '36,741 ops/s' },
      { label: 'p99 Latency', value: '1.681 ms' },
      { label: 'Eviction', value: 'O(1) LRU' },
    ],
  },
  {
    id: 'cybervault',
    index: '03',
    title: 'CyberVault',
    shortSubtitle: 'Full-Stack Cybersecurity Incident Management & Password Hygiene System',
    year: '2026',
    status: 'Developed Academic Project',
    badge: 'Java Spring Boot + MySQL',
    summary:
      'CyberVault is a full-stack cybersecurity application built to simplify recording, tracking, and resolving security incidents through a centralized command center, paired with a privacy-first browser-side password strength & entropy analyzer.',
    extendedNote:
      'Demonstrates clean REST API communication between a React command dashboard and a Java Spring Boot + JPA + MySQL backend, keeping password evaluation strictly local in the browser.',
    features: [
      'Centralized cybersecurity incident command center with posture metrics.',
      'Full CRUD workflows to create, filter, search, update status, and delete incident records.',
      'RESTful API integration (/api/incidents) backed by Spring Boot controllers & JPA.',
      'Incident severity classification (Critical, High, Medium, Low) and status tracking.',
      'Relational MySQL database schema persistence (cybervault_db).',
      'Browser-local password strength & bit-entropy analyzer with actionable suggestions.',
      'Interactive React multi-view UI (Command Center, Threat Incidents, Password Lab).',
      'Maven-managed Java backend architecture with Docker support.',
    ],
    technologies: [
      'React',
      'Java',
      'Spring Boot',
      'REST APIs',
      'MySQL',
      'JavaScript',
      'Maven',
    ],
    liveUrl: null,
    githubUrl: 'https://github.com/nonutsayan/CyberVault',
    image: assetUrl('images/projects/cybervault-live.png'),
    secondaryImage: null,
    metrics: [
      { label: 'Backend', value: 'Spring Boot' },
      { label: 'Persistence', value: 'MySQL JPA' },
      { label: 'Analyzer', value: 'Local Entropy' },
    ],
  },
  {
    id: 'campus-chemistry',
    index: '04',
    title: 'Campus Chemistry',
    shortSubtitle: 'Interactive Student Engagement & Campus Community Web Application',
    year: '2026',
    status: 'Live on Vercel',
    badge: 'React + Supabase Auth',
    summary:
      'An interactive web application created for student engagement and campus community discovery, allowing college students to set up profiles, share interests, and connect respectfully across campus.',
    extendedNote:
      'Built with React, Vite, and Supabase authentication & profile persistence, deployed live on Vercel.',
    features: [
      'Authenticated campus onboarding with Supabase email/session management.',
      'Customizable student profile cards with course, year of study, bio, and interests.',
      'Discoverability toggle and interactive card-based campus community browsing.',
      'Responsive dark glassmorphic interface deployed on Vercel.',
    ],
    technologies: ['React', 'Vite', 'JavaScript', 'Supabase', 'CSS3'],
    liveUrl: 'https://campus-chemistry.vercel.app',
    githubUrl: 'https://github.com/nonutsayan/campus-chemistry',
    image: assetUrl('images/projects/campus-chemistry-live.png'),
    secondaryImage: null,
    metrics: [
      { label: 'Auth & DB', value: 'Supabase' },
      { label: 'Hosting', value: 'Vercel Live' },
      { label: 'Frontend', value: 'React + Vite' },
    ],
  },
];

// Six panels for the 3D WebGL Curved Ribbon Carousel & Hexagonal Ring
export const RIBBON_SLIDES = [
  {
    id: 'slide-ciphercore',
    projectId: 'ciphercore-verify',
    title: 'CipherCore Verify',
    category: 'AI Compliance · SIH 2026',
    image: assetUrl('images/projects/ciphercore-live.png'),
  },
  {
    id: 'slide-miniredis',
    projectId: 'mini-redis',
    title: 'Mini Redis Engine',
    category: 'Go Systems · 36.7k ops/s',
    image: assetUrl('images/projects/mini-redis-live.png'),
  },
  {
    id: 'slide-cybervault',
    projectId: 'cybervault',
    title: 'CyberVault SOC',
    category: 'Spring Boot · MySQL',
    image: assetUrl('images/projects/cybervault-live.png'),
  },
  {
    id: 'slide-campus',
    projectId: 'campus-chemistry',
    title: 'Campus Chemistry',
    category: 'React · Supabase Live',
    image: assetUrl('images/projects/campus-chemistry-live.png'),
  },
  {
    id: 'slide-cipherportal',
    projectId: 'ciphercore-verify',
    title: 'CipherCore RBAC Portal',
    category: 'Document Forensics Gate',
    image: assetUrl('images/projects/ciphercore-portal.png'),
  },
  {
    id: 'slide-minidemo',
    projectId: 'mini-redis',
    title: 'ShopFast Cache Demo',
    category: 'Cache-Aside & Rate Limit',
    image: assetUrl('images/projects/mini-redis-demo.png'),
  },
];

export const JOURNEY_CHAPTERS = [
  {
    watermark: '2025–29',
    eyebrow: 'EDUCATION & FOUNDATION',
    title: 'WHERE I’VE BEEN',
    role: 'B.E. Computer Engineering',
    org: 'M.H. Saboo Siddik College of Engineering, Mumbai',
    description:
      'Second-year Computer Engineering student (University of Mumbai, CGPA 7.0 / 10) focused on mastering software fundamentals—moving from client interfaces down to TCP wire protocols, relational databases, and applied AI workflows.',
    tags: ['University of Mumbai', 'Second Year (S.E.)', 'CGPA 7.0 / 10', 'Mumbai, India'],
  },
  {
    watermark: 'SYSTEMS',
    eyebrow: 'ENGINEERING DEPTH',
    title: 'FULL STACK & SYSTEMS',
    role: 'Independent & Hackathon Builder',
    org: 'SIH 2026 · Open-Source Repositories',
    description:
      'Architected CipherCore Verify for Smart India Hackathon 2026 (SIH26261), engineered a Redis-compatible key-value database engine from scratch in Go hitting 36,741 ops/sec, and shipped full-stack apps with Java Spring Boot, FastAPI, MySQL, and Supabase.',
    tags: ['Go & RESP2', 'React & Vite', 'Java Spring Boot', 'FastAPI & OpenCV', 'MySQL / SQLite'],
  },
  {
    watermark: 'CSI · EDC',
    eyebrow: 'CAMPUS LEADERSHIP',
    title: 'DIGITAL & COMMUNITY LEAD',
    role: 'Joint Social Media Manager & Social Media Manager',
    org: 'CSI MHSSCE Chapter · EDC MHSSCE',
    description:
      'Serving as Joint Social Media Manager at Computer Society of India (CSI), MHSSCE Chapter (July 2026 – Present) and Social Media Manager at Entrepreneurship Development Cell (EDC), MHSSCE (2026 – Present)—managing official chapter presence, technical event visuals, and student outreach.',
    tags: ['CSI MHSSCE', 'EDC MHSSCE', 'Visual Content', 'Event Outreach', 'Team Collaboration'],
  },
  {
    watermark: 'AZURE AI',
    eyebrow: 'VERIFIED CREDENTIALS',
    title: 'CLOUD & AI FLUENCY',
    role: '5× Microsoft Certified (June 2026)',
    org: 'Microsoft Learn & Azure Fundamentals',
    description:
      'Completed five Microsoft credentials spanning Generative AI applications in Azure, Cloud Infrastructure fundamentals, Security/Compliance/Identity concepts, Copilot prompt engineering, and Python coding.',
    tags: ['Azure GenAI Apps', 'Cloud Infrastructure', 'Security & Identity', 'Copilot Prompts', 'Python'],
  },
];

export const CAPABILITIES = [
  {
    id: 'fullstack',
    title: 'FULL-STACK WEB APPLICATIONS',
    summary:
      'End-to-end interfaces and REST backends built with React, Vite, JavaScript, Java Spring Boot, Python FastAPI, MySQL, and Supabase.',
    deliverables: ['React + Vite Interfaces', 'Spring Boot & FastAPI APIs', 'MySQL & Supabase Persistence', 'Responsive Accessible UI'],
  },
  {
    id: 'systems',
    title: 'SYSTEMS & DATABASE INTERNALS',
    summary:
      'Low-level network servers, protocol parsers, O(1) data structures, append-only disk persistence, and real-time telemetry in Go.',
    deliverables: ['Concurrent TCP Servers', 'RESP2 Protocol Parsing', 'O(1) LRU & TTL Engines', 'SSE Live Observability'],
  },
  {
    id: 'ai-forensics',
    title: 'APPLIED AI & DOCUMENT COMPLIANCE',
    summary:
      'AI-assisted verification pipelines combining Tesseract OCR, OpenCV visual checks, ChromaDB vectors, Gemini API, and Azure AI fundamentals.',
    deliverables: ['OCR & Info Extraction', 'SHA-256 & PDF Forensics', 'Human-in-the-Loop Dashboards', 'Azure Generative AI'],
  },
  {
    id: 'support-ops',
    title: 'COMMUNICATION & TECHNICAL OPS',
    summary:
      'Clear verbal and written communication honed through CSI and EDC chapter leadership—bridging technical problem-solving with empathetic user support.',
    deliverables: ['Structured Troubleshooting', 'Clear Documentation', 'Community & Event Design', 'Cross-Team Collaboration'],
  },
];

export const CERTIFICATIONS = [
  'Develop Generative AI Apps in Azure — Microsoft (June 2026)',
  'Introduction to Cloud Infrastructure: Describe Cloud Concepts — Microsoft (June 2026)',
  'Introduction to Security, Compliance, and Identity Concepts — Microsoft (June 2026)',
  'Craft Effective Prompts for Microsoft 365 Copilot — Microsoft (June 2026)',
  'Minecraft Python Coding Academy — Microsoft (June 2026)',
];

export const SKILLS_MATRIX = [
  { group: 'Languages & Web', items: ['JavaScript', 'Python', 'Go', 'Java', 'HTML5', 'CSS3'] },
  { group: 'Frameworks & 3D', items: ['React', 'Vite', 'Spring Boot', 'FastAPI', 'Three.js', 'GSAP'] },
  { group: 'Data & Systems', items: ['MySQL', 'SQLite', 'ChromaDB', 'Supabase', 'TCP/IP & RESP2', 'AOF & LRU'] },
  { group: 'Cloud, AI & Tools', items: ['Microsoft Azure AI', 'Gemini API', 'Tesseract OCR', 'OpenCV', 'Git & GitHub', 'VS Code'] },
];
