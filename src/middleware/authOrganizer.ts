import { NextFunction, Request, Response } from "express";
const authOrganizer = async(req: Request, res: Response, next: NextFunction)=>{
  const userRole = req.user.role
    if (userRole !== "organizer") {
    res.status(403).json({
      success: false,
      message: "Unauthorized access!",
    });
  }
  console.log(userRole)
  next()

}

export default authOrganizer