from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.config import settings
from app.core.dependencies import get_current_recruiter
from app.models.models import Recruiter
import nylas
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/nylas", tags=["nylas"])

# initialize the Nylas client with our API key
client = nylas.Client(api_key=settings.NYLAS_API_KEY)


@router.get("/auth-url")
def get_auth_url(recruiter: Recruiter = Depends(get_current_recruiter)):
    # generate the Gmail OAuth URL for the recruiter to visit
    # the recruiter clicks this URL, logs into Gmail, and grants access
    # Nylas handles the OAuth flow and redirects back to our callback
    url = client.auth.url_for_oauth2({
        "client_id": settings.NYLAS_CLIENT_ID,
        "redirect_uri": settings.NYLAS_REDIRECT_URI,
        "response_type": "code",
        "provider": "google",

        # pass the recruiter ID through state so we know who connected
        # after the OAuth redirect comes back
        "state": recruiter.id,
    })
    return {"url": url}

@router.post("/exchange")
def exchange_code(
    code: str,
    db: Session = Depends(get_db),
    recruiter: Recruiter = Depends(get_current_recruiter)
):
    # exchange the authorization code for a grant ID
    # called by the frontend after Nylas redirects back
    try:
        exchange = client.auth.exchange_code_for_token({
            "client_id": settings.NYLAS_CLIENT_ID,
            "redirect_uri": settings.NYLAS_REDIRECT_URI,
            "code": code,
        })

        grant_id = exchange.grant_id

        # save grant ID to recruiter
        recruiter.nylas_grant_id = grant_id
        db.commit()

        logger.info(f"Gmail connected for recruiter {recruiter.email}")
        return {"success": True, "grant_id": grant_id}

    except Exception as e:
        logger.error(f"Token exchange error: {e}")
        raise HTTPException(status_code=400, detail=f"Failed to connect Gmail: {str(e)}")


@router.get("/status")
def connection_status(recruiter: Recruiter = Depends(get_current_recruiter)):
    # check if the recruiter has connected their Gmail
    return {
        "connected": recruiter.nylas_grant_id is not None,
        "grant_id": recruiter.nylas_grant_id
    }