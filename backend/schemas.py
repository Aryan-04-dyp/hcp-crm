from typing import Optional, List
from pydantic import BaseModel, Field
import datetime


class InteractionCreate(BaseModel):
    hcp_name: str
    hcp_specialty: Optional[str] = None
    interaction_type: str = "Visit"
    products_discussed: Optional[str] = None
    sentiment: Optional[str] = None
    raw_notes: Optional[str] = None
    source: str = "form"


class InteractionUpdate(BaseModel):
    hcp_name: Optional[str] = None
    hcp_specialty: Optional[str] = None
    interaction_type: Optional[str] = None
    products_discussed: Optional[str] = None
    sentiment: Optional[str] = None
    raw_notes: Optional[str] = None
    summary: Optional[str] = None


class FollowUpOut(BaseModel):
    id: str
    due_date: str
    note: Optional[str] = None
    status: str

    class Config:
        from_attributes = True


class InteractionOut(BaseModel):
    id: str
    hcp_name: str
    hcp_specialty: Optional[str] = None
    interaction_type: str
    products_discussed: Optional[str] = None
    sentiment: Optional[str] = None
    raw_notes: Optional[str] = None
    summary: Optional[str] = None
    compliance_flag: Optional[str] = None
    compliance_reason: Optional[str] = None
    source: str
    created_at: datetime.datetime
    updated_at: datetime.datetime
    follow_ups: List[FollowUpOut] = []

    class Config:
        from_attributes = True


class ChatRequest(BaseModel):
    message: str
    thread_id: str = Field(default="default-thread")


class ChatResponse(BaseModel):
    reply: str
    tool_calls: List[str] = []
    interaction: Optional[InteractionOut] = None
