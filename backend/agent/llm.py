import os
from langchain_groq import ChatGroq

GROQ_MODEL = os.getenv("GROQ_MODEL", "gemma2-9b-it")


def get_llm(temperature: float = 0.2):
    """Returns the Groq-backed chat model used by the LangGraph agent.

    gemma2-9b-it is the required model for this task. llama-3.3-70b-versatile
    is kept here as an easy swap-in for cases that need more context / reasoning depth.
    """
    return ChatGroq(
        model=GROQ_MODEL,
        temperature=temperature,
        api_key=os.getenv("GROQ_API_KEY"),
    )
