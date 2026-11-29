"""
seed_data.py — Pre-populated realistic demo profile for instant testing
Run: python seed_data.py
"""
import sys
import os
sys.path.insert(0, os.path.dirname(__file__))

from database import SessionLocal, init_db
from models import UserProfile, RoadmapItem, Project, Assessment
import json

DEMO_PROFILE = {
    "name": "Alex Chen",
    "email": "alex.chen.demo@pathfinder.ai",
    "degree": "Bachelor of Science",
    "major": "Computer Science",
    "current_year": 2,
    "graduation_year": 2026,
    "skills": [
        {"name": "Python", "proficiency": "intermediate"},
        {"name": "JavaScript", "proficiency": "beginner"},
        {"name": "React", "proficiency": "beginner"},
        {"name": "Basic Math/Statistics", "proficiency": "intermediate"},
        {"name": "HTML/CSS", "proficiency": "intermediate"},
    ],
    "interests": ["AI/ML", "Web Systems", "Data"],
    "target_role": "Not Sure",
    "weekly_hours": 10,
    "target_weeks": 12,
    "resume_text": "CS student with Python experience from coursework. Built a basic Flask web app. Familiar with Pandas for data analysis assignments.",
    "selected_career_path": "AI/ML Engineer",
    "readiness_score": 24.0,
    "streak_days": 3,
    "total_hours_logged": 7.5,
}


