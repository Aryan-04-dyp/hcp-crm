"""
LangGraph tools for the HCP interaction agent.

Five tools, as required by the task spec:
  1. log_interaction        - captures a new interaction, using the LLM to
                               extract structured fields + a summary from free text
  2. edit_interaction        - modifies a previously logged interaction
  3. search_interactions     - finds past interactions by HCP / product / sentiment
  4. schedule_follow_up      - creates a follow-up reminder tied to an interaction
  5. check_compliance        - flags risky language (off-label claims, guarantees)
                               in an interaction's notes using the LLM
"""
import json
from typing import Optional

from langchain_core.tools import tool

from database import SessionLocal
from models import Interaction, FollowUp
from agent.llm import get_llm

EXTRACTION_PROMPT = """You are an assistant that extracts structured data from a field \
representative's free-text description of a visit with a healthcare professional (HCP).

From the text below, extract a JSON object with these exact keys:
- hcp_name (string, best guess if not explicit, else "Unknown HCP")
- hcp_specialty (string or null)
- interaction_type (one of: Visit, Call, Email, Virtual)
- products_discussed (comma separated string or null)
- sentiment (one of: Positive, Neutral, Negative)
- summary (a concise 1-2 sentence professional summary of the interaction)

Return ONLY the JSON object, no other text.

Text: {text}
"""

COMPLIANCE_PROMPT = """You are a pharmaceutical compliance reviewer. Read the interaction \
notes below and decide if they contain language that could be a compliance risk, such as:
- off-label promotion (discussing unapproved uses of a drug)
- guarantees of patient outcomes
- unsubstantiated superiority claims over competitor products
- offering anything of value tied to prescribing behavior

Return ONLY a JSON object with keys:
- flag (one of: None, Low, Medium, High)
- reason (a one sentence explanation)

Notes: {text}
"""


def _safe_json(text: str) -> dict:
    text = text.strip()
    if text.startswith("```"):
        text = text.strip("`").replace("json", "", 1).strip()
    try:
        return json.loads(text)
    except Exception:
        return {}


@tool
def log_interaction(raw_notes: str, hcp_name: Optional[str] = None,
                     hcp_specialty: Optional[str] = None,
                     interaction_type: Optional[str] = None,
                     products_discussed: Optional[str] = None,
                     sentiment: Optional[str] = None,
                     source: str = "chat") -> str:
    """Log a new HCP interaction. Pass the rep's raw free-text notes in raw_notes.
    Any structured fields you already know (hcp_name, interaction_type, etc.) can be
    passed directly; anything left blank will be filled in automatically by the LLM
    using entity extraction and summarization over raw_notes."""
    llm = get_llm()
    extracted = {}
    if not (hcp_name and interaction_type and sentiment):
        prompt = EXTRACTION_PROMPT.format(text=raw_notes)
        result = llm.invoke(prompt)
        extracted = _safe_json(result.content)

    db = SessionLocal()
    try:
        interaction = Interaction(
            hcp_name=hcp_name or extracted.get("hcp_name", "Unknown HCP"),
            hcp_specialty=hcp_specialty or extracted.get("hcp_specialty"),
            interaction_type=interaction_type or extracted.get("interaction_type", "Visit"),
            products_discussed=products_discussed or extracted.get("products_discussed"),
            sentiment=sentiment or extracted.get("sentiment", "Neutral"),
            raw_notes=raw_notes,
            summary=extracted.get("summary", raw_notes[:200]),
            source=source,
        )
        db.add(interaction)
        db.commit()
        db.refresh(interaction)
        return json.dumps({
            "status": "logged",
            "interaction_id": interaction.id,
            "hcp_name": interaction.hcp_name,
            "summary": interaction.summary,
        })
    finally:
        db.close()


@tool
def edit_interaction(interaction_id: str, hcp_name: Optional[str] = None,
                      hcp_specialty: Optional[str] = None,
                      interaction_type: Optional[str] = None,
                      products_discussed: Optional[str] = None,
                      sentiment: Optional[str] = None,
                      summary: Optional[str] = None) -> str:
    """Edit a previously logged interaction by id. Only the fields you pass are updated."""
    db = SessionLocal()
    try:
        interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
        if not interaction:
            return json.dumps({"status": "error", "message": f"No interaction found with id {interaction_id}"})
        for field, value in [
            ("hcp_name", hcp_name), ("hcp_specialty", hcp_specialty),
            ("interaction_type", interaction_type), ("products_discussed", products_discussed),
            ("sentiment", sentiment), ("summary", summary),
        ]:
            if value is not None:
                setattr(interaction, field, value)
        db.commit()
        db.refresh(interaction)
        return json.dumps({"status": "updated", "interaction_id": interaction.id})
    finally:
        db.close()


@tool
def search_interactions(hcp_name: Optional[str] = None, product: Optional[str] = None,
                         sentiment: Optional[str] = None, limit: int = 5) -> str:
    """Search previously logged interactions, filtering by HCP name (partial match),
    a product name that was discussed, and/or sentiment."""
    db = SessionLocal()
    try:
        q = db.query(Interaction)
        if hcp_name:
            q = q.filter(Interaction.hcp_name.ilike(f"%{hcp_name}%"))
        if product:
            q = q.filter(Interaction.products_discussed.ilike(f"%{product}%"))
        if sentiment:
            q = q.filter(Interaction.sentiment == sentiment)
        rows = q.order_by(Interaction.created_at.desc()).limit(limit).all()
        results = [{
            "id": r.id, "hcp_name": r.hcp_name, "interaction_type": r.interaction_type,
            "products_discussed": r.products_discussed, "sentiment": r.sentiment,
            "summary": r.summary, "created_at": r.created_at.isoformat(),
        } for r in rows]
        return json.dumps({"status": "ok", "count": len(results), "results": results})
    finally:
        db.close()


@tool
def schedule_follow_up(interaction_id: str, due_date: str, note: Optional[str] = None) -> str:
    """Schedule a follow-up task for a given interaction. due_date should be an
    ISO date string like 2026-08-01. note is an optional reminder detail."""
    db = SessionLocal()
    try:
        interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
        if not interaction:
            return json.dumps({"status": "error", "message": f"No interaction found with id {interaction_id}"})
        follow_up = FollowUp(interaction_id=interaction_id, due_date=due_date, note=note)
        db.add(follow_up)
        db.commit()
        db.refresh(follow_up)
        return json.dumps({"status": "scheduled", "follow_up_id": follow_up.id, "due_date": due_date})
    finally:
        db.close()


@tool
def check_compliance(interaction_id: str) -> str:
    """Run a compliance check over an interaction's notes (e.g. off-label claims,
    outcome guarantees) and store the resulting flag and reason on the interaction."""
    db = SessionLocal()
    try:
        interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
        if not interaction:
            return json.dumps({"status": "error", "message": f"No interaction found with id {interaction_id}"})
        llm = get_llm()
        prompt = COMPLIANCE_PROMPT.format(text=interaction.raw_notes or interaction.summary or "")
        result = llm.invoke(prompt)
        parsed = _safe_json(result.content)
        interaction.compliance_flag = parsed.get("flag", "None")
        interaction.compliance_reason = parsed.get("reason", "")
        db.commit()
        return json.dumps({
            "status": "checked",
            "interaction_id": interaction.id,
            "flag": interaction.compliance_flag,
            "reason": interaction.compliance_reason,
        })
    finally:
        db.close()


ALL_TOOLS = [log_interaction, edit_interaction, search_interactions, schedule_follow_up, check_compliance]
