import { NextFunction, Request, Response } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";
import config from "../config";
import { pool } from "../db";
const auth = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeaders = req.headers.authorization;
    // console.log("authHeaders", authHeaders);
    if (!authHeaders) {
      return res.status(401).json({
        success: false,
        message: "Token is required!",
      });
    }

    const token = authHeaders.replace(/^Bearer\s+/i, "").trim();
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Token is required!",
      });
    }

    const decode = jwt.verify(token as string, config.jwt_secret) as JwtPayload;
    const user = await pool.query(
      `
    SELECT * FROM users WHERE id=$1
    `,
      [decode.id],
    );
    console.log(decode);
    if (user.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found!",
      });
    }
    delete user.rows[0].password;

    const userInfo = {
      id: decode.id,
      role: decode.role,
    };

    req.user = userInfo;
    // console.log(req.user);

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token!",
    });
  }
};

export default auth;
