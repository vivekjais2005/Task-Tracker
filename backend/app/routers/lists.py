from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import TaskList, User
from app.schemas import TaskListCreate, TaskListOut

router = APIRouter(prefix="/lists", tags=["lists"])


@router.get("", response_model=list[TaskListOut])
def get_lists(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[TaskListOut]:
    lists = (
        db.query(TaskList)
        .filter(TaskList.user_id == current_user.id)
        .order_by(TaskList.created_at.asc(), TaskList.id.asc())
        .all()
    )
    return [TaskListOut.model_validate(item) for item in lists]


@router.post("", response_model=TaskListOut, status_code=status.HTTP_201_CREATED)
def create_list(
    payload: TaskListCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TaskListOut:
    name = payload.name.strip()
    if not name:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="List name cannot be empty",
        )

    task_list = TaskList(name=name, user_id=current_user.id)
    db.add(task_list)
    db.commit()
    db.refresh(task_list)
    return TaskListOut.model_validate(task_list)
