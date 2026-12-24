// Single source of truth for everything the site says.
// The mine, the inventory and the 3D world all read from here.

export const profile = {
  name: "Shagun Soni",
  role: "Full-stack developer and AI explorer",
  intro:
    "B.Tech student in Computer Science & Engineering (AI), with IBM, at SVIIT, Indore. I build full-stack web apps and machine learning systems.",
  motto: "Execution-oriented, resource-conscious, and persistently shipping, from concept to deployment.",
  email: "shagunsoni197@gmail.com",
  github: "https://github.com/shshshagun",
  linkedin: "https://www.linkedin.com/in/shagun-soni-5ab818317/",
  photo: "/shagun-photo.jpg",
};

export const bio = [
  "I'm pursuing a B.Tech in Computer Science & Engineering with an AI specialisation, in collaboration with IBM, and expect to graduate in 2027. My recent projects pair AI with a working product: a customer support assistant, tunnel crack detection, glacial flood early warning and customer churn prediction.",
  "My engineering philosophy: ship working software, document it well, and keep improving. When I'm not coding, you'll find me gaming, exploring fashion trends, or planning my next trip.",
];

export const stats = [
  ["Home", "Indore, MP"],
  ["Degree", "B.Tech CSE (AI), with IBM"],
  ["College", "SVIIT, Indore"],
  ["Graduating", "2027 (expected)"],
  ["Speaks", "English (professional), Hindi (native)"],
];

export const strengths = [
  "Execution-oriented",
  "Resource-conscious",
  "Team coordinator",
  "Persistent",
  "Strong communication",
];

export const training = [
  {
    title: "Python, Django & Web Design (Full Stack)",
    meta: "Universal Informatics, Indore. Sep to Dec 2025",
    text: "Delivered the Heritage Dance Academy platform.",
  },
  {
    title: "C & C++ OOPs, 360° Training",
    meta: "Universal Informatics, Indore. Feb to Apr 2025",
    text: "Object-oriented programming and file handling.",
  },
];

// Each group is one kind of ore in the wall; mining it drops the matching item.
export const skillGroups = [
  {
    name: "Languages",
    ore: "gold",
    skills: [["Python", "Py"], ["JavaScript", "JS"], ["TypeScript", "TS"], ["C++", "C++"], ["SQL", "SQL"]],
  },
  {
    name: "Generative AI",
    ore: "rose",
    skills: [["RAG", "RAG"], ["LangGraph", "LG"], ["Gemini API", "Ge"], ["ChromaDB", "Ch"], ["Embeddings", "Em"], ["Tool calling", "TC"], ["LLM evaluation", "Ev"]],
  },
  {
    name: "ML & Data",
    ore: "sapphire",
    skills: [["scikit-learn", "Sk"], ["XGBoost", "XG"], ["TensorFlow / Keras", "TF"], ["Pandas", "Pd"], ["NumPy", "Np"], ["Streamlit", "St"]],
  },
  {
    name: "Backend",
    ore: "ruby",
    skills: [["Flask", "Fl"], ["Django", "Dj"], ["Node.js", "No"], ["Express.js", "Ex"], ["REST APIs", "API"], ["Server-Sent Events", "SSE"]],
  },
  {
    name: "Frontend",
    ore: "diamond",
    skills: [["React.js", "Re"], ["Next.js", "Nx"], ["HTML5", "H5"], ["CSS3", "C3"], ["Tailwind CSS", "Tw"], ["Bootstrap", "Bs"]],
  },
  {
    name: "Databases",
    ore: "amethyst",
    skills: [["PostgreSQL", "Pg"], ["MongoDB", "Mo"], ["MySQL", "My"], ["Redis", "Rd"]],
  },
  {
    name: "Tools",
    ore: "emerald",
    skills: [["Docker", "Do"], ["GitHub Actions (CI/CD)", "CI"], ["Git / GitHub", "Git"], ["Postman", "Pm"], ["pytest", "Pt"]],
  },
];

export const allSkills = skillGroups.flatMap((g) =>
  g.skills.map(([name, short]) => ({ name, short, ore: g.ore, group: g.name })),
);

