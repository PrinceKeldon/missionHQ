from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, EmailStr

from .models import MissionPhase, PaymentStatus, Urgency, BudgetRange, LeadStatus

class EngineerCreate(BaseModel):
    name: str
    email: EmailStr

class EngineerOut(BaseModel):
    id: str
    name: str
    email: str
    stripe_account_id: Optional[str] = None
    onboarding_complete: bool

    class Config:
        from_attributes = True

class CriterionCreate(BaseModel):
    label: str

class CriterionOut(BaseModel):
    id: str
    label: str
    done: bool

    class Config:
        from_attributes = True

class LeadCreate(BaseModel):
    business_name: str
    email: EmailStr
    problem_statement: str
    urgency: Optional[Urgency] = None
    budget_range: Optional[BudgetRange] = None

class LeadOut(BaseModel):
    id: str
    business_name: str
    email: str
    problem_statement: str
    urgency: Optional[Urgency]
    budget_range: Optional[BudgetRange]
    status: LeadStatus
    mission_id: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True

class LeadConvert(BaseModel):
    title: str
    budget_cents: int
    currency: str = "eur"
    engineer_id: Optional[str] = None
    deadline: Optional[datetime] = None
    criteria: List[str] = []

class MissionCreate(BaseModel):
    title: str
    client_name: str
    client_email: Optional[EmailStr] = None
    problem_statement: Optional[str] = None
    budget_cents: int
    currency: str = "eur"
    engineer_id: Optional[str] = None
    deadline: Optional[datetime] = None
    criteria: List[str] = []

class MissionOut(BaseModel):
    id: str
    title: str
    client_name: str
    client_email: Optional[str]
    problem_statement: Optional[str]
    budget_cents: int
    currency: str
    phase: MissionPhase
    payment_status: PaymentStatus
    engineer_id: Optional[str]
    deadline: Optional[datetime]
    created_at: datetime
    criteria: List[CriterionOut] = []

    class Config:
        from_attributes = True

class FeedbackCreate(BaseModel):
    feedback: str
