from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from langchain_core.messages import HumanMessage, AIMessage, ToolMessage

from database import get_db
from models import Interaction
from schemas import ChatRequest, ChatResponse, InteractionOut
from agent.graph import hcp_agent

router = APIRouter(prefix="/chat", tags=["chat"])


@router.post("/", response_model=ChatResponse)
def chat(payload: ChatRequest, db: Session = Depends(get_db)):
    config = {"configurable": {"thread_id": payload.thread_id}}
    result = hcp_agent.invoke({"messages": [HumanMessage(content=payload.message)]}, config=config)

    messages = result["messages"]
    reply = ""
    tool_calls_used = []
    logged_interaction_id = None

    for m in messages:
        if isinstance(m, AIMessage) and m.content:
            reply = m.content
        if isinstance(m, AIMessage) and getattr(m, "tool_calls", None):
            for tc in m.tool_calls:
                tool_calls_used.append(tc["name"])
        if isinstance(m, ToolMessage) and "interaction_id" in (m.content or ""):
            import json
            try:
                parsed = json.loads(m.content)
                if parsed.get("interaction_id"):
                    logged_interaction_id = parsed["interaction_id"]
            except Exception:
                pass

    interaction_out = None
    if logged_interaction_id:
        interaction = db.query(Interaction).filter(Interaction.id == logged_interaction_id).first()
        if interaction:
            interaction_out = InteractionOut.model_validate(interaction)

    return ChatResponse(reply=reply, tool_calls=tool_calls_used, interaction=interaction_out)
