from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.dependencies import get_current_recruiter
from app.core.security import hash_password, verify_password, create_access_token
from app.models.models import Recruiter
from pydantic import BaseModel

# APIRouter groups related routes together
# prefix="/auth" means all routes here start with /auth (e.g. /auth/register)
# tags=["auth"] groups them together in the API docs at /docs
router = APIRouter(prefix="/auth", tags=["auth"])


# Pydantic models validate the incoming request body
# if the request is missing email or password, FastAPI automatically
# returns a 422 error before our code even runs
class RegisterPayload(BaseModel):
    email: str
    password: str

class LoginPayload(BaseModel):
    email: str
    password: str


@router.post("/register")
def register(payload: RegisterPayload, db: Session = Depends(get_db)):
    # Depends(get_db) tells FastAPI to inject a database session
    # into this function automatically on every request

    # check if a recruiter with this email already exists
    existing = db.query(Recruiter).filter(Recruiter.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    # create the recruiter with a hashed password
    # we never store the plain text password
    recruiter = Recruiter(
        email=payload.email,
        password_hash=hash_password(payload.password)
    )

    # add to session, commit to database, refresh to get auto-generated fields
    db.add(recruiter)
    db.commit()
    db.refresh(recruiter)

    # generate a JWT token so the recruiter is logged in immediately after registering
    # {"sub": recruiter.id} — sub (subject) identifies who the token belongs to
    token = create_access_token({"sub": recruiter.id})
    return {"token": token, "recruiter_id": recruiter.id}


@router.post("/login")
def login(payload: LoginPayload, db: Session = Depends(get_db)):
    # look up the recruiter by email
    recruiter = db.query(Recruiter).filter(Recruiter.email == payload.email).first()

    # deliberately use the same error message for both wrong email and wrong password
    # this is a security best practice — attackers should not be able to tell
    # whether the email exists or the password is wrong
    if not recruiter or not verify_password(payload.password, recruiter.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    # generate and return a JWT token
    token = create_access_token({"sub": recruiter.id})
    return {"token": token, "recruiter_id": recruiter.id}

@router.get("/me")
def get_me(recruiter: Recruiter = Depends(get_current_recruiter)):
    # protected route — only accessible with a valid JWT token
    # get_current_recruiter extracts and verifies the token automatically
    return {"id": recruiter.id, "email": recruiter.email}