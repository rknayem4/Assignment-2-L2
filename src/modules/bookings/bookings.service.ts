import { pool } from "../../db";
import { IBookingCreate } from "./bookings.interface";

const createBookingsIntoDB = async (
  payload: IBookingCreate,
  attendeeId: number,
) => {
  const { event_id, tickets_booked } = payload;

  // Validate input
  if (
    !Number.isInteger(event_id) ||
    event_id <= 0 ||
    !Number.isInteger(tickets_booked) ||
    tickets_booked <= 0
  ) {
    const error: any = new Error("Invalid booking information!");
    error.statusCode = 400;
    throw error;
  }
  if (!Number.isInteger(event_id) || event_id <= 0) {
    const error: any = new Error("Invalid booking information!");
    error.statusCode = 404;
    throw error;
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Find event and lock the row
    const eventResult = await client.query(
      `
        SELECT *
        FROM events
        WHERE id = $1
        FOR UPDATE
      `,
      [event_id],
    );

    if (eventResult.rowCount === 0) {
      const error: any = new Error("Event not found!");
      error.statusCode = 404;
      throw error;
    }

    const event = eventResult.rows[0];

    // 2. Organizer cannot book own event
    if (Number(event.organizer_id) === attendeeId) {
      const error: any = new Error("Organizers cannot book their own events!");
      error.statusCode = 403;
      throw error;
    }

    // 3. Check event date
    if (new Date(event.date).getTime() <= Date.now()) {
      const error: any = new Error("This event has already passed!");
      error.statusCode = 400;
      throw error;
    }

    // 4. Check available seats
    if (event.available_seats < tickets_booked) {
      const error: any = new Error("Sold out / Insufficient available seats!");
      error.statusCode = 400;
      throw error;
    }

    // 5. Calculate total price
    const totalPrice = (Number(event.price) * tickets_booked).toFixed(2);

    // 6. Decrease available seats
    await client.query(
      `
        UPDATE events
        SET
          available_seats = available_seats - $1,
          updated_at = NOW()
        WHERE id = $2
      `,
      [tickets_booked, event_id],
    );

    // 7. Insert booking record
    const bookingResult = await client.query(
      `
        INSERT INTO bookings (
          event_id,
          attendee_id,
          tickets_booked,
          total_price,
          status
        )
        VALUES ($1, $2, $3, $4, 'confirmed')
        RETURNING *
      `,
      [event_id, attendeeId, tickets_booked, totalPrice],
    );

    await client.query("COMMIT");

    return bookingResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const getUserBookingsFromDB = async (attendeeId: number) => {
  const result = await pool.query(
    `
    SELECT
      b.id,
      json_build_object(
        'id', e.id,
        'title', e.title,
        'date', e.date,
        'location', e.location
      ) AS event,
      b.tickets_booked,
      b.total_price,
      b.status,
      b.created_at
    FROM bookings AS b
    INNER JOIN events AS e
      ON b.event_id = e.id
    WHERE b.attendee_id = $1
    ORDER BY b.created_at DESC
    `,
    [attendeeId],
  );

  return result.rows;
};

const bookingsCancelInfoDB = async (bookingsId: number, attendeeId: number) => {
  if (!Number.isInteger(bookingsId) || bookingsId <= 0) {
    const error: any = new Error("Invalid booking ID!");
    error.statusCode = 400;
    throw error;
  }

  // console.log(bookingsId, attendeeId);
  const bookings = await pool.query(
    `
        SELECT *
        FROM bookings
        WHERE id = $1
    `,
    [bookingsId],
  );

  if (bookings.rowCount === 0) {
    const error: any = new Error("Booking not found!");
    error.statusCode = 404;
    throw error;
  }
  // console.log("attendee ID from bookings");
  // console.log("attendee");

  if (bookings.rows[0].attendee_id !== attendeeId) {
    const error: any = new Error(
      "You are not authorized to cancel this booking!",
    );
    error.statusCode = 403;
    throw error;
  }

  if (bookings.rows[0].status === "cancelled") {
    const error: any = new Error("Booking is already cancelled!");
    error.statusCode = 409;
    throw error;
  }
  // console.log(bookings.rows[0].event_id);
  const events = await pool.query(
    `
        SELECT *
        FROM events
        WHERE id = $1
    `,
    [bookings.rows[0].event_id],
  );
  // console.log(events.rows[0].date);

  if (new Date(events.rows[0].date).getTime() <= Date.now()) {
    const error: any = new Error(
      "Cannot cancel booking after the event has started!",
    );
    error.statusCode = 400;
    throw error;
  }

  const cancelResult = await pool.query(
    `
      UPDATE bookings
      SET
        status = 'cancelled',
        updated_at = NOW()
      WHERE id = $1
      RETURNING *
      `,
    [bookingsId],
  );

  // 7. Return booked seats to event
  await pool.query(
    `
      UPDATE events
      SET
        available_seats = available_seats + $1,
        updated_at = NOW()
      WHERE id = $2
      `,
    [bookings.rows[0].tickets_booked, bookings.rows[0].event_id],
  );
  return cancelResult.rows[0];
};
export const bookingsService = {
  createBookingsIntoDB,
  getUserBookingsFromDB,
  bookingsCancelInfoDB,
};
