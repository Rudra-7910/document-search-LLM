import type {NextFunction, Request, Response} from "express";

// I use this type for async controllers that send their response through res.
type AsyncHandler = (req: Request, res: Response, next: NextFunction) => Promise<void>;

// I forward rejected promises to Express with next(error) so controllers can skip try/catch.
export function asyncHandler(handler: AsyncHandler): (req: Request, res: Response, next: NextFunction) => void {
    return (req: Request, res: Response, next: NextFunction) => {
        handler(req, res, next).catch(next);
    };
}