import { Request, Response } from "express";
import { authService } from "./auth.service";


const registerUser = async (req: Request, res: Response) => {
  try {
    // const hashPassword = await bcrypt.hash(password, 10);
    // console.log(hashPassword)
    const result = await authService.registerUserIntoDB(req.body);
    // delete result.rows[0].password;
    // return result;
    res.status(201).json({
      success: true,
      message: "User create successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error: error,
    });
  }
};

export const authController = {
  registerUser,
};
