import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { getArticleBySlug } from "../data/articles";
import ArticleHeader from "../components/ArticleHeader";
import ArticleLayout from "../components/ArticleLayout";
import ArticleHighlighter from "../components/ArticleHighlighter";
import LifecycleDiagram from "../components/LifecycleDiagram";
import KeyTakeaways from "../components/KeyTakeaways";
import ReferencesList from "../components/ReferencesList";
import NextArticleCard from "../components/NextArticleCard";
import ArticleSection from "../components/ArticleSection";
import SectionReveal from "../components/SectionReveal";

const STAGES = [
  { id: "problem-definition", number: 1, title: "Problem Definition", short: "Define the problem and success criteria.", example: "Define success as predicting sale price within ±5% for 90% of homes.", mistakes: ["Defining the problem too vaguely.", "Skipping alignment on success metrics."] },
  { id: "data-collection", number: 2, title: "Data Collection", short: "Gather the raw data needed to train.", example: "Collect 10,000 home sales with square footage, bedrooms, location, sale price.", mistakes: ["Sampling bias — data does not represent the target market.", "Ignoring data provenance and licensing."] },
  { id: "data-preparation", number: 3, title: "Data Preparation", short: "Clean and format the raw data.", example: "Fill missing lot sizes with neighborhood median; standardize neighborhood names.", mistakes: ["Dropping too many rows with missing values.", "Not documenting cleaning decisions."] },
  { id: "exploratory-data-analysis", number: 4, title: "Exploratory Data Analysis", short: "Understand distributions and patterns.", example: "Square footage correlates 0.78 with price; sale prices are right-skewed.", mistakes: ["Skipping EDA and jumping straight to modeling.", "Overlooking anomalies visible only in visualizations."] },
  { id: "feature-engineering", number: 5, title: "Feature Engineering", short: "Create input variables that help learning.", example: "Create home_age and price_per_sqft; encode neighborhood categorically.", mistakes: ["Leaking target information into features.", "Using features unavailable at inference time."] },
  { id: "model-selection", number: 6, title: "Model Selection", short: "Choose the algorithm best suited to the problem.", example: "Compare linear regression, Random Forest, and gradient boosting on validation data.", mistakes: ["Selecting based on training performance instead of validation.", "Ignoring inference cost and interpretability."] },
  { id: "model-training", number: 7, title: "Model Training", short: "Fit the model to the training data.", example: "Train gradient-boosted model on 8,000 homes with fixed random seed.", mistakes: ["Training on the full dataset including test data.", "Not setting a random seed for reproducibility."] },
  { id: "model-evaluation", number: 8, title: "Model Evaluation", short: "Measure performance on unseen data.", example: "MAE $18,500 and RMSE $28,400 on 2,000 held-out homes (illustrative).", mistakes: ["Evaluating on training data.", "Tuning hyperparameters on the test set."] },
  { id: "deployment", number: 9, title: "Deployment", short: "Make the model available for predictions.", example: "Deploy as a REST API with input validation and model versioning.", mistakes: ["Deploying without monitoring or rollback.", "Ignoring inference latency requirements."] },
  { id: "monitoring-continuous-improvement", number: 10, title: "Monitoring & Continuous Improvement", short: "Track performance and retrain as needed.", example: "Retrain when live MAE exceeds $25,000 for two consecutive weeks.", mistakes: ["Deploying and forgetting — no monitoring.", "Retraining on every minor fluctuation."] },
];

