from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field

PriorityLevel = Literal["Low", "Medium", "High"]


class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    email: EmailStr
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class TaskListCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)


class TaskListOut(BaseModel):
    id: int
    name: str
    user_id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=500)
    list_id: int
    due_date: date | None = None
    priority: PriorityLevel = "Medium"


class TaskUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=500)
    is_done: bool | None = None
    due_date: date | None = None
    priority: PriorityLevel | None = None


class TaskOut(BaseModel):
    id: int
    title: str
    is_done: bool
    due_date: date | None
    priority: PriorityLevel
    list_id: int
    user_id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PaginatedTasksOut(BaseModel):
    items: list[TaskOut]
    total: int
    page: int
    page_size: int
    total_pages: int
