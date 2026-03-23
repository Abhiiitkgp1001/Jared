import csv
import io
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.dependencies import get_current_recruiter
from app.models.models import Recruiter, Sequence, CandidateEnrollment
import datetime

# removed: from app.workers.tasks import send_sequence_step
# sending is now triggered by POST /sequences/{id}/start

router = APIRouter(prefix="/sequences", tags=["candidates"])


@router.post("/{sequence_id}/upload")
async def upload_candidates(
    sequence_id: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    recruiter: Recruiter = Depends(get_current_recruiter)
):
    # verify the sequence exists and belongs to the logged in recruiter
    sequence = db.query(Sequence).filter(
        Sequence.id == sequence_id,
        Sequence.recruiter_id == recruiter.id
    ).first()

    if not sequence:
        raise HTTPException(status_code=404, detail="Sequence not found")

    # verify the uploaded file is a CSV
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="File must be a CSV")

    # read the file contents
    content = await file.read()

    try:
        # decode bytes to string and parse as CSV
        reader = csv.DictReader(io.StringIO(content.decode("utf-8")))

        # CSV must have at least an "email" column
        # optionally a "name" column
        # e.g.
        # email,name
        # john@example.com,John Smith
        # jane@example.com,Jane Doe

        enrolled = []
        skipped = []

        for row in reader:
            email = row.get("email", "").strip().lower()
            name = row.get("name", "").strip()

            if not email:
                # skip rows with no email
                continue

            # check if this candidate is already enrolled in this sequence
            # avoid duplicate enrollments
            existing = db.query(CandidateEnrollment).filter(
                CandidateEnrollment.sequence_id == sequence_id,
                CandidateEnrollment.candidate_email == email
            ).first()

            if existing:
                skipped.append(email)
                continue

            # create the enrollment — state is "enrolled" until sequence is started
            # emails will only be sent when recruiter calls POST /sequences/{id}/start
            enrollment = CandidateEnrollment(
                sequence_id=sequence_id,
                candidate_email=email,
                candidate_name=name or None,
                state="enrolled",
                state_changed_at=datetime.datetime.utcnow()
            )
            db.add(enrollment)
            enrolled.append(email)

        db.commit()

        return {
            "enrolled": len(enrolled),
            "skipped": len(skipped),
            "enrolled_emails": enrolled,
            "skipped_emails": skipped
        }

    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=f"Failed to parse CSV: {str(e)}")


@router.get("/{sequence_id}/candidates")
def get_candidates(
    sequence_id: str,
    replied: bool = None,
    state: str = None,
    db: Session = Depends(get_db),
    recruiter: Recruiter = Depends(get_current_recruiter)
):
    sequence = db.query(Sequence).filter(
        Sequence.id == sequence_id,
        Sequence.recruiter_id == recruiter.id
    ).first()

    if not sequence:
        raise HTTPException(status_code=404, detail="Sequence not found")

    query = db.query(CandidateEnrollment).filter(
        CandidateEnrollment.sequence_id == sequence_id
    )

    if replied is not None:
        query = query.filter(CandidateEnrollment.replied == replied)

    if state is not None:
        query = query.filter(CandidateEnrollment.state == state)

    candidates = query.all()

    # build a lookup of enrollment_id -> candidate for referrer details
    enrollment_ids = [c.referred_by for c in candidates if c.referred_by]
    referrers = {}
    if enrollment_ids:
        referrer_enrollments = db.query(CandidateEnrollment).filter(
            CandidateEnrollment.id.in_(enrollment_ids)
        ).all()
        referrers = {e.id: e for e in referrer_enrollments}

    return [
        {
            "id": c.id,
            "email": c.candidate_email,
            "name": c.candidate_name,
            "state": c.state,
            "state_changed_at": c.state_changed_at,
            "current_step": c.current_step,
            "replied": c.replied,
            "referred_by": c.referred_by,
            "referrer": {
                "id": referrers[c.referred_by].id,
                "email": referrers[c.referred_by].candidate_email,
                "name": referrers[c.referred_by].candidate_name,
            } if c.referred_by and c.referred_by in referrers else None,
            # include all replies for this candidate
            "replies": [
                {
                    "id": r.id,
                    "body": r.body,
                    "sentiment": r.sentiment,
                    "received_at": r.received_at,
                    "nylas_message_id": r.nylas_message_id,
                }
                for r in c.replies
            ]
        }
        for c in candidates
    ]