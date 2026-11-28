import { Pool } from "pg";
import dotenv from "dotenv";
dotenv.config();

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export const initDB = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255),
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,

        role VARCHAR(255) DEFAULT 'attendee'
        CHECK (role IN ('attendee', 'organizer')),

        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await pool.query(`
      
      CREATE TABLE IF NOT EXISTS events (
    id SERIAL PRIMARY KEY,
    organizer_id INT REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(255),
    date TIMESTAMP,
    location TEXT,

    total_seats INT NOT NULL,
    available_seats INT NOT NULL DEFAULT 0 ,

    price NUMERIC(10, 2) NOT NULL DEFAULT 0,

    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),

    CHECK (total_seats >= 0),
    CHECK (available_seats >= 0),
    CHECK (available_seats <= total_seats),
    CHECK (price >= 0)
);

    `);

    await pool.query(`
      
CREATE TABLE IF NOT EXISTS bookings (
    id SERIAL PRIMARY KEY,

    event_id INT REFERENCES events(id) ON DELETE CASCADE NOT NULL,

    attendee_id INT REFERENCES users(id) ON DELETE CASCADE NOT NULL,

    tickets_booked INT NOT NULL,

    total_price NUMERIC(10, 2) NOT NULL,

    status VARCHAR(50) DEFAULT 'confirmed',

    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),

    CHECK (tickets_booked > 0),
    CHECK (total_price >= 0),
    CHECK (status IN ('confirmed', 'cancelled'))
);

      `);
    console.log("Database is connected!!");
  } catch (error) {
    console.log(error);
  }
};
