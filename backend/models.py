import datetime
import uuid

from sqlalchemy import Column, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship

from database import Base


def gen_id():
    return str(uuid.uuid4())


class Interaction(Base):
    """A single logged interaction between a field rep and a healthcare professional."""

    __tablename__ = "interactions"

    id = Column(String(36), primary_key=True, default=gen_id)
    hcp_name = Column(String(255), nullable=False)
    hcp_specialty = Column(String(255), nullable=True)
    interaction_type = Column(String(50), nullable=False, default="Visit")  # Visit / Call / Email / Virtual
    products_discussed = Column(String(500), nullable=True)  # comma separated
    sentiment = Column(String(50), nullable=True)  # Positive / Neutral / Negative
    raw_notes = Column(Text, nullable=True)  # what the rep originally said / typed
    summary = Column(Text, nullable=True)  # LLM-generated summary
    compliance_flag = Column(String(20), nullable=True)  # None / Low / Medium / High
    compliance_reason = Column(Text, nullable=True)
    source = Column(String(20), nullable=False, default="form")  # form / chat
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    follow_ups = relationship("FollowUp", back_populates="interaction", cascade="all, delete-orphan")


class FollowUp(Base):
    """A scheduled follow-up task tied to an interaction."""

    __tablename__ = "follow_ups"

    id = Column(String(36), primary_key=True, default=gen_id)
    interaction_id = Column(String(36), ForeignKey("interactions.id"), nullable=False)
    due_date = Column(String(50), nullable=False)
    note = Column(String(500), nullable=True)
    status = Column(String(20), nullable=False, default="Pending")  # Pending / Done
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    interaction = relationship("Interaction", back_populates="follow_ups")
