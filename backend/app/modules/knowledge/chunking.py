import re
from dataclasses import dataclass

CHUNK_SIZE = 900
CHUNK_OVERLAP = 150
MAX_LABEL_LENGTH = 255

HEADING = re.compile(r"^(#{1,6})\s+(.+?)\s*#*\s*$")
PARAGRAPH_BREAK = re.compile(r"\n\s*\n")
SENTENCE_END = re.compile(r"(?<=[.!?])\s+")


@dataclass(frozen=True)
class Chunk:
    section: str | None
    content: str


def document_title(text: str, fallback: str) -> str:
    for line in text.splitlines():
        match = HEADING.match(line)
        if match and len(match.group(1)) == 1:
            return match.group(2)[:MAX_LABEL_LENGTH]
    return fallback[:MAX_LABEL_LENGTH]


def embedding_text(title: str, chunk: Chunk) -> str:
    heading = title
    if chunk.section and chunk.section != title:
        heading = f"{title} - {chunk.section}"
    return f"{heading}\n\n{chunk.content}"


def _sections(text: str) -> list[tuple[str | None, str]]:
    sections: list[tuple[str | None, str]] = []
    heading: str | None = None
    lines: list[str] = []
    for line in text.splitlines():
        match = HEADING.match(line)
        if match:
            sections.append((heading, "\n".join(lines)))
            heading, lines = match.group(2), []
        else:
            lines.append(line)
    sections.append((heading, "\n".join(lines)))
    return [(heading, body.strip()) for heading, body in sections if body.strip()]


def _pieces(body: str, limit: int) -> list[str]:
    pieces: list[str] = []
    for paragraph in PARAGRAPH_BREAK.split(body):
        paragraph = paragraph.strip()
        if len(paragraph) <= limit:
            pieces.append(paragraph)
            continue
        current = ""
        for sentence in SENTENCE_END.split(paragraph):
            while len(sentence) > limit:
                cut = sentence.rfind(" ", 0, limit)
                cut = cut if cut > 0 else limit
                pieces.append(sentence[:cut].strip())
                sentence = sentence[cut:].strip()
            if current and len(current) + 1 + len(sentence) > limit:
                pieces.append(current)
                current = sentence
            else:
                current = f"{current} {sentence}".strip()
        if current:
            pieces.append(current)
    return [piece for piece in pieces if piece]


def _tail(text: str, size: int) -> str:
    if len(text) <= size:
        return text
    tail = text[-size:]
    space = tail.find(" ")
    return tail[space + 1 :] if space != -1 else tail


def split_markdown(
    text: str, size: int = CHUNK_SIZE, overlap: int = CHUNK_OVERLAP
) -> list[Chunk]:
    chunks: list[Chunk] = []
    for heading, body in _sections(text):
        section = heading[:MAX_LABEL_LENGTH] if heading else None
        current = ""
        for piece in _pieces(body, size - overlap):
            if current and len(current) + 2 + len(piece) > size:
                chunks.append(Chunk(section, current))
                current = _tail(current, overlap)
            current = f"{current}\n\n{piece}" if current else piece
        if current:
            chunks.append(Chunk(section, current))
    return chunks
