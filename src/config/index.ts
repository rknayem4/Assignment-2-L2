import dotenv from "dotenv";
import path from "path";

dotenv.config({
  path: path.join(process.cwd(), "env"),
});

const config = {
  port: 8000,
  connection_string: process.env.DATABASE_URL as string,
  jwt_secret: process.env.JWT_SECRET_KEY as string,
};

export default config;
