import { useState, useEffect } from "react";

const STAGES = [
  {
    id: "problem-definition",
    number: 1,
    title: "Problem Definition",
    label: "Define",
    short: "Define the problem and success criteria.",
    description:
      'The team frames the house-price prediction task as a supervised regression problem. They define what "success" means — for example, predicting sale price within an acceptable error margin — and establish the business objective, constraints, and evaluation metric up front.',
    whyItMatters:
      "Without a clearly defined problem, teams risk building a model that solves the wrong question. A model can be technically accurate but useless if it does not align with the actual business need.",
    example:
      'Instead of "predict house prices," the team defines: "Given a home\'s attributes, estimate its market sale price within ±5% of the actual value for 90% of properties in the target city."',
    mistakes: [
      'Defining the problem too vaguely (e.g., "use AI to improve sales").',
      "Skipping alignment with stakeholders on what success looks like.",
      "Choosing a metric that does not reflect business cost (e.g., optimizing accuracy when under-prediction is far more costly than over-prediction).",
    ],
  },
  {
    id: "data-collection",
    number: 2,
    title: "Data Collection",
    label: "Collect data",
    short: "Gather the raw data needed to train the model.",
    description:
      "The team collects historical home sales records: square footage, number of bedrooms, location, year built, sale price, and other relevant attributes from public records, listing platforms, and real-estate databases.",
    whyItMatters:
      "Model quality is bounded by data quality. Garbage in, garbage out — no amount of sophisticated modeling can compensate for missing, biased, or irrelevant data.",
    example:
      "A dataset of 10,000 historical home sales with columns: square_feet, bedrooms, bathrooms, location, year_built, sale_price, and days_on_market.",
    mistakes: [
      "Collecting data that does not represent the target population (sampling bias).",
      "Ignoring data provenance and licensing restrictions.",
      "Failing to record how and when data was collected, making reproduction difficult.",
    ],
  },
  {
    id: "data-preparation",
    number: 3,
    title: "Data Preparation",
    label: "Prepare data",
    short: "Clean and format the raw data for analysis.",
    description:
      "Raw data is cleaned: missing values are handled (imputed or removed), duplicate records are dropped, data types are corrected, and inconsistent entries are standardized (e.g., normalizing address formats).",
    whyItMatters:
      "Most ML algorithms cannot handle missing values, inconsistent types, or malformed records. Preparation turns raw data into something a model can actually learn from.",
    example:
      "Missing square_feet values are filled using the median for similar homes. Outlier sale prices above $10M are flagged for review as potential data-entry errors.",
    mistakes: [
      "Dropping too many rows with missing values, shrinking the dataset.",
      "Imputing missing values with values that leak information from the target.",
      "Not documenting cleaning decisions, making the process non-reproducible.",
    ],
  },
  {
    id: "exploratory-data-analysis",
    number: 4,
    title: "Exploratory Data Analysis",
    label: "Explore",
    short: "Understand the data through statistics and visualization.",
    description:
      "The team examines distributions, correlations, and patterns. They plot sale price against square footage, check for correlations between features, and identify anomalies or skewed variables that may need transformation.",
    whyItMatters:
      "EDA reveals data quality issues, informs feature-engineering decisions, and helps select appropriate models. It prevents costly mistakes downstream.",
    example:
      "A scatter plot shows a strong positive correlation between square footage and sale price. A histogram reveals sale prices are right-skewed, suggesting a log transformation may help.",
    mistakes: [
      "Skipping EDA and jumping straight to modeling.",
      "Overlooking class imbalance or feature leakage visible only in distributions.",
      "Drawing conclusions from small, unrepresentative samples.",
    ],
  },
  {
    id: "feature-engineering",
    number: 5,
    title: "Feature Engineering",
    label: "Features",
    short: "Create input variables that help the model learn.",
    description:
      "The team creates new features from raw data: price_per_sqft, home_age (current year minus year_built), total_rooms (bedrooms + bathrooms), and location-based features such as neighborhood encoding.",
    whyItMatters:
      "Raw attributes rarely map directly to what a model needs. Good features make patterns easier for the model to learn, often mattering more than the choice of algorithm.",
    example:
      "Instead of using year_built directly, the team creates home_age, which captures depreciation in a way that linearly relates to price.",
    mistakes: [
      "Creating too many features without validation, leading to overfitting.",
      "Leaking target information into features (data leakage).",
      "Using features that will not be available at inference time.",
    ],
  },
  {
    id: "model-selection",
    number: 6,
    title: "Model Selection",
    label: "Select model",
    short: "Choose the algorithm best suited to the problem.",
    description:
      "For tabular house-price data, the team compares a linear regression baseline, a decision tree, and a gradient-boosted model (e.g., XGBoost or Random Forest). They select based on validation performance, interpretability, and training cost.",
    whyItMatters:
      "Different algorithms make different assumptions about the data. Choosing the right model balances accuracy, speed, interpretability, and maintenance cost.",
    example:
      "Linear regression offers interpretability (each feature's price impact is clear). Gradient boosting offers higher accuracy but is harder to explain to stakeholders.",
    mistakes: [
      "Selecting a model based on training performance instead of validation performance.",
      "Choosing the most complex model without considering maintenance and inference cost.",
      "Ignoring whether stakeholders need explainable predictions.",
    ],
  },
  {
    id: "model-training",
    number: 7,
    title: "Model Training",
    label: "Train",
    short: "Fit the model to the training data.",
    description:
      "The selected algorithm learns patterns from the training data. The model adjusts its internal parameters to minimize the difference between predicted and actual sale prices on the training set.",
    whyItMatters:
      "Training is where the model actually learns. But training performance alone is meaningless — a model can memorize the training data and fail on new houses.",
    example:
      "A Random Forest with 100 trees is trained on 8,000 homes. The training error drops quickly, but the team watches validation error to detect overfitting.",
    mistakes: [
      "Training on the full dataset including the test set (data leakage).",
      "Not setting a random seed, making results non-reproducible.",
      "Ignoring training time and compute cost for large datasets.",
    ],
  },
  {
    id: "model-evaluation",
    number: 8,
    title: "Model Evaluation",
    label: "Evaluate",
    short: "Measure performance on unseen data.",
    description:
      "The trained model is evaluated on a held-out test set it has never seen. Metrics such as MAE (Mean Absolute Error) and RMSE (Root Mean Squared Error) quantify prediction error in dollar terms.",
    whyItMatters:
      'Evaluation answers the critical question: "How well will this model perform in the real world?". Without held-out evaluation, you cannot know if the model generalizes.',
    example:
      "On 2,000 held-out homes, the model achieves MAE of $18,500 and RMSE of $28,400. This means typical predictions are off by about $18,500.",
    mistakes: [
      "Evaluating on training data, which overstates performance.",
      "Using accuracy for regression problems where MAE/RMSE are appropriate.",
      "Tuning hyperparameters on the test set, contaminating it.",
    ],
  },
  {
    id: "deployment",
    number: 9,
    title: "Deployment",
    label: "Deploy",
    short: "Make the model available for real-world predictions.",
    description:
      "The model is packaged and deployed as an API or batch scoring service. Applications (e.g., a real-estate website) send home attributes and receive predicted sale prices in response.",
    whyItMatters:
      "A model that never reaches users delivers no value. Deployment turns an experiment into a product that generates predictions at scale.",
    example:
      "The model is deployed as a REST API. A real-estate platform calls it with a home's features and displays the predicted price alongside the listing.",
    mistakes: [
      "Deploying without monitoring or rollback capability.",
      "Ignoring inference latency requirements for user-facing applications.",
      "Hardcoding model paths or dependencies that break in production.",
    ],
  },
  {
    id: "monitoring-continuous-improvement",
    number: 10,
    title: "Monitoring & Continuous Improvement",
    label: "Monitor",
    short: "Track performance over time and retrain as needed.",
    description:
      "Once live, the team monitors prediction accuracy, input data distributions, and business metrics. If home prices shift due to market changes, the model is retrained on recent data to maintain accuracy.",
    whyItMatters:
      "The real world changes. Data distributions shift, markets evolve, and model performance degrades over time. Monitoring catches degradation early so the model can be retrained before it becomes a liability.",
    example:
      "Six months after deployment, MAE rises from $18,500 to $24,000 as interest rates change. The team retrains on the last six months of sales data, restoring performance.",
    mistakes: [
      "Deploying and forgetting — no monitoring in place.",
      "Retraining on every minor fluctuation instead of meaningful drift.",
      "Not establishing alerting thresholds for performance degradation.",
    ],
  },
];

