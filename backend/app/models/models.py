from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, Text, Boolean
from sqlalchemy.orm import relationship
from app.core.database import Base
import uuid


def generate_uuid():
    # Using UUID as primary key instead of integer
    # Benefits:
    # - No sequential IDs exposed in URLs (security)
    # - Safe to generate IDs before inserting to DB
    # - Works well if we ever shard or merge databases
    return str(uuid.uuid4())


# -----------------------------------------------------------------------------
# Recruiter
# -----------------------------------------------------------------------------
# Represents the person using this app (the recruiter).
# Each recruiter has their own Gmail connected via Nylas,
# and owns all the sequences they create.
# -----------------------------------------------------------------------------
class Recruiter(Base):
    __tablename__ = "recruiters"

    id = Column(String, primary_key=True, default=generate_uuid)
    email = Column(String, unique=True, nullable=False)
    password_hash = Column(String, nullable=False)  # never store plain text passwords

    # nylas_grant_id is null until the recruiter connects their Gmail
    # once connected, this ID is used to send emails on their behalf via Nylas
    nylas_grant_id = Column(String, nullable=True)

    # one recruiter can have many sequences (e.g. "Outbound Q1", "Senior Engineers")
    sequences = relationship("Sequence", back_populates="recruiter", cascade="all, delete-orphan")


# -----------------------------------------------------------------------------
# Sequence
# -----------------------------------------------------------------------------
# A sequence is a series of emails sent to candidates automatically.
# e.g. "Day 1: intro email, Day 3: follow up, Day 7: last chance"
# Each sequence belongs to one recruiter.
# -----------------------------------------------------------------------------
class Sequence(Base):
    __tablename__ = "sequences"

    id = Column(String, primary_key=True, default=generate_uuid)

    # which recruiter owns this sequence
    recruiter_id = Column(String, ForeignKey("recruiters.id"), nullable=False)

    name = Column(String, nullable=False)  # e.g. "Senior Engineer Outreach"

    # whether the recruiter has started sending this sequence
    # False = not started yet, True = actively sending emails
    is_active = Column(Boolean, default=False)

    recruiter = relationship("Recruiter", back_populates="sequences")

    # steps are ordered by step_order (0, 1, 2 ...)
    # order_by here ensures steps always come back in the right order
    steps = relationship(
        "SequenceStep",
        back_populates="sequence",
        order_by="SequenceStep.step_order",
        cascade="all, delete-orphan"
    )

    # all candidates enrolled into this sequence
    candidates = relationship("CandidateEnrollment", back_populates="sequence", cascade="all, delete-orphan")


# -----------------------------------------------------------------------------
# SequenceStep
# -----------------------------------------------------------------------------
# One email in a sequence.
# A sequence has multiple steps e.g. step 0 = first email, step 1 = follow up.
# delay_minutes controls how long to wait before sending this step
# after the previous one. We treat days as minutes for demo speed.
# -----------------------------------------------------------------------------
class SequenceStep(Base):
    __tablename__ = "sequence_steps"

    id = Column(String, primary_key=True, default=generate_uuid)
    sequence_id = Column(String, ForeignKey("sequences.id"), nullable=False)

    # determines the order emails are sent in (0 = first, 1 = second etc.)
    step_order = Column(Integer, nullable=False)

    subject = Column(String, nullable=False)    # email subject line
    html_body = Column(Text, nullable=False)    # full HTML email body

    # how many minutes to wait after the previous step before sending this one
    # step 0 → delay = 0 (send immediately on enrollment)
    # step 1 → delay = 1440 (send 1 day later, represented as minutes)
    delay_minutes = Column(Integer, default=0)

    sequence = relationship("Sequence", back_populates="steps")


# -----------------------------------------------------------------------------
# CandidateEnrollment
# -----------------------------------------------------------------------------
# Represents one candidate being run through one sequence.
# This is the core table — it tracks where each candidate is
# in the sequence and what their current state is.
#
# State flow:
#   enrolled → email_sent → replied → interested / not_interested
#
# Once replied=True, the Celery worker stops sending further steps
# to that candidate.
# -----------------------------------------------------------------------------
class CandidateEnrollment(Base):
    __tablename__ = "candidate_enrollments"

    id = Column(String, primary_key=True, default=generate_uuid)
    sequence_id = Column(String, ForeignKey("sequences.id"), nullable=False)

    candidate_email = Column(String, nullable=False)
    candidate_name = Column(String, nullable=True)  # optional, parsed from CSV

    # which step the candidate is currently on (0-indexed)
    current_step = Column(Integer, default=0)

    # current state of this candidate in the sequence
    # possible values: enrolled, email_sent, replied, interested, not_interested
    # using String instead of Enum so we can add new states without a migration
    state = Column(String, default="enrolled")

    # tracks when the state last changed
    # useful for dashboard sorting and showing "replied 2 mins ago" etc.
    state_changed_at = Column(DateTime, nullable=True)

    # once True, Celery stops sending further emails to this candidate
    # set to True as soon as any reply is received from the candidate
    replied = Column(Boolean, default=False)

    # if this candidate was referred by another candidate,
    # we store the enrollment ID of the referrer here
    # this creates a self-referential relationship in the same table
    referred_by = Column(String, ForeignKey("candidate_enrollments.id"), nullable=True)

    sequence = relationship("Sequence", back_populates="candidates")

    # all replies received from this candidate
    replies = relationship("CandidateReply", back_populates="enrollment", cascade="all, delete-orphan")


# -----------------------------------------------------------------------------
# CandidateReply
# -----------------------------------------------------------------------------
# Stores the actual reply email received from a candidate.
# The reply is captured via a Nylas webhook when the candidate
# replies to any email in the sequence.
#
# The sentiment field is set by the OpenAI LLM classification:
#   - interested      → candidate wants to proceed
#   - not_interested  → candidate declines
#   - referral        → candidate refers someone else
#   - neutral         → anything else
#
# The recruiter can then reply directly from the app using
# the nylas_message_id to thread the reply correctly.
# -----------------------------------------------------------------------------
class CandidateReply(Base):
    __tablename__ = "candidate_replies"

    id = Column(String, primary_key=True, default=generate_uuid)
    enrollment_id = Column(String, ForeignKey("candidate_enrollments.id"), nullable=False)

    # Nylas message ID used to thread replies correctly
    # when the recruiter responds from the app
    nylas_message_id = Column(String, nullable=True)

    body = Column(Text, nullable=False)      # full text of the reply email

    # LLM-classified sentiment of the reply
    # set after OpenAI processes the reply body
    sentiment = Column(String, nullable=True)

    received_at = Column(DateTime, nullable=False)  # when the reply was received

    enrollment = relationship("CandidateEnrollment", back_populates="replies")