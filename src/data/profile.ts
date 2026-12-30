export const profile = {
  name: "Akshay Patel",
  email: "akshaypatelnitb6@gmail.com",
  github: "https://github.com/aksh-ay06",
  linkedin: "https://www.linkedin.com/in/aksh-ay06",
  calendly: "https://calendly.com/akshaypatelnitb6/coffee-chats",
  location: "Boston, MA. Open to roles anywhere in the U.S.",
  siteTitle: "Akshay Patel, machine learning and data science",
  description:
    "Projects in claims processing, recommendations and security auditing, each with its results. Open to machine learning, AI and data science roles anywhere in the U.S.",
};

export type Role = {
  /** Title, employer and dates as shown on the home page. */
  short: [title: string, org: string, dates: string];
  title: string;
  org: string;
  dates: string;
  summary: string;
  points: string[];
};

export const experience: Role[] = [
  {
    short: ["Research data analyst", "Data Driven WV", "Jul to Dec 2026"],
    title: "Researcher / Data Analyst, Grant Fund Implementation",
    org: "Data Driven WV, West Virginia University",
    dates: "Jul 2026 – Dec 2026",
    summary:
      "Data science for two state grant programs, one for opioid-settlement funding and one for broadband expansion.",
    points: [
      "Used clustering and classification to find funding priorities and target populations, working with state agencies, community organizations and funders.",
      "Built Power BI dashboards and ArcGIS maps of funding allocation, program impact and broadband coverage gaps in West Virginia.",
    ],
  },
  {
    short: ["Cybersecurity analyst", "Data Driven WV", "Aug to Dec 2025"],
    title: "Cybersecurity Analyst (NLP)",
    org: "Data Driven WV, West Virginia University",
    dates: "Aug 2025 – Dec 2025",
    summary:
      "Led a team of 4 building an NLP system that maps security evidence to NIST 800-53 controls. A proof of concept, estimated to cut manual audit work by 30%.",
    points: [
      "Matched evidence to controls with MiniLM-L6-v2 embeddings and cosine similarity, plus rule-based checks in PostgreSQL to improve precision.",
      "On-prem FastAPI and Docker backend with a React dashboard showing confidence scores and past gaps.",
    ],
  },
  {
    short: ["Graduate research assistant", "West Virginia University", "Jan 2024 to Dec 2025"],
    title: "Graduate Research Assistant",
    org: "IMSE Department, West Virginia University",
    dates: "Jan 2024 – Dec 2025",
    summary:
      "Led energy audits for 9 industrial facilities, finding $150K+ in annual savings and helping secure $1M+ in USDA REAP grants.",
    points: [
      "Built energy-use baselines and retrofit simulations with multivariate regression, and estimated ROI and payback periods.",
      "Found 120 tons/year of CO₂ reductions and wrote up the results as technical reports for the grant applications.",
    ],
  },
];

export const education = [
  { degree: "M.S. Industrial Engineering", school: "West Virginia University", dates: "2024 – 2026" },
  { degree: "B.Tech. Chemical Engineering", school: "Maulana Azad National Institute of Technology, Bhopal", dates: "2019 – 2023" },
];

export const skills: [string, string][] = [
  ["ML and statistics", "PyTorch, scikit-learn, LightGBM, XGBoost, samplics, SHAP; learning to rank, LoRA fine-tuning, causal inference, survey statistics, A/B testing"],
  ["Retrieval and LLMs", "hybrid search (BM25, k-NN, RRF), FAISS, OpenSearch, RAG, LangGraph, Langfuse"],
  ["MLOps and data", "MLflow, Airflow, Prefect, dbt, PySpark, FastAPI, Docker, Prometheus"],
  ["Languages and stores", "Python, SQL, R; PostgreSQL, BigQuery, Redis"],
  ["Cloud", "GCP (BigQuery, Cloud Run, GCS), AWS"],
];

/** Projects anyone can try in the browser. */
export const demos = [
  {
    title: "Equipment order checker",
    note: "Reads a faxed medical equipment order and lists what Medicare still needs",
    result: "Found all 56 gaps in 60 test orders, with 3 false alarms",
    href: "https://aksh-ay06.github.io/dme-order-checker/",
    repo: "https://github.com/aksh-ay06/dme-order-checker",
  },
  {
    title: "Approve or escalate",
    note: "Approves a treatment request or sends it to a clinician, and never denies one",
    result: "In its second test, wrongly approved 2 of 90 bad requests, against 7 for one model alone",
    href: "https://aksh-ay06.github.io/approve-or-escalate/",
    repo: "https://github.com/aksh-ay06/approve-or-escalate",
  },
  {
    title: "How small can an A/B test be?",
    note: "Shrinks a real email experiment to show how often each decision rule is wrong",
    result: "With 2,000 people per group, catches 91% of real winners but also launches 23% of emails that do nothing",
    href: "https://bayesian-ab-testing-grhmd7jwctggvwd5eayle9.streamlit.app/",
    repo: "https://github.com/aksh-ay06/bayesian-ab-testing",
  },
];

/** Smaller projects with no write-up; listed with a link to the code. */
export const otherWork = [
  { title: "Does a model know when it’s unsure?", note: "Recalibrating a model’s confidence cut its calibration error from 0.136 to 0.021 on familiar medical questions, but raised it from 0.233 to 0.412 on harder ones", href: "https://github.com/aksh-ay06/medical-qa-calibration" },
  { title: "LoRA from scratch", note: "Matched full fine-tuning at about 92% accuracy on a small language model, with 3.5 times less peak GPU memory", href: "https://github.com/aksh-ay06/finetuning" },
  { title: "ML monitoring and drift detection", note: "Watches a taxi fare model for drift, retrains it, and swaps in the new model only if it’s better", href: "https://github.com/aksh-ay06/Production-ML-Monitoring-Drift-Detection-System" },
];
