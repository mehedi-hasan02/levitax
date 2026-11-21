import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query, status
from fastapi.security import OAuth2PasswordRequestForm

from app.modules.users.dependencies import (
    AdminDep,
    CurrentUserDep,
    UserServiceDep,
    require_admin,
)
from app.modules.users.schemas import (
    TokenResponse,
    UserAdminUpdate,
    UserCreate,
    UserFilters,
    UserPage,
    UserResponse,
)

router = APIRouter(prefix="/auth", tags=["auth"])
users_router = APIRouter(
    prefix="/users", tags=["users"], dependencies=[Depends(require_admin)]
)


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


@users_router.get("", response_model=UserPage)
async def list_users(filters: Annotated[UserFilters, Query()], service: UserServiceDep):
    return await service.list_users(filters)


@users_router.patch("/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: uuid.UUID,
    data: UserAdminUpdate,
    admin: AdminDep,
    service: UserServiceDep,
):
    return await service.update_user(user_id, data, admin)
