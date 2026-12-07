"""AI chat that picks a document and fills it in.

Stateless: the browser sends the conversation so far and the current fields on
every turn, and gets back the assistant's reply and the updated fields.
"""

from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import Field

from app import llm
from app.assistant import AssistantTurn, merge_values, system_prompt
from app.catalog import load_catalog
from app.nda import CamelModel, NdaFields, Text

router = APIRouter()


class ChatMessage(CamelModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=4000)


class ChatRequest(CamelModel):
    # Bounded, since the whole conversation is sent to the model on every turn.
    messages: list[ChatMessage] = Field(min_length=1, max_length=60)
    # The chosen catalog document, or null while the user is still deciding.
    document_id: str | None = None
    nda: NdaFields
    values: dict[str, Text] = Field(default_factory=dict, max_length=200)


class ChatResponse(CamelModel):
    reply: str
    document_id: str | None
    nda: NdaFields
    # Only the chosen document's variables.
    values: dict[str, str]


# A sync route: LiteLLM's completion() blocks, so FastAPI runs this in a thread.
@router.post("/chat")
def chat(request: ChatRequest) -> ChatResponse:
    catalog = load_catalog()
    document = catalog.get(request.document_id or "")
    messages = [
        {"role": "system", "content": system_prompt(document, request.nda, request.values)},
        *(m.model_dump() for m in request.messages),
    ]
    try:
        turn = llm.complete_structured(messages, AssistantTurn)
    except llm.LLMNotConfigured:
        raise HTTPException(status_code=503, detail="The AI assistant is not configured. Set OPENROUTER_API_KEY.")
    except llm.LLMError:
        raise HTTPException(status_code=502, detail="The AI assistant didn't respond. Please try again.")

    # An unknown or blank id keeps the current document rather than throwing the turn away.
    chosen = catalog.get(turn.document_id) or document
    return ChatResponse(
        reply=turn.reply,
        document_id=chosen.id if chosen else None,
        nda=turn.nda,
        values=merge_values(chosen, request.values, turn.values),
    )
