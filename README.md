# AI-First CRM — HCP Module: Log Interaction Screen

An AI-first CRM concept for pharmaceutical field representatives, focused on the
**Healthcare Professional (HCP) module**. The core deliverable is the **Log Interaction
Screen**, which lets a rep log a visit, call, email, or virtual meeting with an HCP
either through a **structured form** or through a **conversational chat interface**
powered by a **LangGraph agent** running on **Groq (gemma2-9b-it)**.

> Built as a technical assignment. Video walkthrough: see the submission form / repo
> description for the recorded link.

---

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | React + Redux (Redux Toolkit), Vite, Google Inter |
| Backend | Python, FastAPI |
| AI agent framework | LangGraph |
| LLM | Groq — `gemma2-9b-it` (required), swappable to `llama-3.3-70b-versatile` |
| Database | PostgreSQL or MySQL (SQLAlchemy ORM, works with either) |

---

## Project structure

```
hcp-crm-ai/
├── backend/
│   ├── main.py               # FastAPI app, CORS, startup DB init
│   ├── database.py           # SQLAlchemy engine/session
│   ├── models.py             # Interaction, FollowUp tables
│   ├── schemas.py            # Pydantic request/response models
│   ├── agent/
│   │   ├── llm.py            # Groq ChatGroq wrapper (gemma2-9b-it)
│   │   ├── tools.py          # the 5 LangGraph tools
│   │   └── graph.py          # the StateGraph wiring LLM <-> tools
│   ├── routers/
│   │   ├── interactions.py   # CRUD for the structured form + list view
│   │   └── chat.py           # POST /chat -> runs the LangGraph agent
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── store/             # Redux Toolkit slice + store
    │   ├── api/client.js      # fetch wrapper for the backend
    │   └── components/
    │       ├── LogInteractionScreen.jsx   # form/chat toggle container
    │       ├── ModeToggle.jsx
    │       ├── StructuredForm.jsx
    │       ├── ChatInterface.jsx
    │       ├── InteractionList.jsx / InteractionCard.jsx
    │       └── EditInteractionModal.jsx
    └── package.json
```

---

## The LangGraph agent

**Role.** The agent sits between the rep's natural-language chat message and the CRM
database. Instead of filling in a form, a rep can type something like *"Just met Dr.
Sharma, discussed Cardiox, she seemed positive about switching patients over"* — the
agent decides which tool(s) to call to satisfy that request (log it, edit a prior entry,
look up history, schedule a follow-up, or check for compliance risk), executes them
against the database, and replies in plain language confirming what it did.

**Graph shape.** A single `agent` node (Groq `gemma2-9b-it`, bound to the 5 tools below)
alternates with a `tools` node (LangGraph's `ToolNode`) in a loop, using
`MemorySaver` as a checkpointer so multi-turn conversations ("log it" → "actually make
the sentiment positive") keep context per session:

```
START -> agent -> has tool_calls? --yes--> tools -> agent -> ... -> END
                              \--no--> END
```

### The 5 tools

1. **`log_interaction`** — captures a new HCP interaction. The rep's raw free text is
   passed in; if structured fields (HCP name, type, sentiment, etc.) aren't already
   known, the tool calls the LLM to do entity extraction and generates a short
   professional summary, then writes the record to the database.
2. **`edit_interaction`** — modifies a previously logged interaction by id (any subset
   of fields: HCP name, specialty, type, products, sentiment, summary).
3. **`search_interactions`** — finds past interactions by HCP name (partial match),
   product discussed, and/or sentiment — used both by the agent and to resolve an id
   before an edit when the rep doesn't give one directly.
4. **`schedule_follow_up`** — creates a follow-up reminder tied to an interaction with
   a due date and optional note.
5. **`check_compliance`** — runs the interaction's notes through the LLM to flag
   pharma-compliance risks (off-label promotion, outcome guarantees, unsubstantiated
   superiority claims) and stores a flag + reason on the record. The agent calls this
   automatically right after logging a new interaction.

---

## Setup

### 1. Database

Create an empty Postgres or MySQL database, e.g.:

```sql
CREATE DATABASE hcp_crm;
```

### 2. Backend

```bash
cd backend
python -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env   # fill in GROQ_API_KEY and DATABASE_URL
uvicorn main:app --reload --port 8000
```

Get a `GROQ_API_KEY` from https://console.groq.com. Tables are created automatically on
startup.

### 3. Frontend

```bash
cd frontend
npm install
cp .env.example .env   # VITE_API_URL should point at the backend, default is fine
npm run dev
```

Open http://localhost:5173. The backend must be running on http://localhost:8000 (or
whatever `VITE_API_URL` points to).

---

## Using the app

- **Structured form** — fill in HCP name, specialty, type, products, sentiment, and
  notes, then log it. Appears instantly in "Recent interactions" below.
- **Chat with agent** — describe the interaction conversationally. The agent extracts
  the details, logs it, runs a compliance check, and replies confirming what happened.
  Ask things like *"what did I discuss with Dr. Kapoor last time?"* or *"set a
  follow-up for Dr. Sharma on 2026-08-01"* to see the other tools in action.
- **Edit / delete** — every logged interaction (from either mode) can be edited or
  removed from the list.

---

## Notes on scope

This was built end-to-end as a working prototype for the assignment rather than a
production system — error handling, auth, and pagination are intentionally minimal so
the LangGraph agent and its 5 tools stay the focus of the review.
