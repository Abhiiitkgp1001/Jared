from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import decode_access_token
from app.models.models import Recruiter

# HTTPBearer extracts the JWT token from the Authorization header
# Authorization: Bearer <token>
bearer_scheme = HTTPBearer()


def get_current_recruiter(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db)
) -> Recruiter:
    # extract the token from the Authorization header
    token = credentials.credentials

    # decode and verify the token
    payload = decode_access_token(token)

    # if token is invalid or expired, reject the request
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token"
        )

    # get the recruiter ID from the token payload
    # sub (subject) is the recruiter ID we set when creating the token
    recruiter_id = payload.get("sub")
    if not recruiter_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload"
        )

    # look up the recruiter in the database
    recruiter = db.query(Recruiter).filter(Recruiter.id == recruiter_id).first()
    if not recruiter:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Recruiter not found"
        )

    # return the recruiter object so routes can use it directly
    return recruiter