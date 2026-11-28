import { Pool } from "pg";
import config from "../config";


export const pool = new Pool({
  connectionString: process.env.DATABASE_URL_POOLED,
});


export const initDB = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255),
        email VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,

        role VARCHAR(255) DEFAULT 'attendee'
        CHECK (role IN ('attendee', 'organizer')),

        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    console.log("Database is connected!!");
  } catch (error) {
    console.log(error);
  }
};