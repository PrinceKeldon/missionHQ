import os
from datetime import datetime

import stripe
from dotenv import load_dotenv
from fastapi import FastAPI, Depends, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

load_dotenv()

from . import models, schemas, stripe_service
from .database import engine, get_db, Base

Base.metadata.create_all(bind=engine)

app = FastAPI(title="MissionHQ API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

WEBHOOK_SECRET = os.getenv("STRIPE_WEBHOOK_SECRET", "")

# ---------------------------------------------------------------------------
# Engineers
# ---------------------------------------------------------------------------

@app.post("/engineers", response_model=schemas.EngineerOut)
def create_engineer(payload: schemas.EngineerCreate, db: Session = Depends(get_db)):
    existing = db.query(models.Engineer).filter(models.Engineer.email == payload.email).first()
    if existing:
        raise HTTPException(400, "An engineer with this email already exists.")
    stripe_account_id = stripe_service.create_connected_account(payload.email)
    eng = models.Engineer(name=payload.name, email=payload.email, stripe_account_id=stripe_account_id)
    db.add(eng)
    db.commit()
    db.refresh(eng)
    return eng

@app.get("/engineers/{engineer_id}/onboarding-link")
def get_onboarding_link(engineer_id: str, db: Session = Depends(get_db)):
    eng = db.query(models.Engineer).get(engineer_id)
    if not eng or not eng.stripe_account_id:
        raise HTTPException(404, "Engineer not found or has no Stripe account yet.")
    url = stripe_service.create_onboarding_link(eng.stripe_account_id)
    return {"url": url}

@app.get("/engineers/{engineer_id}/status")
def get_engineer_status(engineer_id: str, db: Session = Depends(get_db)):
    eng = db.query(models.Engineer).get(engineer_id)
    if not eng:
        raise HTTPException(404, "Engineer not found.")
    enabled = stripe_service.is_payouts_enabled(eng.stripe_account_id) if eng.stripe_account_id else False
    if enabled and not eng.onboarding_complete:
        eng.onboarding_complete = True
        db.commit()
    return {"payouts_enabled": enabled}

@app.get("/engineers", response_model=list[schemas.EngineerOut])
def list_engineers(db: Session = Depends(get_db)):
    return db.query(models.Engineer).all()

# ---------------------------------------------------------------------------
# Leads
# ---------------------------------------------------------------------------

@app.post("/leads", response_model=schemas.LeadOut)
def create_lead(payload: schemas.LeadCreate, db: Session = Depends(get_db)):
    lead = models.Lead(
        business_name=payload.business_name,
        email=payload.email,
        problem_statement=payload.problem_statement,
        urgency=payload.urgency,
        budget_range=payload.budget_range,
    )
    db.add(lead)
    db.commit()
    db.refresh(lead)
    return lead

@app.get("/leads", response_model=list[schemas.LeadOut])
def list_leads(db: Session = Depends(get_db)):
    return db.query(models.Lead).order_by(models.Lead.created_at.desc()).all()

@app.get("/leads/{lead_id}", response_model=schemas.LeadOut)
def get_lead(lead_id: str, db: Session = Depends(get_db)):
    lead = db.query(models.Lead).get(lead_id)
    if not lead:
        raise HTTPException(404, "Lead not found.")
    return lead

@app.patch("/leads/{lead_id}/archive", response_model=schemas.LeadOut)
def archive_lead(lead_id: str, db: Session = Depends(get_db)):
    lead = db.query(models.Lead).get(lead_id)
    if not lead:
        raise HTTPException(404, "Lead not found.")
    lead.status = models.LeadStatus.ARCHIVED
    db.commit()
    db.refresh(lead)
    return lead

@app.post("/leads/{lead_id}/convert", response_model=schemas.MissionOut)
def convert_lead(lead_id: str, payload: schemas.LeadConvert, db: Session = Depends(get_db)):
    lead = db.query(models.Lead).get(lead_id)
    if not lead:
        raise HTTPException(404, "Lead not found.")
    if lead.status == models.LeadStatus.SCOPED:
        raise HTTPException(400, "This lead has already been converted into a mission.")

    mission = models.Mission(
        title=payload.title,
        client_name=lead.business_name,
        client_email=lead.email,
        problem_statement=lead.problem_statement,
        budget_cents=payload.budget_cents,
        currency=payload.currency,
        engineer_id=payload.engineer_id,
        deadline=payload.deadline,
    )
    db.add(mission)
    db.flush()

    for label in payload.criteria:
        db.add(models.Criterion(mission_id=mission.id, label=label))

    lead.status = models.LeadStatus.SCOPED
    lead.mission_id = mission.id

    db.commit()
    db.refresh(mission)
    return mission

# ---------------------------------------------------------------------------
# Missions
# ---------------------------------------------------------------------------

@app.post("/missions", response_model=schemas.MissionOut)
def create_mission(payload: schemas.MissionCreate, db: Session = Depends(get_db)):
    mission = models.Mission(
        title=payload.title,
        client_name=payload.client_name,
        client_email=payload.client_email,
        problem_statement=payload.problem_statement,
        budget_cents=payload.budget_cents,
        currency=payload.currency,
        engineer_id=payload.engineer_id,
        deadline=payload.deadline,
    )
    db.add(mission)
    db.flush()

    for label in payload.criteria:
        db.add(models.Criterion(mission_id=mission.id, label=label))

    db.commit()
    db.refresh(mission)
    return mission

@app.get("/missions", response_model=list[schemas.MissionOut])
def list_missions(db: Session = Depends(get_db)):
    return db.query(models.Mission).order_by(models.Mission.created_at.desc()).all()

@app.get("/missions/{mission_id}", response_model=schemas.MissionOut)
def get_mission(mission_id: str, db: Session = Depends(get_db)):
    mission = db.query(models.Mission).get(mission_id)
    if not mission:
        raise HTTPException(404, "Mission not found.")
    return mission

@app.post("/missions/{mission_id}/criteria", response_model=schemas.CriterionOut)
def add_criterion(mission_id: str, payload: schemas.CriterionCreate, db: Session = Depends(get_db)):
    mission = db.query(models.Mission).get(mission_id)
    if not mission:
        raise HTTPException(404, "Mission not found.")
    crit = models.Criterion(mission_id=mission_id, label=payload.label)
    db.add(crit)
    db.commit()
    db.refresh(crit)
    return crit

@app.patch("/missions/{mission_id}/criteria/{criterion_id}/toggle", response_model=schemas.CriterionOut)
def toggle_criterion(mission_id: str, criterion_id: str, db: Session = Depends(get_db)):
    crit = db.query(models.Criterion).filter_by(id=criterion_id, mission_id=mission_id).first()
    if not crit:
        raise HTTPException(404, "Criterion not found.")
    crit.done = not crit.done
    db.commit()
    db.refresh(crit)
    return crit

@app.post("/missions/{mission_id}/advance", response_model=schemas.MissionOut)
def advance_phase(mission_id: str, db: Session = Depends(get_db)):
    mission = db.query(models.Mission).get(mission_id)
    if not mission:
        raise HTTPException(404, "Mission not found.")

    order = list(models.MissionPhase)
    idx = order.index(mission.phase)

    if idx == order.index(models.MissionPhase.CLIENT_REVIEW):
        if mission.payment_status != models.PaymentStatus.FUNDED:
            raise HTTPException(400, "Mission can't be accepted until the client's payment has cleared.")
        if not mission.engineer_id:
            raise HTTPException(400, "Mission has no engineer assigned to pay out.")
        engineer = db.query(models.Engineer).get(mission.engineer_id)
        if not engineer.stripe_account_id or not stripe_service.is_payouts_enabled(engineer.stripe_account_id):
            raise HTTPException(400, "Engineer hasn't completed Stripe payout onboarding yet.")

        transfer = stripe_service.create_transfer_to_engineer(
            engineer.stripe_account_id, mission.budget_cents, mission.currency, mission.id
        )
        mission.stripe_transfer_id = transfer.id
        mission.payment_status = models.PaymentStatus.RELEASED

    if idx + 1 < len(order):
        mission.phase = order[idx + 1]

    db.commit()
    db.refresh(mission)
    return mission

@app.post("/missions/{mission_id}/feedback")
def submit_feedback(mission_id: str, payload: schemas.FeedbackCreate, db: Session = Depends(get_db)):
    mission = db.query(models.Mission).get(mission_id)
    if not mission:
        raise HTTPException(404, "Mission not found.")
    return {"received": True, "feedback": payload.feedback}

# ---------------------------------------------------------------------------
# Payments
# ---------------------------------------------------------------------------

@app.post("/missions/{mission_id}/checkout")
def create_checkout(mission_id: str, db: Session = Depends(get_db)):
    mission = db.query(models.Mission).get(mission_id)
    if not mission:
        raise HTTPException(404, "Mission not found.")

    session = stripe_service.create_checkout_session(
        mission.id, mission.title, mission.budget_cents, mission.currency, mission.client_email
    )
    mission.stripe_checkout_session_id = session.id
    db.commit()
    return {"checkout_url": session.url}

@app.post("/webhooks/stripe")
async def stripe_webhook(request: Request, db: Session = Depends(get_db)):
    payload = await request.body()
    sig_header = request.headers.get("stripe-signature")

    try:
        event = stripe.Webhook.construct_event(payload, sig_header, WEBHOOK_SECRET)
    except (ValueError, stripe.error.SignatureVerificationError):
        raise HTTPException(400, "Invalid webhook signature.")

    if event["type"] == "checkout.session.completed":
        session = event["data"]["object"]
        mission_id = session.get("metadata", {}).get("mission_id")
        mission = db.query(models.Mission).get(mission_id) if mission_id else None
        if mission:
            mission.payment_status = models.PaymentStatus.FUNDED
            mission.stripe_payment_intent_id = session.get("payment_intent")
            db.commit()

    return {"received": True}

@app.get("/")
def root():
    return {"status": "MissionHQ API is running."}
