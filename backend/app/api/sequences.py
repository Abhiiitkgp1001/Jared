from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.dependencies import get_current_recruiter
from app.models.models import Recruiter, Sequence, SequenceStep, CandidateEnrollment
from app.workers.tasks import send_sequence_step
from pydantic import BaseModel
from typing import List

router = APIRouter(prefix="/sequences", tags=["sequences"])


class SequenceCreate(BaseModel):
    # only name required at creation time
    # steps are added separately
    name: str


class StepPayload(BaseModel):
    subject: str
    html_body: str
    delay_minutes: int = 0


@router.post("")
def create_sequence(
    payload: SequenceCreate,
    db: Session = Depends(get_db),
    recruiter: Recruiter = Depends(get_current_recruiter)
):
    # create sequence with name only
    # steps and candidates are added separately
    sequence = Sequence(
        recruiter_id=recruiter.id,
        name=payload.name,
        is_active=False
    )
    db.add(sequence)
    db.commit()
    db.refresh(sequence)
    return {"id": sequence.id, "name": sequence.name, "is_active": sequence.is_active}


@router.post("/{sequence_id}/steps")
def add_steps(
    sequence_id: str,
    steps: List[StepPayload],
    db: Session = Depends(get_db),
    recruiter: Recruiter = Depends(get_current_recruiter)
):
    sequence = db.query(Sequence).filter(
        Sequence.id == sequence_id,
        Sequence.recruiter_id == recruiter.id
    ).first()

    if not sequence:
        raise HTTPException(status_code=404, detail="Sequence not found")

    if sequence.is_active:
        raise HTTPException(status_code=400, detail="Cannot add steps to an active sequence")

    # delete existing steps before adding new ones
    # this allows the recruiter to update steps before starting
    db.query(SequenceStep).filter(
        SequenceStep.sequence_id == sequence_id
    ).delete()

    # add the new steps
    for i, step in enumerate(steps):
        db.add(SequenceStep(
            sequence_id=sequence_id,
            step_order=i,
            subject=step.subject,
            html_body=step.html_body,
            delay_minutes=step.delay_minutes,
        ))

    db.commit()
    return {"sequence_id": sequence_id, "steps_added": len(steps)}


@router.post("/{sequence_id}/start")
def start_sequence(
    sequence_id: str,
    db: Session = Depends(get_db),
    recruiter: Recruiter = Depends(get_current_recruiter)
):
    sequence = db.query(Sequence).filter(
        Sequence.id == sequence_id,
        Sequence.recruiter_id == recruiter.id
    ).first()

    if not sequence:
        raise HTTPException(status_code=404, detail="Sequence not found")

    if sequence.is_active:
        raise HTTPException(status_code=400, detail="Sequence already started")

    # make sure sequence has steps before starting
    if not sequence.steps:
        raise HTTPException(status_code=400, detail="Sequence has no steps, add steps before starting")

    # make sure sequence has candidates before starting
    if not sequence.candidates:
        raise HTTPException(status_code=400, detail="Sequence has no candidates, upload candidates before starting")

    # mark sequence as active
    sequence.is_active = True
    db.commit()

    # kick off first email for all enrolled candidates
    candidates = db.query(CandidateEnrollment).filter(
        CandidateEnrollment.sequence_id == sequence_id,
        CandidateEnrollment.state == "enrolled"
    ).all()

    for candidate in candidates:
        # countdown=0 means send first email immediately
        send_sequence_step.apply_async(args=[candidate.id, 0], countdown=0)

    return {"started": True, "candidates_queued": len(candidates)}


@router.get("")
def get_sequences(
    db: Session = Depends(get_db),
    recruiter: Recruiter = Depends(get_current_recruiter)
):
    sequences = db.query(Sequence)\
        .filter(Sequence.recruiter_id == recruiter.id)\
        .all()

    return [
        {
            "id": s.id,
            "name": s.name,
            "is_active": s.is_active,
            "step_count": len(s.steps),
            "candidate_count": len(s.candidates)
        }
        for s in sequences
    ]


@router.get("/{sequence_id}")
def get_sequence(
    sequence_id: str,
    db: Session = Depends(get_db),
    recruiter: Recruiter = Depends(get_current_recruiter)
):
    sequence = db.query(Sequence).filter(
        Sequence.id == sequence_id,
        Sequence.recruiter_id == recruiter.id
    ).first()

    if not sequence:
        raise HTTPException(status_code=404, detail="Sequence not found")

    return {
        "id": sequence.id,
        "name": sequence.name,
        "is_active": sequence.is_active,
        "steps": [
            {
                "id": step.id,
                "step_order": step.step_order,
                "subject": step.subject,
                "html_body": step.html_body,
                "delay_minutes": step.delay_minutes
            }
            for step in sequence.steps
        ]
    }


@router.delete("/{sequence_id}")
def delete_sequence(
    sequence_id: str,
    db: Session = Depends(get_db),
    recruiter: Recruiter = Depends(get_current_recruiter)
):
    sequence = db.query(Sequence).filter(
        Sequence.id == sequence_id,
        Sequence.recruiter_id == recruiter.id
    ).first()

    if not sequence:
        raise HTTPException(status_code=404, detail="Sequence not found")

    db.delete(sequence)
    db.commit()
    return {"deleted": True}