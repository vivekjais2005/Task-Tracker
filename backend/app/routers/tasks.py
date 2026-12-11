import math
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import case
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import Task, TaskList, User
from app.schemas import PaginatedTasksOut, TaskCreate, TaskOut, TaskUpdate

router = APIRouter(prefix="/tasks", tags=["tasks"])


def _get_owned_list(db: Session, list_id: int, user_id: int) -> TaskList:
    task_list = db.query(TaskList).filter(TaskList.id == list_id).first()
    if not task_list:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task list not found")
    if task_list.user_id != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to access this list")
    return task_list


def _get_owned_task(db: Session, task_id: int, user_id: int) -> Task:
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    if task.user_id != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to access this task")
    return task


@router.get("", response_model=PaginatedTasksOut)
def get_tasks(
    list_id: int | None = Query(default=None),
    status_filter: Literal["all", "active", "completed"] = Query(default="all", alias="status"),
    search: str | None = Query(default=None),
    sort_by: Literal["created_at", "due_date", "priority"] = Query(default="created_at"),
    order: Literal["asc", "desc"] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PaginatedTasksOut:
    query = db.query(Task).filter(Task.user_id == current_user.id)

    if list_id is not None:
        _get_owned_list(db, list_id, current_user.id)
        query = query.filter(Task.list_id == list_id)

    if status_filter == "active":
        query = query.filter(Task.is_done.is_(False))
    elif status_filter == "completed":
        query = query.filter(Task.is_done.is_(True))

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(Task.title.ilike(term))

    total = query.count()
    total_pages = max(1, math.ceil(total / page_size))

    if sort_by == "priority":
        priority_rank = case(
            (Task.priority == "Low", 1),
            (Task.priority == "Medium", 2),
            (Task.priority == "High", 3),
            else_=2,
        )
        primary_order = priority_rank.asc() if order == "asc" else priority_rank.desc()
        query = query.order_by(primary_order, Task.created_at.desc(), Task.id.desc())
    elif sort_by == "due_date":
        null_last = case((Task.due_date.is_(None), 1), else_=0)
        date_order = Task.due_date.asc() if order == "asc" else Task.due_date.desc()
        query = query.order_by(null_last.asc(), date_order, Task.created_at.desc(), Task.id.desc())
    else:
        created_order = Task.created_at.asc() if order == "asc" else Task.created_at.desc()
        id_order = Task.id.asc() if order == "asc" else Task.id.desc()
        query = query.order_by(created_order, id_order)

    offset = (page - 1) * page_size
    items = query.offset(offset).limit(page_size).all()

    return PaginatedTasksOut(
        items=[TaskOut.model_validate(item) for item in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.post("", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
def create_task(
    payload: TaskCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TaskOut:
    title = payload.title.strip()
    if not title:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Task title cannot be empty",
        )

    _get_owned_list(db, payload.list_id, current_user.id)
    task = Task(
        title=title,
        list_id=payload.list_id,
        user_id=current_user.id,
        due_date=payload.due_date,
        priority=payload.priority,
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return TaskOut.model_validate(task)


@router.patch("/{task_id}", response_model=TaskOut)
def update_task(
    task_id: int,
    payload: TaskUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TaskOut:
    task = _get_owned_task(db, task_id, current_user.id)

    if payload.title is not None:
        trimmed = payload.title.strip()
        if not trimmed:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Task title cannot be empty",
            )
        task.title = trimmed

    if payload.is_done is not None:
        task.is_done = payload.is_done

    if "due_date" in payload.model_fields_set:
        task.due_date = payload.due_date

    if payload.priority is not None:
        task.priority = payload.priority

    db.commit()
    db.refresh(task)
    return TaskOut.model_validate(task)


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(
    task_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    task = _get_owned_task(db, task_id, current_user.id)
    db.delete(task)
    db.commit()