def seed():
    init_db()
    db = SessionLocal()
    try:
        # Check if demo already exists
        existing = db.query(UserProfile).filter_by(email=DEMO_PROFILE["email"]).first()
        if existing:
            print(f"Demo profile already exists (id={existing.id}). Skipping.")
            return existing.id

        profile = UserProfile(
            name=DEMO_PROFILE["name"],
            email=DEMO_PROFILE["email"],
            degree=DEMO_PROFILE["degree"],
            major=DEMO_PROFILE["major"],
            current_year=DEMO_PROFILE["current_year"],
            graduation_year=DEMO_PROFILE["graduation_year"],
            skills=DEMO_PROFILE["skills"],
            interests=DEMO_PROFILE["interests"],
            target_role=DEMO_PROFILE["target_role"],
            weekly_hours=DEMO_PROFILE["weekly_hours"],
            target_weeks=DEMO_PROFILE["target_weeks"],
            resume_text=DEMO_PROFILE["resume_text"],
            selected_career_path=DEMO_PROFILE["selected_career_path"],
            readiness_score=DEMO_PROFILE["readiness_score"],
            streak_days=DEMO_PROFILE["streak_days"],
            total_hours_logged=DEMO_PROFILE["total_hours_logged"],
        )
        db.add(profile)
        db.flush()
        uid = profile.id

        # Add skill gap data
        profile.skill_gap_data = {
            "summary": "Strong Python fundamentals and mathematical intuition for AI/ML concepts. Critical gaps in deep learning frameworks, SQL/databases, and MLOps/deployment practices.",
            "radar_data": [
                {"skill": "Programming", "current": 55, "target": 90},
                {"skill": "ML/Math", "current": 45, "target": 95},
                {"skill": "Deep Learning", "current": 10, "target": 85},
                {"skill": "Data Engineering", "current": 15, "target": 80},
                {"skill": "MLOps/Deploy", "current": 5, "target": 70},
                {"skill": "Research Skills", "current": 30, "target": 75},
            ],
            "skill_categories": [
                {"name": "Python", "status": "needs_depth", "current": 55, "target": 90},
                {"name": "Linear Algebra", "status": "needs_depth", "current": 45, "target": 85},
                {"name": "PyTorch/TensorFlow", "status": "critical_gap", "current": 10, "target": 90},
                {"name": "SQL / Databases", "status": "critical_gap", "current": 15, "target": 80},
                {"name": "MLOps / Docker", "status": "critical_gap", "current": 5, "target": 75},
                {"name": "Statistics", "status": "needs_depth", "current": 40, "target": 85},
                {"name": "Git Workflows", "status": "needs_depth", "current": 35, "target": 80},
            ],
            "bottleneck": "Deep learning frameworks (PyTorch/TensorFlow) and MLOps deployment are the primary blockers. Without these, you can't ship ML models to production.",
        }

        # Seed some roadmap items (weeks 1-4 pre-populated)
        roadmap_weeks = [
            {
                "week_number": 1,
                "phase_title": "Foundation Sprint",
                "focus_topic": "Python for ML + NumPy/Pandas",
                "estimated_hours": 10,
                "tasks": [
                    {"id": "1-1", "title": "Complete NumPy array operations (broadcasting, indexing)", "completed": True},
                    {"id": "1-2", "title": "Master Pandas: DataFrames, groupby, merge, pivot tables", "completed": True},
                    {"id": "1-3", "title": "EDA on a Kaggle dataset — produce 5 insights with visualizations", "completed": False},
                ],
                "resources": [
                    {"title": "NumPy Quickstart", "url": "https://numpy.org/doc/stable/user/quickstart.html", "type": "docs"},
                    {"title": "Pandas 10 Minutes", "url": "https://pandas.pydata.org/docs/user_guide/10min.html", "type": "docs"},
                ],
            },
            {
                "week_number": 2,
                "phase_title": "Foundation Sprint",
                "focus_topic": "Statistics & Linear Algebra for ML",
                "estimated_hours": 10,
                "tasks": [
                    {"id": "2-1", "title": "Review probability distributions (normal, Bernoulli, Poisson)", "completed": False},
                    {"id": "2-2", "title": "Study matrix operations — dot products, eigenvalues (3B1B videos)", "completed": False},
                    {"id": "2-3", "title": "Implement linear regression from scratch in NumPy", "completed": False},
                ],
                "resources": [
                    {"title": "3Blue1Brown Linear Algebra", "url": "https://www.3blue1brown.com/topics/linear-algebra", "type": "video"},
                    {"title": "StatQuest Statistics", "url": "https://www.youtube.com/c/joshstarmer", "type": "video"},
                ],
            },
            {
                "week_number": 3,
                "phase_title": "ML Fundamentals",
                "focus_topic": "Scikit-learn & Classical ML Models",
                "estimated_hours": 10,
                "tasks": [
                    {"id": "3-1", "title": "Train and evaluate: Linear Regression, Logistic Regression, Decision Trees", "completed": False},
                    {"id": "3-2", "title": "Learn cross-validation, train/val/test splits, bias-variance tradeoff", "completed": False},
                    {"id": "3-3", "title": "Complete Titanic Kaggle competition using scikit-learn pipeline", "completed": False},
                ],
                "resources": [
                    {"title": "Scikit-learn User Guide", "url": "https://scikit-learn.org/stable/user_guide.html", "type": "docs"},
                    {"title": "Kaggle Titanic Tutorial", "url": "https://www.kaggle.com/competitions/titanic", "type": "interactive"},
                ],
            },
        ]
        for w in roadmap_weeks:
            item = RoadmapItem(user_id=uid, **w)
            db.add(item)

        # Seed projects
        projects_data = [
            {
                "tier": "starter",
                "title": "Sentiment Analyzer Web App",
                "problem_statement": "Build a web app that analyzes the sentiment of user-submitted text (tweets, reviews) using a trained ML model, displaying confidence scores and word-level highlights.",
                "tech_stack": ["Python", "scikit-learn", "FastAPI", "React", "Tailwind CSS"],
                "skills_practiced": ["Text preprocessing", "TF-IDF vectorization", "Model training", "REST API", "Frontend integration"],
                "architecture_steps": [
                    "Train sentiment classifier on IMDB dataset using scikit-learn (Naive Bayes + TF-IDF)",
                    "Serialize model with joblib for fast loading",
                    "Build FastAPI endpoint: POST /analyze returning sentiment + confidence",
                    "Create React UI with text input, loading state, and color-coded result",
                    "Deploy to Hugging Face Spaces (free ML hosting)",
                ],
                "resume_bullet": "Shipped sentiment analysis web app using scikit-learn + FastAPI + React; trained TF-IDF/Naive Bayes classifier on 50K IMDB reviews, achieving 89% test accuracy",
                "status": "in_progress",
            },
            {
                "tier": "intermediate",
                "title": "Real-Time Stock Price Predictor Dashboard",
                "problem_statement": "Dashboard that fetches live stock data, runs LSTM time-series predictions, and visualizes forecasts with confidence intervals and technical indicators.",
                "tech_stack": ["Python", "PyTorch", "yfinance", "FastAPI", "React", "Recharts"],
                "skills_practiced": ["LSTM neural networks", "Time series preprocessing", "PyTorch training loop", "Real-time data fetching", "Advanced charting"],
                "architecture_steps": [
                    "Fetch historical stock data using yfinance library",
                    "Preprocess time series: normalization, sequence windowing",
                    "Build and train LSTM model in PyTorch",
                    "Create FastAPI endpoints for predictions + live price updates",
                    "Build React dashboard with Recharts candlestick + prediction overlay",
                ],
                "resume_bullet": "Built LSTM-based stock prediction dashboard in PyTorch trained on 5-year historical data; integrated live yfinance feed with React/Recharts visualization, achieving 73% directional accuracy",
                "status": "not_started",
            },
            {
                "tier": "capstone",
                "title": "MultiModal RAG Research Assistant",
                "problem_statement": "Production-grade RAG (Retrieval-Augmented Generation) system that ingests academic PDFs, indexes them in a vector database, and answers research questions with citations, source highlights, and confidence scores.",
                "tech_stack": ["Python", "LangChain", "ChromaDB", "Gemini API", "FastAPI", "React", "Docker"],
                "skills_practiced": ["Vector databases", "Embedding models", "RAG architecture", "PDF parsing", "Production ML systems", "Docker deployment"],
                "architecture_steps": [
                    "Build PDF ingestion pipeline: parse → chunk → embed with Gemini text-embedding-004",
                    "Store embeddings in ChromaDB with metadata (page, section, source)",
                    "Implement semantic search: query embedding → cosine similarity → top-k retrieval",
                    "Build RAG prompt: inject retrieved chunks → generate cited answer with Gemini",
                    "Create FastAPI endpoints: upload PDF, query, get citations",
                    "Build React UI: PDF upload, chat interface, highlighted source viewer",
                    "Dockerize and deploy with docker-compose",
                ],
                "resume_bullet": "Architected production RAG research assistant processing 500+ academic PDFs; built custom embedding pipeline with ChromaDB + Gemini API, deployed with Docker Compose, achieving <2s p95 query latency",
                "status": "not_started",
            },
        ]
        for p_data in projects_data:
            proj = Project(user_id=uid, **p_data)
            db.add(proj)

        db.commit()
        print(f"✅ Demo profile seeded successfully! Profile ID: {uid}")
        print(f"   Name: {DEMO_PROFILE['name']}")
        print(f"   Email: {DEMO_PROFILE['email']}")
        print(f"   Career Path: {DEMO_PROFILE['selected_career_path']}")
        return uid
    except Exception as e:
        db.rollback()
        print(f"❌ Seed error: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
