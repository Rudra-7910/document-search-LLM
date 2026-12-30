// I keep the HTTP status code and the error message together.
export class AppError extends Error {
    constructor(
        public readonly statusCode: number,
        public readonly message: string,
    ) {
        super(message);
        this.name = "AppError";
    }
}

// I use 404 when no workspace matches both the ID and the owner.
export class NotFoundError extends AppError {
    constructor(message: string = "Resource not found") {
        super(404, message);
        this.name = "NotFoundError";
    }
}

// I use 401 when I cannot identify the logged-in user.
export class UnauthorizedError extends AppError {
    constructor(message: string = "Unauthorized") {
        super(401, message);
        this.name = "UnauthorizedError";
    }
}

// I use 409 when a requested change conflicts with existing data, like a taken slug.
export class ConflictError extends AppError {
    constructor(message: string = "Conflict") {
        super(409, message);
        this.name = "ConflictError";
    }
}