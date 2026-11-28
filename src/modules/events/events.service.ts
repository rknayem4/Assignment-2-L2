import { pool } from "../../db";

const eventsCreateIntoDB = async (payload: any) => {
  const {
    organizer_id,
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price,
  } = payload;

  const result = await pool.query(
    `
      INSERT INTO events (
        organizer_id,
        title,
        description,
        category,
        date,
        location,
        total_seats,
        available_seats,
        price
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $7, $8)
      RETURNING *
    `,
    [
      organizer_id,
      title,
      description,
      category,
      date,
      location,
      total_seats,
      price,
    ],
  );

  return result;
};

const getAllEventsIntoDb = async () => {
  const result = await pool.query(`
      SELECT * FROM events
      `);
  return result;
};

const getSingleEventIntoDB = async (id: string) => {
  const result = await pool.query(
    `
      SELECT * FROM events WHERE id=$1
      `,
    [id],
  );
  return result;
};

const deletedEventsIntoDb = async (id: string) => {
  const result = await pool.query(
    `
     DELETE FROM events
     WHERE id=$1
      `,
    [id],
  );
  return result;
};

const eventsUpdateIntoDB = async (eventId: number, payload: any) => {
  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    available_seats,
    price,
  } = payload;

  const result = await pool.query(
    `
      UPDATE events
      SET
        title = COALESCE($1, title),
        description = COALESCE($2, description),
        category = COALESCE($3, category),
        date = COALESCE($4, date),
        location = COALESCE($5, location),
        total_seats = COALESCE($6, total_seats),
        available_seats = COALESCE($7, available_seats),
        price = COALESCE($8, price),
        updated_at = NOW()
      WHERE id = $9
      RETURNING *
    `,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats,
      price,
      eventId,
    ],
  );

  if (result.rowCount === 0) {
    throw new Error("Event not found!");
  }

  return result.rows[0];
};

export const eventsService = {
  eventsCreateIntoDB,
  getAllEventsIntoDb,
  getSingleEventIntoDB,
  deletedEventsIntoDb,
  eventsUpdateIntoDB,
};
