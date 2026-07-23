import os
import stripe

stripe.api_key = os.getenv("STRIPE_SECRET_KEY", "")
PLATFORM_FEE_BPS = int(os.getenv("PLATFORM_FEE_BPS", "1000"))
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173")

def create_connected_account(email: str) -> str:
    account = stripe.Account.create(
        type="express",
        email=email,
        capabilities={"transfers": {"requested": True}},
    )
    return account.id

def create_onboarding_link(stripe_account_id: str) -> str:
    link = stripe.AccountLink.create(
        account=stripe_account_id,
        refresh_url=f"{FRONTEND_URL}/onboarding/refresh",
        return_url=f"{FRONTEND_URL}/onboarding/complete",
        type="account_onboarding",
    )
    return link.url

def is_payouts_enabled(stripe_account_id: str) -> bool:
    account = stripe.Account.retrieve(stripe_account_id)
    return bool(account.get("payouts_enabled"))

def create_checkout_session(mission_id: str, title: str, budget_cents: int, currency: str, client_email: str | None):
    session = stripe.checkout.Session.create(
        mode="payment",
        payment_method_types=["card"],
        customer_email=client_email,
        line_items=[{
            "price_data": {
                "currency": currency,
                "product_data": {"name": f"Mission: {title}"},
                "unit_amount": budget_cents,
            },
            "quantity": 1,
        }],
        metadata={"mission_id": mission_id},
        success_url=f"{FRONTEND_URL}/mission/{mission_id}?funded=true",
        cancel_url=f"{FRONTEND_URL}/mission/{mission_id}?funded=false",
    )
    return session

def create_transfer_to_engineer(stripe_account_id: str, budget_cents: int, currency: str, mission_id: str):
    fee = (budget_cents * PLATFORM_FEE_BPS) // 10_000
    payout_amount = budget_cents - fee
    transfer = stripe.Transfer.create(
        amount=payout_amount,
        currency=currency,
        destination=stripe_account_id,
        transfer_group=f"mission_{mission_id}",
        metadata={"mission_id": mission_id, "platform_fee_cents": str(fee)},
    )
    return transfer
