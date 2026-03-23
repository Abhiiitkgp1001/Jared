from fastapi import APIRouter, Request, Depends, HTTPException
from fastapi.responses import PlainTextResponse
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.config import settings
from app.models.models import CandidateEnrollment, CandidateReply
from app.workers.referral_tasks import handle_referral
import datetime
import logging
import openai
import json
import hmac
import hashlib

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/webhooks", tags=["webhooks"])


def verify_nylas_signature(request_body: bytes, signature: str) -> bool:
    # Nylas signs every webhook request with our webhook secret
    # we verify the signature to make sure the request is genuinely from Nylas
    # and not from a malicious third party
    expected = hmac.new(
        settings.NYLAS_WEBHOOK_SECRET.encode("utf-8"),
        request_body,
        hashlib.sha256
    ).hexdigest()
    return hmac.compare_digest(expected, signature)


@router.get("/nylas")
async def nylas_webhook_verify(request: Request):
    # Nylas sends a GET request with a challenge parameter to verify the URL
    # we must respond with the exact challenge value as plain text
    challenge = request.query_params.get("challenge")
    if challenge:
        logger.info(f"Nylas webhook challenge received: {challenge}")
        return PlainTextResponse(content=challenge)
    return {"status": "ok"}


@router.post("/nylas")
async def nylas_webhook(request: Request, db: Session = Depends(get_db)):
    # get the raw body bytes for signature verification
    # must be done before calling request.json()
    body = await request.body()
    
    # log the full raw payload so we can see exactly what Nylas is sending
    logger.info(f"Raw webhook body: {body.decode('utf-8')}")
    logger.info(f"Webhook headers: {dict(request.headers)}")

    # verify the request is genuinely from Nylas
    signature = request.headers.get("x-nylas-signature", "")
    if not verify_nylas_signature(body, signature):
        logger.warning("Invalid Nylas webhook signature — rejecting request")
        raise HTTPException(status_code=401, detail="Invalid signature")

    # parse the JSON payload
    try:
        payload = json.loads(body)
        logger.info(f"Webhook received: {json.dumps(payload)[:200]}")
    except Exception as e:
        logger.error(f"Failed to parse webhook payload: {e}")
        return {"status": "error"}

    # Nylas v3 webhook structure
    try:
        message = payload.get("data", {}).get("object", {})

        if not message:
            return {"status": "ok"}

        # extract sender email from the message
        from_field = message.get("from", [])
        if not from_field:
            return {"status": "ok"}

        sender_email = from_field[0].get("email", "").lower()
        body_text = message.get("body", "")
        nylas_message_id = message.get("id", "")

        logger.info(f"Processing reply from {sender_email}")

        # find the matching enrollment for this sender
        enrollment = db.query(CandidateEnrollment).filter(
            CandidateEnrollment.candidate_email == sender_email,
        ).first()

        if not enrollment:
            logger.info(f"No active enrollment found for {sender_email}")
            return {"status": "ok"}

        # classify the reply using OpenAI
        sentiment = classify_reply(body_text)
        logger.info(f"Reply from {sender_email} classified as: {sentiment}")

        # save the reply
        reply = CandidateReply(
            enrollment_id=enrollment.id,
            nylas_message_id=nylas_message_id,
            body=body_text,
            sentiment=sentiment,
            received_at=datetime.datetime.now()
        )
        db.add(reply)

        # mark candidate as replied — stops further sequence emails
        enrollment.replied = True
        enrollment.state_changed_at = datetime.datetime.now()

        # update state based on sentiment
        if sentiment == "interested":
            enrollment.state = "interested"
        elif sentiment == "not_interested":
            enrollment.state = "not_interested"
        elif sentiment == "referral":
            enrollment.state = "replied"
            # import inside function to avoid circular imports
            handle_referral.delay(enrollment.id, body_text)
        else:
            enrollment.state = "replied"

        db.commit()
        logger.info(f"Saved reply from {sender_email} with sentiment: {sentiment}")

    except Exception as e:
        logger.error(f"Webhook processing error: {e}")
        db.rollback()

    return {"status": "ok"}


def classify_reply(body: str) -> str:
    # use OpenAI to classify the candidate's reply into one of four categories
    try:
        client = openai.OpenAI(api_key=settings.OPENAI_API_KEY)
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are classifying recruiter email replies. "
                        "Classify the reply into exactly one of these categories:\n"
                        "- 'interested': candidate wants to learn more or proceed\n"
                        "- 'not_interested': candidate declines or is not available\n"
                        "- 'referral': candidate refers someone else (e.g. 'talk to X', 'you should contact Y')\n"
                        "- 'neutral': anything else\n"
                        "Respond with only the category word, nothing else."
                    )
                },
                {
                    "role": "user",
                    "content": body
                }
            ],
            max_tokens=10,
        )
        result = response.choices[0].message.content.strip().lower()

        # validate the result is one of our expected categories
        if result not in ["interested", "not_interested", "referral", "neutral"]:
            return "neutral"
        return result

    except Exception as e:
        logger.error(f"OpenAI classification error: {e}")
        # default to neutral if classification fails
        return "neutral"