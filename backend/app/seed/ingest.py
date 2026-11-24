import argparse
import asyncio
from collections import Counter
from pathlib import Path

from app.core.config import get_setting
from app.core.exceptions.errors import EmbeddingsUnavailableError
from app.db.session import SessionLocal, engine
from app.integrations.embeddings.dependencies import get_embedder
from app.modules.knowledge.repositories import KnowledgeRepository
from app.modules.knowledge.services import KnowledgeService

DOCS_DIR = Path(__file__).parent / "knowledge"


async def ingest(force: bool) -> None:
    files = sorted(DOCS_DIR.glob("*.md"))
    counts: Counter[str] = Counter()
    chunks = 0
    async with SessionLocal() as session:
        service = KnowledgeService(KnowledgeRepository(session), get_embedder())
        for path in files:
            text = path.read_text(encoding="utf-8")
            result = await service.ingest(path.name, text, force=force)
            await session.commit()
            counts[result.status] += 1
            chunks += result.chunk_count
            print(f"{result.status:<8} {path.name} ({result.chunk_count} chunks)")

        removed = await service.remove_missing({path.name for path in files})
        await session.commit()
        for source in removed:
            print(f"removed  {source}")

    print(
        f"Knowledge: {counts['added']} added, {counts['updated']} updated, "
        f"{counts['skipped']} skipped, {len(removed)} removed; "
        f"{chunks} chunks in {len(files)} documents."
    )


async def main(force: bool) -> None:
    try:
        await ingest(force)
    except EmbeddingsUnavailableError:
        url = get_setting().EMBEDDING_URL
        print(f"Cannot reach the embedding service at {url}. Is the embedder running?")
        raise SystemExit(1) from None
    finally:
        await engine.dispose()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Load knowledge documents.")
    parser.add_argument(
        "--force", action="store_true", help="re-embed every file, even unchanged ones"
    )
    asyncio.run(main(parser.parse_args().force))
