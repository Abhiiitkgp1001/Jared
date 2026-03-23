from celery import Celery
from app.core.config import settings

# create the Celery app
# broker = Redis, where Celery sends tasks to
# backend = Redis, where Celery stores task results
celery_app = Celery(
    "jared",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
)

# Celery configuration
celery_app.conf.update(
    # serialization format for tasks
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],

    # timezone
    timezone="UTC",
    enable_utc=True,

    # automatically discover tasks in the workers module
    imports=["app.workers.tasks","app.workers.referral_tasks"],
)