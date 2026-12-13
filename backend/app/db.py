import asyncio
from contextlib import asynccontextmanager
import json
import logging
from pathlib import Path
from typing import Any, Optional

from motor.motor_asyncio import AsyncIOMotorClient
from mongomock_motor import AsyncMongoMockClient

from app.config import DATA_DIR, settings

logger = logging.getLogger("hireready.db")

SNAPSHOT_PATH = DATA_DIR / "mongodb_snapshot.json"
COLLECTION_NAMES = [
    "users",
    "companies",
    "company_roles",
    "company_progress",
    "question_bank",
    "coding_problems",
    "coding_attempts",
    "interview_questions",
    "recruitment_rounds",
    "company_roadmaps",
    "aptitude_questions",
    "aptitude_attempts",
    "technical_questions",
    "technical_attempts",
    "interview_sessions",
    "journey_progress",
    "activity_logs",
    "notifications",
    "password_resets",
]

_client: Optional[Any] = None
_db: Optional[Any] = None
_db_mode: str = "unknown"
_db_lock = asyncio.Lock()
_snapshot_lock = asyncio.Lock()


def _serialize_doc(doc: dict[str, Any]) -> dict[str, Any]:
    clean = {}
    for k, v in doc.items():
        if k == "_id":
            continue
        clean[k] = v
    return clean


class PersistingCollectionProxy:
    """Wraps a mongomock_motor collection to persist mutations to disk."""

    def __init__(self, collection: Any, name: str, db_wrapper: "PersistingDatabaseProxy"):
        self._col = collection
        self._name = name
        self._db_wrapper = db_wrapper

    def find(self, *args: Any, **kwargs: Any) -> Any:
        return self._col.find(*args, **kwargs)

    async def find_one(self, *args: Any, **kwargs: Any) -> Any:
        return await self._col.find_one(*args, **kwargs)

    async def count_documents(self, *args: Any, **kwargs: Any) -> int:
        return await self._col.count_documents(*args, **kwargs)

    async def create_index(self, *args: Any, **kwargs: Any) -> Any:
        return await self._col.create_index(*args, **kwargs)

    def aggregate(self, *args: Any, **kwargs: Any) -> Any:
        return self._col.aggregate(*args, **kwargs)

    async def insert_one(self, document: dict[str, Any], *args: Any, **kwargs: Any) -> Any:
        res = await self._col.insert_one(document, *args, **kwargs)
        await self._db_wrapper.persist()
        return res

    async def insert_many(self, documents: list[dict[str, Any]], *args: Any, **kwargs: Any) -> Any:
        res = await self._col.insert_many(documents, *args, **kwargs)
        await self._db_wrapper.persist()
        return res

    async def update_one(self, *args: Any, **kwargs: Any) -> Any:
        res = await self._col.update_one(*args, **kwargs)
        await self._db_wrapper.persist()
        return res

    async def update_many(self, *args: Any, **kwargs: Any) -> Any:
        res = await self._col.update_many(*args, **kwargs)
        await self._db_wrapper.persist()
        return res

    async def delete_one(self, *args: Any, **kwargs: Any) -> Any:
        res = await self._col.delete_one(*args, **kwargs)
        await self._db_wrapper.persist()
        return res

    async def delete_many(self, *args: Any, **kwargs: Any) -> Any:
        res = await self._col.delete_many(*args, **kwargs)
        await self._db_wrapper.persist()
        return res