const NODE_RADIUS = 23;
const CONNECTOR_COLOR = "var(--border-subtle)";
const ACTIVE_COLOR = "var(--accent-primary)";

export default function LifecycleDiagram() {
  const [activeStage, setActiveStage] = useState(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth <= 900);
    window.addEventListener("resize", check);
    check();
    return () => window.removeEventListener("resize", check);
  }, []);

  const stage = STAGES.find((s) => s.id === activeStage);
  const viewBox = isMobile ? "0 0 480 1220" : "0 0 1200 310";
  const positionFor = (index) => ({
    x: isMobile ? 240 : 70 + index * 118,
    y: isMobile ? 48 + index * 100 : 130,
  });

  return (
    <div className="lifecycle-diagram-wrap" aria-labelledby="lifecycle-heading">
      <h2 id="lifecycle-heading" className="lifecycle-diagram-title">
        The Machine Learning Development Lifecycle
      </h2>
      <p className="lifecycle-diagram-intro">
        Ten stages, from problem definition to continuous monitoring. The lifecycle is
        iterative — insights from monitoring feed back into earlier stages. Select a
        stage to explore it in detail.
      </p>

      <div className="lifecycle-diagram-container">
        <svg
          className="lifecycle-svg"
          viewBox={viewBox}
          role="group"
          aria-labelledby="lifecycle-title lifecycle-desc"
        >
          <title id="lifecycle-title">Interactive ML development lifecycle diagram</title>
          <desc id="lifecycle-desc">
            Ten selectable stages connected in sequence. A dashed feedback loop shows that monitoring can prompt the team to revisit earlier work.
          </desc>

          <defs>
            <marker
              id="flow-arrow"
              markerWidth="8"
              markerHeight="8"
              refX="7"
              refY="4"
              orient="auto"
              markerUnits="userSpaceOnUse"
            >
              <path d="M0 0 L8 4 L0 8 Z" fill="var(--text-secondary)" />
            </marker>
            <marker
              id="flow-arrow-active"
              markerWidth="8"
              markerHeight="8"
              refX="7"
              refY="4"
              orient="auto"
              markerUnits="userSpaceOnUse"
            >
              <path d="M0 0 L8 4 L0 8 Z" fill="var(--accent-primary)" />
            </marker>
            <marker
              id="feedback-arrow"
              markerWidth="10"
              markerHeight="10"
              refX="9"
              refY="5"
              orient="auto"
              markerUnits="userSpaceOnUse"
            >
              <path d="M0 0 L10 5 L0 10 Z" fill="var(--accent-cyan)" />
            </marker>
          </defs>

          <path
            d={isMobile
              ? "M 263 948 C 430 948 430 1100 240 1100 C 50 1100 50 48 217 48"
              : "M 1132 154 C 1132 230 70 230 70 154"}
            fill="none"
            stroke="var(--accent-cyan)"
            strokeWidth="1.5"
            strokeDasharray="6 5"
            opacity="0.7"
            markerEnd="url(#feedback-arrow)"
          />

          {STAGES.slice(0, -1).map((item, index) => {
            const current = positionFor(index);
            const next = positionFor(index + 1);
            return (
              <line
                key={item.id}
                x1={isMobile ? current.x : current.x + NODE_RADIUS}
                y1={isMobile ? current.y + NODE_RADIUS : current.y}
                x2={isMobile ? next.x : next.x - NODE_RADIUS}
                y2={isMobile ? next.y - NODE_RADIUS : next.y}
                stroke={CONNECTOR_COLOR}
                strokeWidth="1.5"
                markerEnd="url(#flow-arrow)"
              />
            );
          })}

          {STAGES.map((s, i) => {
            const { x, y } = positionFor(i);
            const isActive = activeStage === s.id;

            return (
              <g
                key={s.id}
                className={`lifecycle-node ${isActive ? "active" : ""}`}
                tabIndex={0}
                role="button"
                aria-label={`Stage ${s.number}: ${s.title}. ${s.short}`}
                aria-pressed={isActive}
                onClick={() => setActiveStage(s.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveStage(s.id);
                  }
                }}
              >
                <circle
                  cx={x}
                  cy={y}
                  r={NODE_RADIUS}
                  className="lifecycle-node-circle"
                  stroke={isActive ? ACTIVE_COLOR : CONNECTOR_COLOR}
                  strokeWidth={isActive ? 2.5 : 1.5}
                />
                <text
                  x={x}
                  y={y + 4}
                  textAnchor="middle"
                  className="lifecycle-node-number"
                  pointerEvents="none"
                >
                  {String(s.number).padStart(2, "0")}
                </text>
                <text
                  x={x}
                  y={isMobile ? y + 42 : y + 48}
                  textAnchor="middle"
                  className="lifecycle-node-label"
                  pointerEvents="none"
                >
                  {s.label}
                </text>
              </g>
            );
          })}
        </svg>

        {activeStage && stage && (
          <div className="lifecycle-detail-panel" aria-live="polite">
            <button
              className="lifecycle-detail-close"
              onClick={() => setActiveStage(null)}
              aria-label="Close stage details"
            >
              ×
            </button>
            <div className="lifecycle-detail-header">
              <span className="lifecycle-detail-number">{String(stage.number).padStart(2, "0")}</span>
              <h3 className="lifecycle-detail-title">{stage.title}</h3>
            </div>
            <p className="lifecycle-detail-short">{stage.short}</p>
            <div className="lifecycle-detail-body">
              <h4>What happens?</h4>
              <p>{stage.description}</p>
              <h4>Why it matters</h4>
              <p>{stage.whyItMatters}</p>
              <h4>House-price example</h4>
              <p>{stage.example}</p>
              <div className="lifecycle-detail-mistakes">
                <h4>Common mistakes</h4>
                <ul>
                  {stage.mistakes.map((mistake) => (
                    <li key={mistake}>{mistake}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="lifecycle-feedback-note">
        <span aria-hidden="true">↶</span>
        Monitoring can send the team back to any earlier stage
      </div>
    </div>
  );
}
