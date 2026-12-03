export const profile = {
  name: "Akshay Patel",
  email: "akshaypatelnitb6@gmail.com",
  github: "https://github.com/aksh-ay06",
  linkedin: "https://www.linkedin.com/in/aksh-ay06",
  location: "Boston, MA",
  description:
    "Akshay Patel builds machine learning systems, mostly recommenders and retrieval, and spends a lot of time on evaluation.",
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
      "Data science for two state grant programs, one for opioid-settlement funding and one for broadband expansion.",
    points: [
      "Use clustering and classification to find funding priorities and target populations, working with state agencies, community organizations and funders.",
      "Build Tableau dashboards and ArcGIS maps of funding allocation, program impact and broadband coverage gaps in West Virginia.",
    ],
  },
  {
    title: "Cybersecurity Analyst (NLP)",
    org: "Data Driven WV, West Virginia University",
    dates: "Aug 2025 – Dec 2025",
    summary:
      "Led a team of 4 building an NLP system that maps security evidence to NIST 800-53 controls. It cut manual audit work by 30%.",
    points: [
      "Matched evidence to controls with MiniLM-L6-v2 embeddings and cosine similarity, plus rule-based checks in PostgreSQL to improve precision.",
      "On-prem FastAPI and Docker backend with a React dashboard showing confidence scores and past gaps.",
    ],
  },
  {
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
  ["ML and statistics", "PyTorch, scikit-learn, LightGBM, XGBoost, statsmodels, SHAP; learning to rank, time-series forecasting, causal inference, survey statistics, A/B testing"],
  ["Retrieval and LLMs", "hybrid search (BM25, k-NN, RRF), FAISS, OpenSearch, RAG, LangGraph, Langfuse"],
  ["MLOps and data", "MLflow, Airflow, Prefect, dbt, PySpark, FastAPI, Docker, Terraform, Prometheus"],
  ["Languages and stores", "Python, SQL, C++, JavaScript; PostgreSQL, BigQuery, DuckDB, Redis"],
  ["Cloud", "GCP (BigQuery, Cloud Run, GCS), AWS"],
];

/** Smaller projects with no write-up; listed with a link to the code. */
export const otherWork = [
  { title: "County food insecurity and health", note: "Nested cross-validation, PCA and clustering, bootstrap stability analysis.", href: "https://github.com/aksh-ay06/Machine-Learning-Fall-2025" },
  { title: "Mobile robot path planner", note: "A*, RRT*, PRM and space-time A* for multi-robot coordination.", href: "https://github.com/aksh-ay06/Autonomous-Mobile-Robot-Path-Planner" },
];