class PersistingDatabaseProxy:
    """Persists mongomock_motor collections to a JSON snapshot on disk."""

    def __init__(self, raw_db: Any, snapshot_path: Optional[Path] = None):
        self._raw_db = raw_db
        self._snapshot_path = snapshot_path or SNAPSHOT_PATH
        self._proxies: dict[str, PersistingCollectionProxy] = {}
        self._batch_depth = 0
        self._dirty = False

    def __getitem__(self, name: str) -> PersistingCollectionProxy:
        if name not in self._proxies:
            self._proxies[name] = PersistingCollectionProxy(self._raw_db[name], name, self)
        return self._proxies[name]

    async def begin_batch(self) -> None:
        self._batch_depth += 1

    async def end_batch(self) -> None:
        self._batch_depth = max(0, self._batch_depth - 1)
        if self._batch_depth == 0 and self._dirty:
            await self.persist(force=True)

    @asynccontextmanager
    async def batch_writes(self):
        await self.begin_batch()
        try:
            yield
        finally:
            await self.end_batch()

    async def load_snapshot(self) -> None:
        if not self._snapshot_path.exists():
            return
        try:
            raw = self._snapshot_path.read_text(encoding="utf-8")
            if not raw.strip():
                return
            data = json.loads(raw)
            for col_name, docs in data.items():
                if isinstance(docs, list) and docs:
                    await self._raw_db[col_name].insert_many(docs)
        except Exception as exc:
            logger.warning("Failed to load embedded MongoDB snapshot: %s", exc)

    async def persist(self, force: bool = False) -> None:
        if self._batch_depth > 0 and not force:
            self._dirty = True
            return
        self._dirty = False
        async with _snapshot_lock:
            payload: dict[str, list[dict[str, Any]]] = {}
            for name in COLLECTION_NAMES:
                docs = await self._raw_db[name].find({}).to_list(length=50000)
                payload[name] = [_serialize_doc(d) for d in docs]
            serialized = json.dumps(payload, separators=(",", ":"))
            tmp_path = self._snapshot_path.with_suffix(".tmp")
            tmp_path.write_text(serialized, encoding="utf-8")
            for attempt in range(5):
                try:
                    tmp_path.replace(self._snapshot_path)
                    return
                except PermissionError:
                    if attempt < 4:
                        await asyncio.sleep(0.05)
            # Fallback if OneDrive/antivirus holds a brief rename lock
            self._snapshot_path.write_text(serialized, encoding="utf-8")
            tmp_path.unlink(missing_ok=True)


async def get_database() -> Any:
    global _client, _db, _db_mode
    if _db is not None:
        return _db

    async with _db_lock:
        if _db is not None:
            return _db

        if settings.use_embedded_db != "true":
            try:
                motor_client = AsyncIOMotorClient(
                    settings.mongodb_uri,
                    serverSelectionTimeoutMS=1500,
                )
                await motor_client.admin.command("ping")
                _client = motor_client
                _db = motor_client[settings.mongodb_db]
                _db_mode = "mongodb"
                logger.info("Connected to MongoDB at %s (%s)", settings.mongodb_uri, settings.mongodb_db)
                return _db
            except Exception as exc:
                if settings.use_embedded_db == "false":
                    raise RuntimeError(f"Could not connect to MongoDB: {exc}") from exc
                logger.warning(
                    "MongoDB not reachable at %s (%s). Using persistent embedded MongoDB store.",
                    settings.mongodb_uri,
                    exc,
                )

        mock_client = AsyncMongoMockClient()
        proxy_db = PersistingDatabaseProxy(mock_client[settings.mongodb_db])
        await proxy_db.load_snapshot()
        _client = mock_client
        _db = proxy_db
        _db_mode = "embedded-mongodb"
        return _db


def get_db_mode() -> str:
    return _db_mode


async def ensure_indexes() -> None:
    db = await get_database()
    await db["users"].create_index("email", unique=True)
    await db["users"].create_index("id", unique=True)
    await db["companies"].create_index("id", unique=True)
    await db["companies"].create_index("industry")
    await db["companies"].create_index("difficulty")
    await db["company_roles"].create_index("id", unique=True)
    await db["company_roles"].create_index("company_id")
    await db["question_bank"].create_index("id", unique=True)
    await db["question_bank"].create_index("company_id")
    await db["question_bank"].create_index("recruitment_round")
    await db["coding_problems"].create_index("id", unique=True)
    await db["coding_problems"].create_index("company_id")
    await db["coding_attempts"].create_index("user_id")
    await db["coding_attempts"].create_index("company_id")
    await db["interview_questions"].create_index("id", unique=True)
    await db["interview_questions"].create_index("company_id")
    await db["recruitment_rounds"].create_index("id", unique=True)
    await db["recruitment_rounds"].create_index("company_id")
    await db["company_roadmaps"].create_index("id", unique=True)
    await db["company_roadmaps"].create_index("company_id", unique=True)
    await db["aptitude_questions"].create_index("id", unique=True)
    await db["aptitude_attempts"].create_index("user_id")
    await db["technical_questions"].create_index("id", unique=True)
    await db["technical_attempts"].create_index("user_id")
    await db["interview_sessions"].create_index("user_id")
    await db["journey_progress"].create_index("user_id", unique=True)
    await db["activity_logs"].create_index("user_id")
    await db["notifications"].create_index("user_id")


async def close_database() -> None:
    global _client, _db, _db_mode
    if _client is not None and hasattr(_client, "close"):
        _client.close()
    _client = None
    _db = None
    _db_mode = "unknown"
