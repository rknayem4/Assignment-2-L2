import { pool } from "../../db";

const eventsCreateIntoDB = async (payload: any, organizerId: number) => {
  const { title, description, category, date, location, total_seats, price } =
    payload;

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
      organizerId,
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
    SELECT
      e.id,
      e.title,
      e.description,
      e.category,
      e.date,
      e.location,
      e.total_seats,
      e.available_seats,
      e.price,
      e.organizer_id,

      json_build_object(
        'id', u.id,
        'name', u.name,
        'email', u.email
      ) AS organizer,

      e.created_at,
      e.updated_at

    FROM events AS e

    INNER JOIN users AS u
      ON e.organizer_id = u.id

    WHERE e.id = $1
    `,
    [id],
  );

  return result;
};

const deletedEventsIntoDb = async (id: string, organizerId: number) => {
  const eventResult = await pool.query(
    `
        SELECT *
        FROM events
        WHERE id = $1
        
      `,
    [id],
  );

  if (eventResult.rowCount === 0) {
    throw new Error("Event not found");
  }
  if (eventResult.rows[0].organizer_id !== organizerId) {
    throw new Error("Unauthorize access!");
  }
  // console.log(eventResult.rows[0].organizer_id, organizerId);
  const result = await pool.query(
    `
     DELETE FROM events
     WHERE id=$1
      `,
    [id],
  );
  return result;
};

const eventsUpdateIntoDB = async (
  eventId: number,
  payload: any,
  organizerId: number,
) => {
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

  const eventResult = await pool.query(
    `
        SELECT *
        FROM events
        WHERE id = $1
        
      `,
    [eventId],
  );
  if (eventResult.rows[0].organizer_id !== organizerId) {
    throw new Error("Unauthorize access!");
  }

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
