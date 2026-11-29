import { NextFunction, Request, Response } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";
import config from "../config";
import { pool } from "../db";

const auth = async (req: Request, res: Response, next: NextFunction) => {
  // console.log(req.headers.authorization)
  const token = req.headers.authorization;
  if (!token) {
    res.status(401).json({
      success: false,
      message: "Unauthorized User!",
    });
  }

  const decode = jwt.verify(token as string, config.jwt_secret) as JwtPayload;
  const user = await pool.query(
    `
    SELECT * FROM users WHERE email=$1
    `,
    [decode.email],
  );

  delete user.rows[0].password;

  if (user.rowCount === 0) {
    res.status(404).json({
      success: false,
      message: "User not found!",
    });
  }

  if (user.rows[0].role !== "organizer") {
    res.status(403).json({
      success: false,
      message: "Unauthorized access!",
    });
  }

  req.user = decode;
  console.log(req.user)

  next();
};

export default auth;
