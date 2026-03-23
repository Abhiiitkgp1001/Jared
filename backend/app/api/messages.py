from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.dependencies import get_current_recruiter
from app.models.models import Recruiter, CandidateEnrollment
from pydantic import BaseModel
import nylas
import logging
from app.core.config import settings

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/enrollments", tags=["messages"])


class ReplyPayload(BaseModel):
    subject: str
    body: str
    # nylas_message_id is used to thread the reply correctly
    # so it appears as a reply in the candidate's inbox
    # not a new email
    nylas_message_id: str = None


@router.post("/{enrollment_id}/reply")
def send_reply(
    enrollment_id: str,
    payload: ReplyPayload,
    db: Session = Depends(get_db),
    recruiter: Recruiter = Depends(get_current_recruiter)
):
    # get the enrollment and verify it belongs to the logged in recruiter
    enrollment = db.query(CandidateEnrollment).join(
        CandidateEnrollment.sequence
    ).filter(
        CandidateEnrollment.id == enrollment_id,
    ).first()

    if not enrollment:
        raise HTTPException(status_code=404, detail="Enrollment not found")

    # make sure the recruiter has connected their Gmail
    if not recruiter.nylas_grant_id:
        raise HTTPException(status_code=400, detail="Gmail not connected")

    try:
        client = nylas.Client(api_key=settings.NYLAS_API_KEY)

        # build the message
        message = {
            "subject": payload.subject,
            "body": payload.body,
            "to": [{"email": enrollment.candidate_email, "name": enrollment.candidate_name or ""}],
        }

        # if nylas_message_id is provided, thread the reply correctly
        if payload.nylas_message_id:
            message["reply_to_message_id"] = payload.nylas_message_id

        client.messages.send(recruiter.nylas_grant_id, request_body=message)

        logger.info(f"Reply sent to {enrollment.candidate_email} by recruiter {recruiter.email}")
        return {"sent": True, "to": enrollment.candidate_email}

    except Exception as e:
        logger.error(f"Failed to send reply: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to send reply: {str(e)}")