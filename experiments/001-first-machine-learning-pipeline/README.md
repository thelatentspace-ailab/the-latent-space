# Experiment 001 — Building Your First End-to-End Machine Learning Pipeline

**The Latent Space AI Lab** — Machine Learning Foundations

From raw data to predictions: a hands-on regression experiment that walks through the complete machine learning workflow, step by step.

---

## Overview

This experiment introduces beginners to the end-to-end machine learning pipeline using the California Housing dataset. You will load real data, explore it statistically and visually, split it into training and test sets, train a linear regression model, make predictions, and evaluate performance with standard metrics (MAE, MSE, RMSE, R²).

No prior machine learning experience is required — only basic familiarity with Python.

---

## Experiment details

| Field | Value |
|-------|-------|
| Experiment | 001 |
| Title | Building Your First End-to-End Machine Learning Pipeline |
| Subtitle | From Raw Data to Predictions — Understanding How Machine Learning Works Through a Practical Regression Experiment |
| Category | Machine Learning Foundations |
| Difficulty | Beginner |
| Estimated time | 45–60 minutes |
| Primary language | Python |
| Environment | Google Colab / Jupyter Notebook |
| Dataset | California Housing (scikit-learn) |
| Target variable | Median house value |

---

## Learning objectives

By completing this experiment, you will be able to:

1. Recognise what a machine learning dataset looks like.
2. Explore and understand data using statistics and visualisation.
3. Prepare data for machine learning, including train/test splitting.
4. Distinguish features from the target variable.
5. Explain why training and testing datasets must be separated.
6. Fit a linear regression model and interpret what it has learned.
7. Generate predictions on unseen data.
8. Evaluate model performance using MAE, MSE, RMSE, and R².
9. Recognise that a trained model is not necessarily a good model.
10. Identify the limitations of a basic ML pipeline.

---

## Prerequisites

- Basic Python (variables, functions, lists, dictionaries).
- No prior machine learning, statistics, or scikit-learn knowledge assumed.

---

## Dataset

**California Housing** (scikit-learn `fetch_california_housing`).

- **Origin:** Derived from the 1990 U.S. Census, published in Pace and Barry (1997).
- **Each observation:** One block group (a geographic unit) in California.
- **Features:** Median income, house age, average rooms, average bedrooms, population, average occupancy, latitude, longitude.
- **Target:** Median house value, in units of $100,000.
- **Dimensions:** 20,640 observations × 9 columns (8 features + 1 target).

### Important limitations

- This is historical data (1990s California) — not current market data.
- It is an educational dataset, not a real estate valuation tool.
- Block-group aggregation masks neighbourhood-level variation.
- Geographic features can encode historical patterns of segregation and unequal investment.

Do not use the model built here for financial or housing decisions.

---

## Notebook contents

| Section | Title |
|---------|-------|
| 00 | Welcome to TLS |
| 01 | The Big Picture |
| 02 | Environment Setup |
| 03 | Understanding the Data |
| 04 | Exploratory Data Analysis |
| 05 | Data Preparation |
| 06 | Model Selection |
| 07 | Training the Model |
| 08 | Making Predictions |
| 09 | Evaluating the Model |
| 10 | Visualising Model Performance |
| 11 | What Did We Learn? |
| 12 | Challenge Yourself |
| 13 | Conclusion |

---

## How to run

### Option A — Google Colab (recommended)

Open the notebook directly in Google Colab. No installation required.

[Open in Google Colab](https://colab.research.google.com/github/thelatentspace-ailab/the-latent-space/blob/main/experiments/001-first-machine-learning-pipeline/notebook.ipynb)

> Note: Colab will fetch the notebook from GitHub. If the file has not yet been published to the repository, the link will resolve once the file is pushed.

### Option B — Run locally

```bash
# Clone the repository
git clone https://github.com/thelatentspace-ailab/the-latent-space.git
cd the-latent-space

# Navigate to the experiment directory
cd experiments/001-first-machine-learning-pipeline

# Install dependencies (Python 3.8+)
pip install numpy pandas matplotlib seaborn scikit-learn jupyter

# Launch Jupyter
jupyter notebook notebook.ipynb
```

All dependencies are free and open source. No paid services or external APIs are required.

---

## Technologies used

- Python 3
- NumPy
- Pandas
- Matplotlib
- Seaborn
- Scikit-learn

---

## Connection to Publication 001

This experiment is the hands-on companion to TLS Publication 001:

[*From Data to Intelligence: Understanding the Machine Learning Development Life Cycle*](/articles/ml-development-lifecycle)

The publication explains the ten-stage ML development lifecycle conceptually; this experiment implements the first eight stages in code. Read the publication first for the conceptual framework, then work through this notebook to see it in practice.

---

## License

Educational use only. Free to access, modify, and share.

---

The Latent Space AI Lab — Independent AI Research & Experimentation
