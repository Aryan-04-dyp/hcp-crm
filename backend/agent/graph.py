"""
The LangGraph agent that powers the "Log Interaction Screen" chat mode.

Role of the agent: it sits between the field rep's natural-language chat message
and the CRM database. Instead of the rep filling a form, they describe the visit
conversationally ("Just met Dr. Sharma, discussed Cardiox, she seemed positive
about switching patients over") and the agent decides which tool(s) to call -
logging the interaction, editing one, searching history, scheduling a follow-up,
or running a compliance check - then reports back in plain language.

Graph shape:

    START -> agent -> (tool_calls present?) -> tools -> agent -> ... -> END
                    -> (no tool_calls)       -> END

`agent` is a single LLM call (Groq gemma2-9b-it) bound to the 5 tools.
`tools` is a prebuilt ToolNode that actually executes whichever tool(s) the LLM asked for.
The loop continues until the LLM responds with plain text and no further tool calls.
"""
from typing import Annotated, TypedDict

from langgraph.graph import StateGraph, END
from langgraph.graph.message import add_messages
from langgraph.prebuilt import ToolNode
from langgraph.checkpoint.memory import MemorySaver
from langchain_core.messages import SystemMessage

from agent.llm import get_llm
from agent.tools import ALL_TOOLS

SYSTEM_PROMPT = """You are the AI assistant embedded in an AI-first CRM for pharma field \
representatives, in the Healthcare Professional (HCP) module. Your job is to help the rep \
log, edit, search, and follow up on interactions with HCPs through natural conversation.

Guidelines:
- If the rep describes a visit/call/email, call log_interaction with their raw text.
- If they ask to change something about a past interaction, use search_interactions first \
if you don't have the id, then call edit_interaction.
- If they ask "when did I last see Dr. X" or similar, use search_interactions.
- If they ask to set a reminder or follow-up, use schedule_follow_up.
- After logging an interaction, proactively run check_compliance on it and mention the \
result briefly if it is not "None".
- Keep replies short, professional, and specific - this is a busy field rep on a phone.
"""


class AgentState(TypedDict):
    messages: Annotated[list, add_messages]


def build_graph():
    llm = get_llm()
    llm_with_tools = llm.bind_tools(ALL_TOOLS)

    def agent_node(state: AgentState):
        messages = state["messages"]
        if not any(isinstance(m, SystemMessage) for m in messages):
            messages = [SystemMessage(content=SYSTEM_PROMPT)] + messages
        response = llm_with_tools.invoke(messages)
        return {"messages": [response]}

    def route(state: AgentState):
        last = state["messages"][-1]
        if getattr(last, "tool_calls", None):
            return "tools"
        return END

    graph = StateGraph(AgentState)
    graph.add_node("agent", agent_node)
    graph.add_node("tools", ToolNode(ALL_TOOLS))
    graph.set_entry_point("agent")
    graph.add_conditional_edges("agent", route, {"tools": "tools", END: END})
    graph.add_edge("tools", "agent")

    # MemorySaver keeps per-thread chat history so the rep can have a multi-turn
    # conversation ("log it" -> "actually change the sentiment to positive").
    return graph.compile(checkpointer=MemorySaver())


# Singleton compiled graph, reused across requests
hcp_agent = build_graph()
