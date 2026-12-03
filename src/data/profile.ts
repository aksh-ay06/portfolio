export const profile = {
  name: "Akshay Patel",
  email: "akshaypatelnitb6@gmail.com",
  github: "https://github.com/aksh-ay06",
  linkedin: "https://www.linkedin.com/in/aksh-ay06",
  location: "Boston, MA",
  description:
    "Akshay Patel builds and evaluates machine learning systems: recommenders, retrieval, forecasting, and monitoring for models in production.",
};

export type Role = {
  title: string;
  org: string;
  dates: string;
  summary: string;
  points: string[];
};

export const experience: Role[] = [
  {
    title: "Researcher / Data Analyst, Grant Fund Implementation",
    org: "Data Driven WV, West Virginia University",
    dates: "Jul 2026 – present",
    summary:
      "Data science for two state grant programs: opioid-settlement funding and broadband expansion.",
    points: [
      "Apply clustering and classification to identify funding priorities and target populations, working with state agencies, community organizations and funders.",
      "Build Tableau dashboards and ArcGIS tools that show funding allocation, program impact and broadband coverage gaps across West Virginia.",
    ],
  },
  {
    title: "Cybersecurity Analyst (NLP)",
    org: "Data Driven WV, West Virginia University",
    dates: "Aug 2025 – Dec 2025",
    summary:
      "Led a team of 4 building an NLP system that maps security evidence to NIST 800-53 controls; manual audit work fell 30%.",
    points: [
      "Hybrid pipeline: MiniLM-L6-v2 embeddings and cosine similarity, with deterministic validation rules in PostgreSQL to raise mapping precision.",
      "On-prem FastAPI and Docker backend with a React dashboard showing confidence scores and past gaps.",
    ],
  },
  {
    title: "Graduate Research Assistant",
    org: "IMSE Department, West Virginia University",
    dates: "Jan 2024 – Dec 2025",
    summary:
      "Led energy audits for 9 industrial facilities: $150K+ in annual savings identified, helping secure $1M+ in USDA REAP grants.",
    points: [
      "Built consumption baselines and retrofit simulations with multivariate regression and engineering economics (ROI, payback period).",
      "Identified 120 tons/year of CO₂ reductions and turned the findings into grant-compliant technical reports.",
    ],
  },
];

export const education = [
  { degree: "M.S. Industrial Engineering", school: "West Virginia University", dates: "2024 – 2026" },
  { degree: "B.Tech. Chemical Engineering", school: "Maulana Azad National Institute of Technology, Bhopal", dates: "2019 – 2023" },
];

export const skills: [string, string][] = [
  ["ML and statistics", "PyTorch, scikit-learn, LightGBM, XGBoost, statsmodels, SHAP; learning to rank, time-series forecasting, causal inference, survey statistics, A/B testing"],
  ["Retrieval and LLMs", "hybrid search (BM25, k-NN, RRF), FAISS, OpenSearch, RAG, LangGraph, Langfuse"],
  ["MLOps and data", "MLflow, Airflow, Prefect, dbt, PySpark, FastAPI, Docker, Terraform, Prometheus"],
  ["Languages and stores", "Python, SQL, C++, JavaScript; PostgreSQL, BigQuery, DuckDB, Redis"],
  ["Cloud", "GCP (BigQuery, Cloud Run, GCS), AWS"],
];

/** Smaller projects with no write-up; listed with a link to the code. */
export const otherWork = [
  { title: "Supply-chain agents", note: "Multi-agent LangGraph system with supervisor routing and input/output guardrails.", href: "https://github.com/aksh-ay06/supply-chain-agents" },
  { title: "Fantasy sports product analytics", note: "DuckDB metrics layer, A/B test analysis and a Streamlit dashboard.", href: "https://github.com/aksh-ay06/analytics" },
  { title: "County food insecurity and health", note: "Nested cross-validation, PCA and clustering, bootstrap stability analysis.", href: "https://github.com/aksh-ay06/Machine-Learning-Fall-2025" },
  { title: "Mobile robot path planner", note: "A*, RRT*, PRM and space-time A* for multi-robot coordination.", href: "https://github.com/aksh-ay06/Autonomous-Mobile-Robot-Path-Planner" },
];
