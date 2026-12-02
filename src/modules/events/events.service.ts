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
  } = payload || {};

  // 1. Validate empty body
  if (
    !payload ||
    typeof payload !== "object" ||
    Array.isArray(payload) ||
    Object.keys(payload).length === 0
  ) {
    const error: any = new Error("Request body cannot be empty!");
    error.statusCode = 400;
    throw error;
  }

  // 2. Check allowed fields
  const allowedFields = [
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "price",
  ];

  const hasAllowedField = Object.keys(payload).some((field) =>
    allowedFields.includes(field),
  );

  if (!hasAllowedField) {
    const error: any = new Error("No valid fields provided!");
    error.statusCode = 400;
    throw error;
  }

  // 3. available_seats cannot be updated directly
  if (available_seats !== undefined) {
    const error: any = new Error(
      "You cannot update available_seats directly!",
    );
    error.statusCode = 400;
    throw error;
  }

  // 4. Validate event ID
  if (!Number.isInteger(eventId) || eventId <= 0) {
    const error: any = new Error("Invalid event ID!");
    error.statusCode = 400;
    throw error;
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 5. Find event
    const eventResult = await client.query(
      `
      SELECT *
      FROM events
      WHERE id = $1
      FOR UPDATE
      `,
      [eventId],
    );

    if (eventResult.rowCount === 0) {
      const error: any = new Error("Event not found!");
      error.statusCode = 404;
      throw error;
    }

    // 6. Ownership check
    const event = eventResult.rows[0];

    if (Number(event.organizer_id) !== organizerId) {
      const error: any = new Error("Unauthorized access!");
      error.statusCode = 403;
      throw error;
    }

    // 7. Calculate sold tickets
    const bookingResult = await client.query(
      `
      SELECT COALESCE(SUM(tickets_booked), 0) AS sold_tickets
      FROM bookings
      WHERE event_id = $1
      AND status = 'confirmed'
      `,
      [eventId],
    );

    const soldTickets = Number(
      bookingResult.rows[0].sold_tickets,
    );

    let newAvailableSeats = event.available_seats;

    // 8. Calculate available seats
    if (total_seats !== undefined) {
      const newTotalSeats = Number(total_seats);

      if (
        !Number.isInteger(newTotalSeats) ||
        newTotalSeats < 0
      ) {
        const error: any = new Error("Invalid total seats!");
        error.statusCode = 400;
        throw error;
      }

      if (newTotalSeats < soldTickets) {
        const error: any = new Error(
          "Total seats cannot be less than sold tickets!",
        );
        error.statusCode = 400;
        throw error;
      }

      newAvailableSeats = newTotalSeats - soldTickets;
    }

    // 9. Update event
    const result = await client.query(
      `
      UPDATE events
      SET
        title = COALESCE($1, title),
        description = COALESCE($2, description),
        category = COALESCE($3, category),
        date = COALESCE($4, date),
        location = COALESCE($5, location),
        total_seats = COALESCE($6, total_seats),
        available_seats = $7,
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
        total_seats === undefined ? null : Number(total_seats),
        newAvailableSeats,
        price,
        eventId,
      ],
    );

    await client.query("COMMIT");

    return result.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};


export const eventsService = {
  eventsCreateIntoDB,
  getAllEventsIntoDb,
  getSingleEventIntoDB,
  deletedEventsIntoDb,
  eventsUpdateIntoDB,
};
