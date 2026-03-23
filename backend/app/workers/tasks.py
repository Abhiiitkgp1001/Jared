from app.workers.celery_app import celery_app
from app.core.database import SessionLocal
from app.core.config import settings
from app.models.models import CandidateEnrollment, Sequence, SequenceStep
import datetime
import logging
import nylas

logger = logging.getLogger(__name__)


@celery_app.task(bind=True, max_retries=3)
def send_sequence_step(self, enrollment_id: str, step_index: int):
    # bind=True gives us access to self (the task instance)
    # max_retries=3 means if the task fails, retry up to 3 times

    # create a new database session for this task
    # each celery task runs in its own thread so needs its own session
    db = SessionLocal()

    try:
        enrollment = db.query(CandidateEnrollment).get(enrollment_id)

        if not enrollment:
            logger.error(f"Enrollment {enrollment_id} not found")
            return

        # stop sending if candidate has already replied
        # this is the core logic that halts follow-ups on reply
        if enrollment.replied:
            logger.info(f"Candidate {enrollment.candidate_email} already replied, stopping sequence")
            return

        # get all steps for this sequence in order
        steps = db.query(SequenceStep)\
            .filter(SequenceStep.sequence_id == enrollment.sequence_id)\
            .order_by(SequenceStep.step_order)\
            .all()

        # check if we have reached the end of the sequence
        if step_index >= len(steps):
            logger.info(f"Sequence complete for {enrollment.candidate_email}")
            return

        step = steps[step_index]
        sequence = db.query(Sequence).get(enrollment.sequence_id)
        recruiter = sequence.recruiter

        # send the email via Nylas
        _send_email(
            grant_id=recruiter.nylas_grant_id,
            to_email=enrollment.candidate_email,
            to_name=enrollment.candidate_name or "Candidate",
            subject=step.subject,
            html_body=step.html_body,
        )

        logger.info(f"Sent step {step_index} to {enrollment.candidate_email}")

        # update candidate state and current step
        enrollment.state = "email_sent"
        enrollment.current_step = step_index
        enrollment.state_changed_at = datetime.datetime.now()
        db.commit()

        # schedule the next step if there is one
        next_index = step_index + 1
        if next_index < len(steps):
            next_step = steps[next_index]

            # delay_minutes is treated as minutes (representing days in demo)
            # countdown is in seconds so we multiply by 60
            send_sequence_step.apply_async(
                args=[enrollment_id, next_index],
                countdown=next_step.delay_minutes * 60
            )
            logger.info(f"Scheduled step {next_index} for {enrollment.candidate_email} in {next_step.delay_minutes} minutes")

    except Exception as e:
        db.rollback()
        logger.error(f"Failed to send step {step_index} to {enrollment_id}: {e}")
        # retry the task with exponential backoff
        # 60s, 120s, 240s between retries
        raise self.retry(exc=e, countdown=60 * (2 ** self.request.retries))
    finally:
        # always close the session when done
        db.close()


def _send_email(grant_id: str, to_email: str, to_name: str, subject: str, html_body: str):
    # send email via Nylas API
    client = nylas.Client(api_key=settings.NYLAS_API_KEY)
    client.messages.send(
        grant_id,
        request_body={
            "subject": subject,
            "body": html_body,
            "to": [{"email": to_email, "name": to_name}],
        }
    )