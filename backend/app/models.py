import enum
import uuid
from datetime import datetime

from sqlalchemy import (
    Column, String, Integer, Float, DateTime, ForeignKey, Boolean, Enum
)
from sqlalchemy.orm import relationship

from .database import Base

def gen_id():
    return uuid.uuid4().hex[:12]

class MissionPhase(str, enum.Enum):
    SCOPING = "scoping"
    BUILDING = "building"
    CLIENT_REVIEW = "client_review"
    ACCEPTED = "accepted"

class PaymentStatus(str, enum.Enum):
    UNFUNDED = "unfunded"
    FUNDED = "funded"
    RELEASED = "released"

class Urgency(str, enum.Enum):
    THIS_WEEK = "this_week"
    THIS_MONTH = "this_month"
    EXPLORING = "exploring"

class BudgetRange(str, enum.Enum):
    UNDER_1K = "under_1k"
    ONE_TO_3K = "1k_3k"
    THREE_K_PLUS = "3k_plus"
    NOT_SURE = "not_sure"

class LeadStatus(str, enum.Enum):
    NEW = "new"
    SCOPED = "scoped"
    ARCHIVED = "archived"

class Lead(Base):
    __tablename__ = "leads"

    id = Column(String, primary_key=True, default=gen_id)
    business_name = Column(String, nullable=False)
    email = Column(String, nullable=False)
    problem_statement = Column(String, nullable=False)

    urgency = Column(Enum(Urgency), nullable=True)
    budget_range = Column(Enum(BudgetRange), nullable=True)

    status = Column(Enum(LeadStatus), default=LeadStatus.NEW)
    mission_id = Column(String, ForeignKey("missions.id"), nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)

class Engineer(Base):
    __tablename__ = "engineers"

    id = Column(String, primary_key=True, default=gen_id)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False)

    stripe_account_id = Column(String, nullable=True)
    onboarding_complete = Column(Boolean, default=False)

    missions = relationship("Mission", back_populates="engineer")

class Mission(Base):
    __tablename__ = "missions"

    id = Column(String, primary_key=True, default=gen_id)
    title = Column(String, nullable=False)
    client_name = Column(String, nullable=False)
    client_email = Column(String, nullable=True)

    problem_statement = Column(String, nullable=True)
    budget_cents = Column(Integer, nullable=False)
    currency = Column(String, default="eur")

    phase = Column(Enum(MissionPhase), default=MissionPhase.SCOPING)
    payment_status = Column(Enum(PaymentStatus), default=PaymentStatus.UNFUNDED)

    engineer_id = Column(String, ForeignKey("engineers.id"), nullable=True)
    engineer = relationship("Engineer", back_populates="missions")

    deadline = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    stripe_checkout_session_id = Column(String, nullable=True)
    stripe_payment_intent_id = Column(String, nullable=True)
    stripe_transfer_id = Column(String, nullable=True)

    criteria = relationship("Criterion", back_populates="mission", cascade="all, delete-orphan")

class Criterion(Base):
    __tablename__ = "criteria"

    id = Column(String, primary_key=True, default=gen_id)
    mission_id = Column(String, ForeignKey("missions.id"), nullable=False)
    label = Column(String, nullable=False)
    done = Column(Boolean, default=False)

    mission = relationship("Mission", back_populates="criteria")