export default function Article() {
  const { slug } = useParams();
  const article = getArticleBySlug(slug);

  useEffect(() => {
    const previousTitle = document.title;
    const metaDescription = document.querySelector('meta[name="description"]');
    const ogTitle = document.querySelector('meta[property="og:title"]');
    const ogDescription = document.querySelector('meta[property="og:description"]');
    const previousDescription = metaDescription?.content;
    const previousOgTitle = ogTitle?.content;
    const previousOgDescription = ogDescription?.content;

    if (article) {
      document.title = `${article.title} — The Latent Space`;
      metaDescription?.setAttribute("content", article.description);
      ogTitle?.setAttribute("content", article.title);
      ogDescription?.setAttribute("content", article.description);
    }

    return () => {
      document.title = previousTitle;
      if (previousDescription !== undefined) {
        metaDescription?.setAttribute("content", previousDescription);
      }
      if (previousOgTitle !== undefined) {
        ogTitle?.setAttribute("content", previousOgTitle);
      }
      if (previousOgDescription !== undefined) {
        ogDescription?.setAttribute("content", previousOgDescription);
      }
    };
  }, [article]);

  if (!article) {
    return (
      <div className="page">
        <div className="container">
          <SectionReveal className="reveal-stagger">
            <h1 className="section-heading">Article not found</h1>
            <p className="section-description">
              The publication you requested could not be found.
            </p>
          </SectionReveal>
        </div>
      </div>
    );
  }

  if (!article.published) {
    return (
      <div className="page article-coming-soon">
        <div className="container">
          <SectionReveal className="article-coming-soon-card reveal-stagger">
            <span className="section-label">IN THE LAB</span>
            <h1 className="section-heading">{article.title}</h1>
            <p className="section-description">{article.description}</p>
            <p className="article-coming-soon-note">
              This guide is being researched and written. In the meantime, explore the published field guide.
            </p>
            <a className="btn btn--primary" href="/articles/ml-development-lifecycle">
              Read the published guide <span aria-hidden="true">→</span>
            </a>
          </SectionReveal>
        </div>
      </div>
    );
  }

  const sections = [
    { id: "why-lifecycle", title: "Why Machine Learning Needs a Development Lifecycle" },
    { id: "lifecycle-overview", title: "The Complete Machine Learning Development Lifecycle" },
    { id: "lifecycle-diagram", title: "Interactive Lifecycle Visualization" },
    { id: "end-to-end-example", title: "End-to-End Practical Example" },
    { id: "important-concepts", title: "Important Concepts" },
    { id: "misconceptions", title: "Common Misconceptions" },
    { id: "key-takeaways", title: "Key Takeaways" },
    { id: "whats-next", title: "What's Next?" },
    { id: "references", title: "References and Further Reading" },
  ];

  const nextArticle = {
    title: "Keep exploring",
    description:
      "More practical guides are in the works. Browse the reading list to see what the lab is exploring next.",
    route: "/#discoveries",
  };

  const references = [
    {
      text: "Google Machine Learning Crash Course — a practical introduction to machine learning fundamentals.",
      url: "https://developers.google.com/machine-learning/crash-course",
      linkText: "Visit course",
    },
    {
      text: "Microsoft — Machine learning development lifecycle documentation.",
      url: "https://learn.microsoft.com/en-us/azure/architecture/guide/ai-ml/guide",
      linkText: "Read docs",
    },
    {
      text: "CRISP-DM — Cross-Industry Standard Process for Data Mining methodology.",
      url: "https://www.cs.jmu.edu/~kraphtdm/crisp-dm.pdf",
      linkText: "Read PDF",
    },
    {
      text: "Scikit-learn — User guide and API documentation for machine learning in Python.",
      url: "https://scikit-learn.org/stable/user_guide.html",
      linkText: "Read docs",
    },
  ];

  return (
      <ArticleLayout sections={sections}>
        <ArticleHighlighter articleSlug="ml-development-lifecycle">
          <ArticleHeader article={article} />

        <SectionReveal delay={100}>
          <ArticleSection
            index="01"
            title="Why Machine Learning Needs a Development Lifecycle"
            id="why-lifecycle"
            description="
            Many teams begin with the model itself. They gather data, pick an algorithm, and train. But
            training is only one step in a much longer process. A machine learning system is a piece of
            production software that must be specified, built, tested, deployed, operated, and improved —
            repeatedly."
          >
            <h3>What machine learning development involves</h3>
            <p>
              Machine learning development is the end-to-end process of turning a business or research
              question into a deployed, operating model that produces predictions. It spans problem
              definition, data collection, preparation, analysis, feature engineering, model selection,
              training, evaluation, deployment, and monitoring. Each stage produces artifacts — data,
              features, models, metrics — that feed into the next.
            </p>
            <p>
              Unlike traditional software, where behavior is explicitly programmed, ML behavior is
              learned from data. This means the system's correctness depends not only on code but on
              data quality, data distribution, and the training process itself. Small changes in data
              can silently change model behavior, which is why a disciplined lifecycle is essential.
            </p>

            <h3>Why training a model is insufficient</h3>
            <p>
              A trained model is an artifact, not a system. It does not handle missing inputs, it does
              not alert you when its predictions drift, it does not retrain itself when the world
              changes, and it does not explain why it made a particular prediction. Without the
              surrounding lifecycle — evaluation on held-out data, deployment infrastructure, monitoring,
              and a retraining plan — a model sits on a hard drive, unable to serve real users reliably.
            </p>

            <h3>Why a structured process is necessary</h3>
            <p>
              ML projects fail more often because of process problems than algorithm problems: unclear
              objectives, misaligned success metrics, poor data quality, target leakage, and models that
              work in notebooks but not in production. A structured lifecycle forces teams to surface
              these risks early, when they are cheap to fix, rather than after deployment.
            </p>

            <h3>How experimentation, evaluation, deployment, and monitoring fit together</h3>
            <p>
              Experimentation happens in the early stages — trying features, algorithms, and
              hyperparameters. Evaluation gates progress — a model only advances if it performs well on
              unseen data. Deployment makes the model available to users. Monitoring watches the live
              system and triggers the cycle again when performance degrades. The lifecycle is a loop,
              not a line.
            </p>
          </ArticleSection>
        </SectionReveal>

        <SectionReveal delay={200}>
          <ArticleSection
            index="02"
            title="The Complete Machine Learning Development Lifecycle"
            id="lifecycle-overview"
            description="
            The ten stages below describe how a machine learning system moves from concept to operation.
            Each stage includes what happens, why it matters, a short technical explanation, and a
            house-price prediction example."
          >
            <div className="lifecycle-stages-list">
              {STAGES.map((s) => (
                <div key={s.id} className="lifecycle-stage">
                  <div className="lifecycle-stage-header">
                    <span className="lifecycle-stage-number">{`0${s.number}`}</span>
                    <h3 className="lifecycle-stage-title">{s.title}</h3>
                  </div>
                  <div className="lifecycle-stage-body">
                    <p>{s.short}</p>
                    <div className="lifecycle-example">
                      <span className="lifecycle-example-title">Example — house-price prediction</span>
                      <p>{s.example}</p>
                    </div>
                    <span className="lifecycle-mistakes-title">Common mistakes</span>
                    <ul className="lifecycle-mistakes-list">
                      {s.mistakes.map((m, i) => (
                        <li key={i}>{m}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>

            <div className="technical-callout">
              <span className="technical-callout-title">Iterative, not linear</span>
              <p>
                The lifecycle is iterative. Monitoring often reveals that the problem was misdefined, the
                data was biased, or a feature leaks target information. When that happens, the team loops
                back to an earlier stage — sometimes all the way to problem definition — and repeats the
                cycle with better information. Each iteration produces a better model.
              </p>
            </div>
          </ArticleSection>
        </SectionReveal>

        <SectionReveal delay={300}>
          <LifecycleDiagram />
        </SectionReveal>

        <SectionReveal delay={400}>
          <ArticleSection
            index="03"
            title="End-to-End Practical Example"
            id="end-to-end-example"
            description="
            We walk through a single consistent example — building a house-price prediction model —
            showing what the team actually does at every stage of the lifecycle."
          >
            <h3>The scenario</h3>
            <p>
              A real-estate platform wants to suggest list prices to home sellers. The team will build a
              regression model that estimates a home's market sale price from its attributes. All numbers
              below are illustrative, not experimental results.
            </p>

            <div style={{ marginBottom: "2rem" }}>
              <h3>1. Problem Definition</h3>
              <p>
                Objective: estimate sale price within ±5% of the actual value for 90% of homes in the
                target city. Success metric: Mean Absolute Error (MAE) below $20,000 on held-out data.
                Constraint: predictions must be generated in under 200 ms so they can be shown on a
                website in real time.
              </p>
            </div>

            <div style={{ marginBottom: "2rem" }}>
              <h3>2. Data Collection</h3>
              <p>
                Collect 10,000 historical home sales from county records and listing platforms. Each
                record includes: square footage, bedrooms, bathrooms, location (neighborhood), year
                built, lot size, parking spaces, and the final sale price.
              </p>
            </div>

            <div style={{ marginBottom: "2rem" }}>
              <h3>3. Data Preparation</h3>
              <p>
                Remove duplicate listings. Fill missing lot-size values with the neighborhood median.
                Correct data types — sale price is numeric, not text. Standardize neighborhood names
                (e.g., ""Downtown"" vs ""Downtown "").
              </p>
            </div>

            <div style={{ marginBottom: "2rem" }}>
              <h3>4. Exploratory Data Analysis</h3>
              <p>
                Plot sale price against square footage: a clear positive trend appears. A histogram of
                sale prices shows right skew — a few luxury homes sell for many times the median.
                Correlation matrix shows square footage (0.78) and home age (−0.42) are the strongest
                predictors.
              </p>
            </div>

            <div style={{ marginBottom: "2rem" }}>
              <h3>5. Feature Engineering</h3>
              <p>
                Create <code>price_per_sqft</code>, <code>home_age</code> (current year minus year
                built), and <code>total_rooms</code> (bedrooms + bathrooms). Encode neighborhood as a
                categorical variable. Remove <code>year_built</code> since <code>home_age</code>
                captures the same signal more directly.
              </p>
            </div>

            <div style={{ marginBottom: "2rem" }}>
              <h3>6. Model Selection</h3>
              <p>
                Compare linear regression, Random Forest, and gradient boosting on validation data.
                Linear regression is interpretable (each feature's dollar impact is explicit) but less
                accurate. Gradient boosting achieves the lowest validation MAE but is harder to explain
                to sellers. The team selects gradient boosting for accuracy, with a linear model as a
                transparent baseline.
              </p>
            </div>

            <div style={{ marginBottom: "2rem" }}>
              <h3>7. Model Training</h3>
              <p>
                Split the 8,000-row training set and fit the gradient-boosted model. Use a fixed random
                seed (42) so results are reproducible. Monitor training and validation loss side by side
                — if validation loss starts rising while training loss falls, the model is overfitting.
              </p>
            </div>

            <div style={{ marginBottom: "2rem" }}>
              <h3>8. Model Evaluation</h3>
              <p>
                Evaluate on the 2,000-row held-out test set. Results:
              </p>
              <ul style={{ margin: "0.5rem 0 0 1.25rem", color: "var(--text-secondary)", lineHeight: "1.7" }}>
                <li><strong>MAE:</strong> $18,500 — average prediction error in dollars</li>
                <li><strong>RMSE:</strong> $28,400 — penalizes larger errors more heavily</li>
                <li><strong>R²:</strong> 0.86 — 86% of price variance explained by the model</li>
              </ul>
              <p>
                These are illustrative figures. The team confirms errors are evenly distributed across
                price ranges — the model does not systematically under-predict luxury homes.
              </p>
            </div>

            <div style={{ marginBottom: "2rem" }}>
              <h3>9. Deployment</h3>
              <p>
                Package the model as a REST API. The real-estate platform sends a home's features and
                receives a predicted price. Include input validation (reject negative square footage),
                versioning (track which model version served each prediction), and a fallback to the
                linear baseline if the primary model is unavailable.
              </p>
            </div>

            <div>
              <h3>10. Monitoring & Continuous Improvement</h3>
              <p>
                Track live MAE weekly. Monitor input distributions — if the average square footage of
                homes being scored shifts significantly, the market may be changing. When live MAE
                exceeds $25,000 for two consecutive weeks, retrain on the most recent 12 months of sales
                data and redeploy.
              </p>
            </div>
          </ArticleSection>
        </SectionReveal>

        <SectionReveal delay={500}>
          <ArticleSection
            index="04"
            title="Important Concepts"
            id="important-concepts"
            description="
            Core machine learning ideas explained simply, using the house-price example throughout."
          >
            <div style={{ marginBottom: "2rem" }}>
              <h3>Training vs inference</h3>
              <p>
                <strong>Training</strong> is the learning phase: the model sees input features and
                known outcomes, adjusting its internal parameters to minimize error. <strong>Inference</strong>
                is the prediction phase: the trained model receives new home attributes and outputs a
                price estimate. Training happens once (or periodically); inference happens every time a
                user requests a prediction.
              </p>
            </div>

            <div style={{ marginBottom: "2rem" }}>
              <h3>Training vs validation vs test datasets</h3>
              <p>
                The data is split into three disjoint sets:
              </p>
              <ul style={{ margin: "0.5rem 0 0 1.25rem", color: "var(--text-secondary)", lineHeight: "1.7" }}>
                <li><strong>Training set</strong> (8,000 homes): used to fit the model.</li>
                <li><strong>Validation set</strong> (1,000 homes): used to compare models and tune settings without touching the test data.</li>
                <li><strong>Test set</strong> (2,000 homes): held out completely until the final evaluation, simulating unseen real-world data.</li>
              </ul>
            </div>

            <div style={{ marginBottom: "2rem" }}>
              <h3>Overfitting and underfitting</h3>
              <p>
                <strong>Overfitting:</strong> the model memorizes the training data, including noise.
                It achieves near-zero training error but poor test error — for example, learning that
                ""homes sold on a Tuesday cost more"" because of a quirk in the training set. <strong>Underfitting:</strong>
                the model is too simple to capture real patterns — a linear model that cannot account
                for the non-linear relationship between size and price.
              </p>
            </div>

            <div style={{ marginBottom: "2rem" }}>
              <h3>Data leakage</h3>
              <p>
                Data leakage occurs when information from outside the training dataset — or from the
                future — enters the model. Example: including ""days_on_market"" as a feature. Homes
                that sell quickly often have days_on_market close to zero, which correlates with price
                but is only known after the sale. A model using this feature would appear highly
                accurate in training but fail in production because the feature is unavailable at
                prediction time.
              </p>
            </div>

            <div style={{ marginBottom: "2rem" }}>
              <h3>Model generalization</h3>
              <p>
                Generalization is the model's ability to perform well on data it has never seen. A
                model that generalizes predicts prices accurately for homes in neighborhoods not well
                represented in the training data. Generalization is the goal of the entire lifecycle.
              </p>
            </div>

            <div style={{ marginBottom: "2rem" }}>
              <h3>Model drift</h3>
              <p>
                Model drift happens when the relationship between inputs and outputs changes over time.
                Interest rates rise, buyer preferences shift, and a model trained on 2023 sales data
                becomes less accurate in 2025. Drift is detected through monitoring — rising MAE on live
                predictions signals it is time to retrain.
              </p>
            </div>

            <div>
              <h3>Retraining</h3>
              <p>
                Retraining is the process of fitting a new model on updated data. It is not a sign of
                failure — it is standard practice. The team retrains when drift is detected, on a fixed
                schedule, or when new data becomes available. Each retraining cycle re-enters the
                lifecycle at data preparation and proceeds through evaluation before redeployment.
              </p>
            </div>
          </ArticleSection>
        </SectionReveal>

        <SectionReveal delay={600}>
          <ArticleSection
            index="05"
            title="Common Misconceptions"
            id="misconceptions"
            description="
            Five common misunderstandings about machine learning development, and the reality behind them."
          >
            <div className="misconceptions-grid">
              <div className="misconception-card">
                <div className="misconception-header">
                  <span className="misconception-badge misconception-badge--myth">Myth</span>
                  <h3 className="misconception-title">"More data always means a better model."</h3>
                </div>
                <div className="misconception-body">
                  More data helps only if it is relevant and representative. Ten million records with
                  systematic bias or label errors can produce a worse model than ten thousand clean,
                  well-labeled records. Data quality and relevance matter more than raw volume.
                </div>
              </div>
              <div className="misconception-card">
                <div className="misconception-header">
                  <span className="misconception-badge misconception-badge--myth">Myth</span>
                  <h3 className="misconception-title">"The best algorithm wins."</h3>
                </div>
                <div className="misconception-body">
                  Feature engineering and data quality typically matter more than algorithm choice. A
                  simple model trained on excellent features often outperforms a complex model on poor
                  features. The right algorithm balances accuracy, interpretability, and cost.
                </div>
              </div>
              <div className="misconception-card">
                <div className="misconception-header">
                  <span className="misconception-badge misconception-badge--myth">Myth</span>
                  <h3 className="misconception-title">"High training accuracy means the model is good."</h3>
                </div>
                <div className="misconception-body">
                  Training accuracy measures performance on data the model has already seen. A model can
                  memorize training data and fail completely on new data. What matters is held-out test
                  performance and real-world behavior after deployment.
                </div>
              </div>
              <div className="misconception-card">
                <div className="misconception-header">
                  <span className="misconception-badge misconception-badge--myth">Myth</span>
                  <h3 className="misconception-title">"Deployment is the end of the project."</h3>
                </div>
                <div className="misconception-body">
                  Deployment is the beginning of operation. Models degrade as data distributions change.
                  Without monitoring and retraining, a deployed model's accuracy silently declines over
                  time.
                </div>
              </div>
              <div className="misconception-card">
                <div className="misconception-header">
                  <span className="misconception-badge misconception-badge--myth">Myth</span>
                  <h3 className="misconception-title">"ML development is mostly modeling."</h3>
                </div>
                <div className="misconception-body">
                  In practice, most effort goes into data collection, cleaning, feature engineering,
                  evaluation, and monitoring infrastructure. Model training is often a small fraction of
                  the total work.
                </div>
              </div>
            </div>
          </ArticleSection>
        </SectionReveal>

        <SectionReveal delay={700}>
          <KeyTakeaways
            takeaways={[
              {
                label: "ML is a lifecycle, not a single step.",
                text: "Training is only one of ten stages. Problem definition, data preparation, evaluation, deployment, and monitoring are equally important.",
              },
              {
                label: "Evaluation on unseen data is non-negotiable.",
                text: "Never judge a model by training performance. Use a held-out test set and metrics such as MAE and RMSE that match the problem.",
              },
              {
                label: "The lifecycle is iterative.",
                text: "Monitoring feeds back into earlier stages. Be prepared to revisit problem definition, data, or features as you learn.",
              },
              {
                label: "Data leakage silently invalidates models.",
                text: "Features that encode future or target information make models look perfect in training and fail in production.",
              },
              {
                label: "Deployed models require maintenance.",
                text: "Model drift is inevitable. Monitoring and retraining keep a model accurate after it reaches users.",
              },
            ]}
          />
        </SectionReveal>

        <SectionReveal delay={800}>
          <NextArticleCard nextArticle={nextArticle} />
        </SectionReveal>

        <SectionReveal delay={900}>
          <ReferencesList references={references} />
        </SectionReveal>

        <hr className="article-divider" aria-hidden="true" />
        </ArticleHighlighter>
      </ArticleLayout>
  );
}
