class AppError(Exception):

    status_code = 400
    error = "BAD_REQUEST"

    def __init__(self, message: str, details: dict | None = None) -> None:
        super().__init__(message)
        self.message = message
        self.details = details or {}


class NotFoundError(AppError):
    status_code = 404
    error = "NOT_FOUND"

    def __init__(self, resource: str, key: object) -> None:
        super().__init__(
            f"{resource} '{key}' not found.",
            {"resource": resource, "key": str(key)},
        )


class ConflictError(AppError):
    status_code = 409
    error = "CONFLICT"


class AuthenticationError(AppError):
    status_code = 401
    error = "UNAUTHORIZED"

    def __init__(self, message: str = "Invalid email or password.") -> None:
        super().__init__(message)


class PermissionDeniedError(AppError):
    status_code = 403
    error = "FORBIDDEN"

    def __init__(self, message: str = "You do not have permission to do this.") -> None:
        super().__init__(message)


class BusinessRuleError(AppError):
    status_code = 422
    error = "BUSINESS_RULE"
