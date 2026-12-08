from fastapi import FastAPI
from pydantic import BaseModel

from advisor import advise

app = FastAPI(title="Spendwise advisor service", version="1.0.0")


class Category(BaseModel):
    key: str
    label: str
    essential: bool
    spentCents: int
    sharePct: float


class Cut(BaseModel):
    key: str
    label: str
    cutCents: int
    pctOfCategory: float


class Scenario(BaseModel):
    savePct: int
    targetSavingsCents: int
    currentSavingsCents: int
    shortfallCents: int
    alreadyMet: bool
    uncoveredCents: int
    cuts: list[Cut]


class AdviseRequest(BaseModel):
    month: str
    incomeCents: int
    spentCents: int
    categories: list[Category]
    scenarios: list[Scenario]


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


@app.post("/advise")
def advise_endpoint(request: AdviseRequest) -> dict:
    return advise(request.model_dump())