// Leave out `live` when a project has no working public link.
export const projects = [
  {
    title: "ResolveAI",
    subtitle: "Agentic RAG customer support assistant",
    points: [
      "Built a RAG assistant that answers store policy questions with cited sources in English, Hindi and Hinglish. Scored 29/30 on a custom evaluation set.",
      "Used LangGraph to route messages to shop, order and refund agents with 13 tools, with human approval for higher-risk refunds.",
      "Kept refund rules in code, with signature checks and idempotent refunds. 195 automated tests run in CI.",
    ],
    tags: ["Python", "Gemini API", "LangGraph", "ChromaDB", "PostgreSQL", "Razorpay (test mode)", "Streamlit"],
    icon: "chat",
    live: "https://resolveai-store.streamlit.app",
    github: "https://github.com/shshshagun/ResolveAI",
  },
  {
    title: "HRT AI Inspection System",
    subtitle: "ROV tunnel crack detection and 3D digital twin",
    points: [
      "Built a tunnel-inspection system: pretrained YOLOv8 crack detection run in-browser (ONNX), crack sizing in mm and a 3D digital twin (Three.js). Precision 0.83, recall 0.53 on 184 test images.",
      "Developed the React, Node.js/Express and MongoDB platform with JWT role-based access, engineer review and PDF/CSV reports. Deployed on Vercel and Render.",
    ],
    tags: ["Python", "YOLOv8", "ONNX", "React", "Node.js", "MongoDB"],
    icon: "tunnel",
    live: "https://hrt-ai-inspection-system.vercel.app",
    github: "https://github.com/shshshagun/hrt-ai-inspection-system",
  },
  {
    title: "GLOFWatch",
    subtitle: "Glacial lake outburst flood early warning, team of 2",
    points: [
      "Co-built a platform monitoring 12 glacial lakes in the Indian Himalayan Region, focusing on the ML model and frontend design.",
      "Contributed to a hybrid ML risk engine: physics-based regression, XGBoost and Isolation Forest anomaly detection.",
      "Contributed to the React monitoring dashboard, deployed live on Render.",
    ],
    tags: ["Python", "XGBoost", "React"],
    icon: "mountain",
    live: "https://glof-frontend.onrender.com",
    github: "https://github.com/shshshagun",
  },
  {
    title: "Stayline",
    subtitle: "Customer churn prediction and analytics platform",
    points: [
      "Built an end-to-end pipeline on 7,000+ telecom records: validation, cleaning and feature engineering in Pandas/NumPy.",
      "Designed a SQL warehouse using CTEs and window functions to compute churn KPIs.",
      "Benchmarked four models (Logistic Regression, Random Forest, XGBoost, Keras network) with cross-validation, probability calibration and threshold optimization, served via Streamlit.",
    ],
    tags: ["Python", "SQL", "XGBoost", "Keras", "Streamlit"],
    icon: "chart",
    // The CV lists https://customer-churn-prediction-uewx.vercel.app, which returned a 404 on 24 Dec 2026.
    github: "https://github.com/shshshagun/Customer-Churn-Prediction-",
  },
  {
    title: "Heritage Dance Academy",
    subtitle: "Multi-branch dance class booking platform",
    points: [
      "Built a Django platform: registration, login, role dashboards, course/batch management and admissions.",
      "Modelled branches, courses, batches and students using the ORM. Deployed to Render.",
    ],
    tags: ["Python", "Django", "JavaScript"],
    icon: "note",
    live: "https://online-dance-class-booking.onrender.com",
    github: "https://github.com/shshshagun/python-internship-project",
  },
];

// Which item stands for each ingredient, matching the ore of its skill group.
export const tagItem = {
  Python: "gold",
  JavaScript: "gold",
  SQL: "gold",
  "Gemini API": "rose",
  LangGraph: "rose",
  ChromaDB: "rose",
  YOLOv8: "sapphire",
  ONNX: "sapphire",
  XGBoost: "sapphire",
  Keras: "sapphire",
  Streamlit: "sapphire",
  "Node.js": "ruby",
  Django: "ruby",
  "Razorpay (test mode)": "ruby",
  React: "diamond",
  PostgreSQL: "amethyst",
  MongoDB: "amethyst",
};

export const certifications = [
  { title: "Big Data Computing (NPTEL Elite)", issuer: "IIT Kanpur", code: "Aug to Oct 2025" },
  { title: "Business Intelligence", issuer: "IBM Developer Skills Network", code: "CEBIA1IN" },
  { title: "Rapid Development for AI (AI Services)", issuer: "IBM Developer Skills Network", code: "CERDAI1IN" },
  { title: "Serverless Computing using Cloud Functions", issuer: "Cognitive Class (IBM)", code: "CC0210EN" },
];

export const workshop = {
  title: "IBM Technovate 3.0",
  text: "Attendee. Generative AI and Machine Learning workshop, hosted by IBM.",
};

export const sections = [
  { id: "about", label: "About", icon: "item_sign" },
  { id: "skills", label: "Skills", icon: "item_pickaxe" },
  { id: "work", label: "Projects", icon: "chest_closed" },
  { id: "certifications", label: "Certifications", icon: "item_trophy" },
  { id: "contact", label: "Contact", icon: "item_book" },
];
