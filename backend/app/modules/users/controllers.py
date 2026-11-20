from typing import Annotated

from fastapi import APIRouter, Depends, status
from fastapi.security import OAuth2PasswordRequestForm

from app.modules.users.dependencies import CurrentUserDep, UserServiceDep
from app.modules.users.schemas import TokenResponse, UserCreate, UserResponse

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post(
    "/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED
)
async def register(data: UserCreate, service: UserServiceDep):
    return await service.register(data)


@router.post("/login", response_model=TokenResponse)
async def login(
    form: Annotated[OAuth2PasswordRequestForm, Depends()], service: UserServiceDep
):
    user = await service.authenticate(form.username, form.password)
    return service.issue_token(user)


@router.get("/me", response_model=UserResponse)
async def read_me(user: CurrentUserDep):
    return user
