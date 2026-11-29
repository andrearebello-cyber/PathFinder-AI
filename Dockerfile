# ── PathFinder AI Unified Production Container ──────────────────────────────
FROM python:3.11-slim
WORKDIR /app

ENV PYTHONUNBUFFERED=1
ENV PORT=8000

# Install Python backend dependencies
COPY backend/requirements.txt ./backend/
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r ./backend/requirements.txt

# Copy backend code and pre-compiled React frontend
COPY backend/ ./backend/
COPY frontend/dist/ ./frontend/dist/

# Initialize and seed demo SQLite database
WORKDIR /app/backend
RUN python seed_data.py

EXPOSE 8000

# Start unified FastAPI server (serves API endpoints + React SPA)
CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}"]
