from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION = timedelta(days=7)

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

security = HTTPBearer()

# Models
class UserRegister(BaseModel):
    email: EmailStr
    password: str
    name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: User

class Question(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    question: str
    answer: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class QuestionCreate(BaseModel):
    question: str
    answer: str

class QuestionUpdate(BaseModel):
    question: Optional[str] = None
    answer: Optional[str] = None

class InterviewSession(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    questions_practiced: List[dict]
    total_questions: int
    score: float
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class InterviewSessionCreate(BaseModel):
    questions_practiced: List[dict]
    total_questions: int
    score: float

class EvaluateAnswerRequest(BaseModel):
    question: str
    expected_answer: str
    user_answer: str

class EvaluateAnswerResponse(BaseModel):
    score: float
    feedback: str
    is_correct: bool

# Helper Functions
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, email: str) -> str:
    payload = {
        "user_id": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + JWT_EXPIRATION
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def verify_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    token = credentials.credentials
    return verify_token(token)

# Auth Routes
@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserRegister):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create new user
    hashed_pw = hash_password(user_data.password)
    user = User(
        email=user_data.email,
        name=user_data.name
    )
    
    user_doc = user.model_dump()
    user_doc['password'] = hashed_pw
    user_doc['created_at'] = user_doc['created_at'].isoformat()
    
    await db.users.insert_one(user_doc)
    
    token = create_token(user.id, user.email)
    return TokenResponse(access_token=token, user=user)

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user_doc = await db.users.find_one({"email": credentials.email})
    if not user_doc or not verify_password(credentials.password, user_doc['password']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    user = User(
        id=user_doc['id'],
        email=user_doc['email'],
        name=user_doc['name'],
        created_at=datetime.fromisoformat(user_doc['created_at']) if isinstance(user_doc['created_at'], str) else user_doc['created_at']
    )
    
    token = create_token(user.id, user.email)
    return TokenResponse(access_token=token, user=user)

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: dict = Depends(get_current_user)):
    user_doc = await db.users.find_one({"id": current_user['user_id']}, {"_id": 0, "password": 0})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    
    if isinstance(user_doc['created_at'], str):
        user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
    
    return User(**user_doc)

# Question Routes
@api_router.post("/questions", response_model=Question)
async def create_question(question_data: QuestionCreate, current_user: dict = Depends(get_current_user)):
    question = Question(
        user_id=current_user['user_id'],
        question=question_data.question,
        answer=question_data.answer
    )
    
    question_doc = question.model_dump()
    question_doc['created_at'] = question_doc['created_at'].isoformat()
    
    await db.questions.insert_one(question_doc)
    return question

@api_router.get("/questions", response_model=List[Question])
async def get_questions(current_user: dict = Depends(get_current_user)):
    questions = await db.questions.find({"user_id": current_user['user_id']}, {"_id": 0}).to_list(1000)
    
    for q in questions:
        if isinstance(q['created_at'], str):
            q['created_at'] = datetime.fromisoformat(q['created_at'])
    
    return questions

@api_router.get("/questions/{question_id}", response_model=Question)
async def get_question(question_id: str, current_user: dict = Depends(get_current_user)):
    question = await db.questions.find_one({"id": question_id, "user_id": current_user['user_id']}, {"_id": 0})
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    
    if isinstance(question['created_at'], str):
        question['created_at'] = datetime.fromisoformat(question['created_at'])
    
    return Question(**question)

@api_router.put("/questions/{question_id}", response_model=Question)
async def update_question(question_id: str, update_data: QuestionUpdate, current_user: dict = Depends(get_current_user)):
    question = await db.questions.find_one({"id": question_id, "user_id": current_user['user_id']}, {"_id": 0})
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    
    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    if update_dict:
        await db.questions.update_one({"id": question_id}, {"$set": update_dict})
        question.update(update_dict)
    
    if isinstance(question['created_at'], str):
        question['created_at'] = datetime.fromisoformat(question['created_at'])
    
    return Question(**question)

@api_router.delete("/questions/{question_id}")
async def delete_question(question_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.questions.delete_one({"id": question_id, "user_id": current_user['user_id']})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Question not found")
    return {"message": "Question deleted successfully"}

# AI Evaluation Route
@api_router.post("/evaluate-answer", response_model=EvaluateAnswerResponse)
async def evaluate_answer(request: EvaluateAnswerRequest, current_user: dict = Depends(get_current_user)):
    try:
        # Initialize AI chat
        chat = LlmChat(
            api_key=os.environ['EMERGENT_LLM_KEY'],
            session_id=f"eval_{current_user['user_id']}_{uuid.uuid4()}",
            system_message="You are an expert interview coach. Evaluate the candidate's answer and provide constructive feedback."
        ).with_model("openai", "gpt-4o")
        
        # Create evaluation prompt
        evaluation_prompt = f"""Question: {request.question}

Expected Answer: {request.expected_answer}

Candidate's Answer: {request.user_answer}

Please evaluate the candidate's answer on a scale of 0-100 and provide constructive feedback. Format your response as:
SCORE: [number]
FEEDBACK: [your detailed feedback]"""
        
        user_message = UserMessage(text=evaluation_prompt)
        response = await chat.send_message(user_message)
        
        # Parse response
        lines = response.strip().split('\n')
        score = 0
        feedback = ""
        
        for line in lines:
            if line.startswith('SCORE:'):
                try:
                    score = float(line.split(':', 1)[1].strip())
                except:
                    score = 50
            elif line.startswith('FEEDBACK:'):
                feedback = line.split(':', 1)[1].strip()
            elif feedback:  # Continue collecting feedback
                feedback += " " + line.strip()
        
        if not feedback:
            feedback = response
        
        is_correct = score >= 70
        
        return EvaluateAnswerResponse(
            score=score,
            feedback=feedback,
            is_correct=is_correct
        )
    except Exception as e:
        logger.error(f"Error evaluating answer: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error evaluating answer: {str(e)}")

# Interview Session Routes
@api_router.post("/interview-sessions", response_model=InterviewSession)
async def create_interview_session(session_data: InterviewSessionCreate, current_user: dict = Depends(get_current_user)):
    session = InterviewSession(
        user_id=current_user['user_id'],
        questions_practiced=session_data.questions_practiced,
        total_questions=session_data.total_questions,
        score=session_data.score
    )
    
    session_doc = session.model_dump()
    session_doc['created_at'] = session_doc['created_at'].isoformat()
    
    await db.interview_sessions.insert_one(session_doc)
    return session

@api_router.get("/interview-sessions", response_model=List[InterviewSession])
async def get_interview_sessions(current_user: dict = Depends(get_current_user)):
    sessions = await db.interview_sessions.find({"user_id": current_user['user_id']}, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    for s in sessions:
        if isinstance(s['created_at'], str):
            s['created_at'] = datetime.fromisoformat(s['created_at'])
    
    return sessions

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()