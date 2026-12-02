
import { NextFunction, Request, Response } from "express";

const authOrganizer = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (req.user.role !== "organizer") {
    return res.status(403).json({
      success: false,
      message: "Forbidden",
    });
  }

  next();
};

export default authOrganizer;
