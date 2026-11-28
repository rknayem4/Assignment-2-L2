import express, {
  type Application,
  type Request,
  type Response,
} from "express";
import dotenv from "dotenv";
import { authRoute } from "./modules/auth/auth.route";


dotenv.config();
const app: Application = express();
// const port = config.port

app.use(express.json());
app.use(express.text());

app.use("/api/v1/auth", authRoute);

app.get("/", (req: Request, res: Response) => {
  // console.log(req)
  res.status(200).json({
    success: true,
    message: "This is root route",
    author: "PH",
  });
});



export default app;