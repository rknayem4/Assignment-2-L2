import { pool } from "../../db";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import config from "../../config";
import { ILoginUser, IRegisterUser } from "./auth.interface";
import { IJwtPayload } from "../../middleware/user.interface";

const registerUserIntoDB = async (payload: IRegisterUser) => {
  const { name, email, password, role } = payload;

  const existingUser = await pool.query(
    `SELECT id FROM users WHERE email = $1`,
    [email],
  );

  if (existingUser.rowCount !== 0) {
    const error: any = new Error("Email already exists!");
    error.statusCode = 409;
    throw error;
  }

  const hashPassword = await bcrypt.hash(password, 10);
  const result = await pool.query(
    `
    INSERT INTO users(name, email, password, role ) VALUES
    ($1, $2, $3, $4) RETURNING *
    `,
    [name, email, hashPassword, role],
  );
  delete result.rows[0].password;
  return result;
};

const loginUserIntoDB = async (payload: ILoginUser) => {
  const { email, password } = payload;
  const user = await pool.query(
    `
    SELECT * FROM users WHERE email=$1
    `,
    [email],
  );
  if (user.rowCount === 0) {
    const error: any = new Error("Invalid Email or Password!");
    error.statusCode = 401;
    throw error;
  }

  const matchPassword = await bcrypt.compare(password, user.rows[0].password);
  if (!matchPassword) {
    const error: any = new Error("Invalid Email or Password!");
    error.statusCode = 401;
    throw error;
  }
  // console.log(matchPassword)
  const jwtPayload: IJwtPayload = {
    id: user.rows[0].id,
    role: user.rows[0].role,
  };
  // console.log(jwtPayload);
  delete user.rows[0].password;
  const token = jwt.sign(jwtPayload, process.env.JWT_SECRET as string, {
    expiresIn: "1d",
  });
  return { token, user: user.rows[0] };
};

export const authService = {
  registerUserIntoDB,
  loginUserIntoDB,
};
