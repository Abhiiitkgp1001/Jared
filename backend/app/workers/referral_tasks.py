from app.workers.celery_app import celery_app
from app.core.database import SessionLocal
from app.core.config import settings
from app.models.models import CandidateEnrollment
from app.workers.tasks import send_sequence_step
import logging
import openai
import json
import datetime

logger = logging.getLogger(__name__)


@celery_app.task
def handle_referral(enrollment_id: str, reply_body: str):
    # called when a candidate reply is classified as "referral"
    # e.g. "not me, but you should talk to John at john@example.com"
    # we extract the referred contact and enroll them into the same sequence
    db = SessionLocal()

    try:
        # use OpenAI to extract the referred person's details from the reply
        contact = extract_referral_contact(reply_body)

        if not contact or not contact.get("email"):
            logger.info("No referral contact found in reply")
            return

        logger.info(f"Extracted referral contact: {contact}")

        # get the original enrollment to find the sequence
        original_enrollment = db.query(CandidateEnrollment).get(enrollment_id)
        if not original_enrollment:
            logger.error(f"Original enrollment {enrollment_id} not found")
            return

        # enroll the referred contact into the same sequence
        # this way they get the same emails as other candidates
        sequence_id = original_enrollment.sequence_id

        # check if this email is already enrolled in the same sequence
        existing = db.query(CandidateEnrollment).filter(
            CandidateEnrollment.sequence_id == sequence_id,
            CandidateEnrollment.candidate_email == contact["email"].lower()
        ).first()

        if existing:
            logger.info(f"Referral {contact['email']} already enrolled in this sequence")
            return

        # create a new enrollment for the referred contact
        # referred_by links back to the original candidate's enrollment
        new_enrollment = CandidateEnrollment(
            sequence_id=sequence_id,
            candidate_email=contact["email"].lower(),
            candidate_name=contact.get("name", "") or "",
            state="enrolled",
            state_changed_at=datetime.datetime.now(),
            # this is the key link — we know who referred this candidate
            referred_by=enrollment_id,
        )
        db.add(new_enrollment)
        db.commit()
        db.refresh(new_enrollment)

        logger.info(f"Enrolled referral {contact['email']} into sequence {sequence_id} referred by {enrollment_id}")

        # kick off the first email immediately
        send_sequence_step.apply_async(args=[new_enrollment.id, 0], countdown=0)

    except Exception as e:
        db.rollback()
        logger.error(f"Referral handling error: {e}")
    finally:
        db.close()


def extract_referral_contact(reply_body: str) -> dict:
    # use OpenAI to extract name, email and title from the reply
    try:
        client = openai.OpenAI(api_key=settings.OPENAI_API_KEY)
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {
                    "role": "system",
                    "content": (
                        "Extract the referred person's contact details from this email reply. "
                        "Return a JSON object with these keys: name, email, title. "
                        "If a field is not mentioned, use null. "
                        "Return only the JSON object, no other text."
                    )
                },
                {
                    "role": "user",
                    "content": reply_body
                }
            ],
            max_tokens=100,
        )

        content = response.choices[0].message.content.strip()

        # strip markdown code blocks if present
        content = content.replace("```json", "").replace("```", "").strip()

        return json.loads(content)

    except Exception as e:
        logger.error(f"Failed to extract referral contact: {e}")
        return {}