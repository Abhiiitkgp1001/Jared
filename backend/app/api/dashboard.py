from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.dependencies import get_current_recruiter
from app.models.models import Recruiter, Sequence, CandidateEnrollment, CandidateReply
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/sequences/{sequence_id}")
def sequence_dashboard(
    sequence_id: str,
    db: Session = Depends(get_db),
    recruiter: Recruiter = Depends(get_current_recruiter)
):
    # verify sequence belongs to logged in recruiter
    sequence = db.query(Sequence).filter(
        Sequence.id == sequence_id,
        Sequence.recruiter_id == recruiter.id
    ).first()

    if not sequence:
        raise HTTPException(status_code=404, detail="Sequence not found")

    # get all enrollments for this sequence
    enrollments = db.query(CandidateEnrollment).filter(
        CandidateEnrollment.sequence_id == sequence_id
    ).all()

    # calculate analytics
    total = len(enrollments)
    sent = sum(1 for e in enrollments if e.state != "enrolled")
    replied = sum(1 for e in enrollments if e.replied)
    interested = sum(1 for e in enrollments if e.state == "interested")
    not_interested = sum(1 for e in enrollments if e.state == "not_interested")
    referrals = sum(1 for e in enrollments if e.referred_by is not None)

    # calculate reply rate and interest rate
    reply_rate = round((replied / total * 100), 1) if total > 0 else 0
    interest_rate = round((interested / replied * 100), 1) if replied > 0 else 0

    return {
        # sequence info
        "sequence": {
            "id": sequence.id,
            "name": sequence.name,
            "is_active": sequence.is_active,
            "step_count": len(sequence.steps),
        },

        # analytics summary
        "analytics": {
            "total": total,
            "sent": sent,
            "replied": replied,
            "interested": interested,
            "not_interested": not_interested,
            "referrals": referrals,
            "reply_rate": reply_rate,       # % of candidates who replied
            "interest_rate": interest_rate, # % of replies that were interested
        },

        # full candidate list with their current state and replies
        "candidates": [
            {
                "id": e.id,
                "email": e.candidate_email,
                "name": e.candidate_name,
                "state": e.state,
                "current_step": e.current_step,
                "replied": e.replied,
                "state_changed_at": e.state_changed_at,
                "referred_by": e.referred_by,
                "replies": [
                    {
                        "id": r.id,
                        "body": r.body,
                        "sentiment": r.sentiment,
                        "received_at": r.received_at,
                    }
                    for r in e.replies
                ]
            }
            for e in enrollments
        ]
    }


@router.get("/overview")
def overview(
    db: Session = Depends(get_db),
    recruiter: Recruiter = Depends(get_current_recruiter)
):
    # get all sequences for this recruiter
    sequences = db.query(Sequence).filter(
        Sequence.recruiter_id == recruiter.id
    ).all()

    result = []
    for sequence in sequences:
        enrollments = sequence.candidates
        total = len(enrollments)
        replied = sum(1 for e in enrollments if e.replied)
        interested = sum(1 for e in enrollments if e.state == "interested")

        result.append({
            "id": sequence.id,
            "name": sequence.name,
            "is_active": sequence.is_active,
            "total": total,
            "sent": sum(1 for e in enrollments if e.state != "enrolled"),
            "replied": replied,
            "interested": interested,
            "reply_rate": round((replied / total * 100), 1) if total > 0 else 0,
        })

    return {
        "recruiter": recruiter.email,
        "total_sequences": len(sequences),
        "sequences": result
    }