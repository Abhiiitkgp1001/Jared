from logging.config import fileConfig
from sqlalchemy import engine_from_config, pool
from alembic import context
from app.core.database import Base
from app.core.config import settings
# explicitly import all models so Alembic can detect them
from app.models.models import Recruiter, Sequence, SequenceStep, CandidateEnrollment, CandidateReply

# context is the main Alembic object
# it gives access to the current migration environment
# (are we running online or offline? what database are we connecting to?)
config = context.config

# this loads the logging settings from alembic.ini
# so Alembic can print migration progress to the terminal
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# target_metadata tells Alembic about your models
# when you run --autogenerate, Alembic compares these models
# against the actual database tables and generates the SQL diff
# Base.metadata knows about all models because they all inherit from Base
target_metadata = Base.metadata

# override the database URL with the one from your .env file
# alembic.ini has a placeholder sqlalchemy.url = driver://user:pass@host/dbname
# we replace it here so we only need to manage the URL in one place (.env)
config.set_main_option("sqlalchemy.url", settings.DATABASE_URL)


def run_migrations_offline() -> None:
    # offline mode = generate SQL scripts without connecting to the database
    # useful when you want to review the SQL before running it
    # or when you don't have direct database access (e.g. production handoff)
    # run with: alembic upgrade head --sql
    context.configure(
        url=settings.DATABASE_URL,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    # online mode = connect to the database and run migrations directly
    # this is what runs when you do: alembic upgrade head
    # engine_from_config reads the sqlalchemy.url we set above
    # and creates a real database connection
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",

        # NullPool means no connection pooling during migrations
        # each migration gets a fresh connection and closes it when done
        # safer than reusing connections during schema changes
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
        )

        # begin_transaction wraps all migrations in a single transaction
        # if any migration fails, the whole thing rolls back
        # your database stays clean — no half-applied migrations
        with context.begin_transaction():
            context.run_migrations()


# decide which mode to run based on how alembic was invoked
# offline = alembic upgrade head --sql
# online  = alembic upgrade head
if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()