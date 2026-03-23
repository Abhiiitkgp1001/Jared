import bcrypt
import hashlib
from jose import JWTError, jwt
from datetime import datetime, timedelta
from app.core.config import settings

# JWT settings
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # 24 hours


def _prepare_password(password: str) -> bytes:
    # bcrypt has a 72 byte limit on passwords
    # to support longer passwords, we first hash with SHA-256
    # SHA-256 converts any length password into a fixed 32 byte hash
    # then bcrypt hashes that 32 byte hash
    # this way passwords of any length are supported securely
    return hashlib.sha256(password.encode("utf-8")).digest()


def hash_password(password: str) -> str:
    # prepare the password (SHA-256 → fixed 32 bytes)
    password_bytes = _prepare_password(password)

    # gensalt() generates a random salt with a default cost factor of 12
    # higher cost = slower hashing = harder to brute force
    salt = bcrypt.gensalt()

    # hash with bcrypt and return as string for storage in DB
    return bcrypt.hashpw(password_bytes, salt).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    # prepare the plain password the same way we hashed it
    # SHA-256 first, then bcrypt comparison
    plain_bytes = _prepare_password(plain)
    hashed_bytes = hashed.encode("utf-8")

    # bcrypt handles salt extraction and comparison internally
    return bcrypt.checkpw(plain_bytes, hashed_bytes)


def create_access_token(data: dict) -> str:
    # create a signed JWT token containing the given data
    # data is usually {"sub": recruiter_id}
    payload = data.copy()

    # set the expiry time — after this the token is rejected
    payload["exp"] = datetime.now() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)

    # encode and sign the token using our SECRET_KEY
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=ALGORITHM)


def decode_access_token(token: str) -> dict | None:
    # decode and verify a JWT token
    # returns the payload dict if valid, None if invalid or expired
    try:
        # jwt.decode verifies:
        # 1. the signature (was it signed with our SECRET_KEY?)
        # 2. the expiry (has the token expired?)
        return jwt.decode(token, settings.SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError:
        # token is invalid, expired, or tampered with
        return None