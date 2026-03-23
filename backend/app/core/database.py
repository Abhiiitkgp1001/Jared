from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from app.core.config import settings
import logging

# Set up a logger for this module
# This will show messages like "Database connected" or errors in the terminal
logger = logging.getLogger(__name__)

try:
    # create_engine sets up the connection to Postgres
    # settings.DATABASE_URL comes from your .env file
    engine = create_engine(settings.DATABASE_URL)

    # SessionLocal is a factory that creates new database sessions
    # autocommit=False → we manually control when to save changes (db.commit())
    # autoflush=False  → changes are not automatically sent to DB before queries
    # bind=engine      → tells SQLAlchemy which database to use
    SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

    # Base is the parent class for all our database models
    # Every model will inherit from this
    Base = declarative_base()

    logger.info("Database connection established successfully")

except Exception as e:
    # If connection fails (wrong password, DB not running etc.)
    # log the error and stop the app from starting
    logger.error(f"Failed to connect to database: {e}")
    raise


def get_db():
    # This is a dependency used by FastAPI route handlers
    # FastAPI calls this automatically when a route needs a DB session
    # Usage in a route: def my_route(db=Depends(get_db))
    db = SessionLocal()
    try:
        # yield hands the session to the route handler
        # everything before yield = setup
        # everything after yield = cleanup
        yield db
    except Exception as e:
        # If something goes wrong during a request
        # roll back any uncommitted changes to keep the DB clean
        logger.error(f"Database session error: {e}")
        db.rollback()
        raise
    finally:
        # Always close the session when the request is done
        # whether it succeeded or failed
        # this returns the connection back to the connection pool
        db.close()