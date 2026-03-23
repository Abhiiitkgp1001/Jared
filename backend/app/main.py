import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api import auth, candidates, dashboard, messages, nylas_auth, nylas_webhooks, sequences

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s %(message)s"
)

app = FastAPI(
    title="Jared",
    description="Email sequence automation for recruiters",
    version="1.0.0"
)

# CORS allows the React frontend (localhost:3000) to talk to the backend
# without being blocked by the browser's same-origin policy
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# register routers
app.include_router(auth.router)
app.include_router(sequences.router)
app.include_router(candidates.router)
app.include_router(nylas_auth.router)
app.include_router(nylas_webhooks.router)
app.include_router(messages.router)
app.include_router(dashboard.router)

@app.get("/health")
def health():
    # simple endpoint to verify the server is running
    return {"status": "ok"}