"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// src/app.ts
var import_express4 = __toESM(require("express"));
var import_dotenv3 = __toESM(require("dotenv"));

// src/modules/auth/auth.route.ts
var import_express = require("express");

// src/db/index.ts
var import_pg = require("pg");
var import_dotenv = __toESM(require("dotenv"));
import_dotenv.default.config();
var pool = new import_pg.Pool({
  connectionString: process.env.DATABASE_URL
});
var initDB = async () => {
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

// src/modules/auth/auth.service.ts
var import_bcryptjs = __toESM(require("bcryptjs"));
var import_jsonwebtoken = __toESM(require("jsonwebtoken"));
var registerUserIntoDB = async (payload) => {
  const { name, email, password, role } = payload;
  const existingUser = await pool.query(
    `SELECT id FROM users WHERE email = $1`,
    [email]
  );
  if (existingUser.rowCount !== 0) {
    const error = new Error("Email already exists!");
    error.statusCode = 409;
    throw error;
  }
  const hashPassword = await import_bcryptjs.default.hash(password, 10);
  const result = await pool.query(
    `
    INSERT INTO users(name, email, password, role ) VALUES
    ($1, $2, $3, $4) RETURNING *
    `,
    [name, email, hashPassword, role]
  );
  delete result.rows[0].password;
  return result;
};
var loginUserIntoDB = async (payload) => {
  const { email, password } = payload;
  const user = await pool.query(
    `
    SELECT * FROM users WHERE email=$1
    `,
    [email]
  );
  if (user.rowCount === 0) {
    const error = new Error("Invalid Email or Password!");
    error.statusCode = 401;
    throw error;
  }
  const matchPassword = await import_bcryptjs.default.compare(password, user.rows[0].password);
  if (!matchPassword) {
    const error = new Error("Invalid Email or Password!");
    error.statusCode = 401;
    throw error;
  }
  const jwtPayload = {
    id: user.rows[0].id,
    role: user.rows[0].role
  };
  delete user.rows[0].password;
  const token = import_jsonwebtoken.default.sign(jwtPayload, process.env.JWT_SECRET, {
    expiresIn: "1d"
  });
  return { token, user: user.rows[0] };
};
var authService = {
  registerUserIntoDB,
  loginUserIntoDB
};

// src/modules/auth/auth.controller.ts
var registerUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!role || role !== "attendee" && role !== "organizer") {
      return res.status(400).json({
        success: false,
        message: "Role is required and must be either 'attendee' or 'organizer'!"
      });
    }
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required!"
      });
    }
    if (typeof name !== "string" || typeof email !== "string" || typeof password !== "string" || !name.trim() || !email.trim() || !password.trim()) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password cannot be empty!"
      });
    }
    const result = await authService.registerUserIntoDB(req.body);
    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: result.rows[0]
    });
  } catch (error) {
    return res.status(error?.statusCode || 500).json({
      success: false,
      message: error?.message || "Something went wrong!"
    });
  }
};
var loginUser = async (req, res) => {
  try {
    const result = await authService.loginUserIntoDB(req.body);
    res.status(200).json({
      success: true,
      message: "Login successful",
      data: result
    });
  } catch (error) {
    return res.status(error?.statusCode || 500).json({
      success: false,
      message: error?.message || "Something went wrong!"
    });
  }
};
var authController = {
  registerUser,
  loginUser
};

// src/modules/auth/auth.route.ts
var route = (0, import_express.Router)();
route.post("/signup", authController.registerUser);
route.post("/login", authController.loginUser);
var authRoute = route;

// src/modules/events/events.route.ts
var import_express2 = require("express");

// src/modules/events/events.service.ts
var eventsCreateIntoDB = async (payload, organizerId) => {
  const { title, description, category, date, location, total_seats, price } = payload || {};
  if (!title || !description || !category || !date || !location || total_seats === void 0 || price === void 0) {
    const error = new Error("All fields are required!");
    error.statusCode = 400;
    throw error;
  }
  if (typeof title !== "string" || typeof description !== "string" || typeof category !== "string" || typeof location !== "string" || !title.trim() || !description.trim() || !category.trim() || !location.trim()) {
    const error = new Error("Invalid event information!");
    error.statusCode = 400;
    throw error;
  }
  const eventDate = new Date(date);
  if (typeof date !== "string" || isNaN(eventDate.getTime())) {
    const error = new Error("Invalid event date!");
    error.statusCode = 400;
    throw error;
  }
  if (!Number.isInteger(Number(total_seats)) || Number(total_seats) <= 0) {
    const error = new Error("Total seats must be greater than 0!");
    error.statusCode = 400;
    throw error;
  }
  if (!Number.isFinite(Number(price)) || Number(price) < 0) {
    const error = new Error("Price must be a valid non-negative number!");
    error.statusCode = 400;
    throw error;
  }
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
      title.trim(),
      description.trim(),
      category.trim(),
      eventDate,
      location.trim(),
      Number(total_seats),
      Number(price)
    ]
  );
  return result;
};
var getAllEventsIntoDb = async (searchTerm) => {
  const search = searchTerm?.trim() || "";
  const searchPattern = `%${search}%`;
  const result = await pool.query(
    `
      SELECT *
      FROM events
      WHERE
  $1 = ''
  OR title ILIKE $2
  OR description ILIKE $2
  OR category ILIKE $2
  OR location ILIKE $2
      ORDER BY created_at DESC`,
    [search, searchPattern]
  );
  return result;
};
var getSingleEventIntoDB = async (id) => {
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
    [id]
  );
  return result;
};
var deletedEventsIntoDb = async (id, organizerId) => {
  const eventResult = await pool.query(
    `
        SELECT *
        FROM events
        WHERE id = $1
        
      `,
    [id]
  );
  if (eventResult.rowCount === 0) {
    const error = new Error("Event not found");
    error.statusCode = 404;
    throw error;
  }
  if (eventResult.rows[0].organizer_id !== organizerId) {
    throw new Error("Unauthorize access!");
  }
  const bookingResult = await pool.query(
    `
    SELECT COUNT(*) AS total_bookings
    FROM bookings
    WHERE event_id = $1
    AND status = 'confirmed'
  `,
    [id]
  );
  const totalBookings = Number(bookingResult.rows[0].total_bookings);
  if (totalBookings > 0) {
    const error = new Error(
      "Cannot delete event because confirmed bookings exist!"
    );
    error.statusCode = 409;
    throw error;
  }
  const result = await pool.query(
    `
     DELETE FROM events
     WHERE id=$1
      `,
    [id]
  );
  return result;
};
var eventsUpdateIntoDB = async (eventId, payload, organizerId) => {
  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    available_seats,
    price
  } = payload || {};
  if (!payload || typeof payload !== "object" || Array.isArray(payload) || Object.keys(payload).length === 0) {
    const error = new Error("Request body cannot be empty!");
    error.statusCode = 400;
    throw error;
  }
  const allowedFields = [
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "price"
  ];
  const hasAllowedField = Object.keys(payload).some(
    (field) => allowedFields.includes(field)
  );
  if (!hasAllowedField) {
    const error = new Error("No valid fields provided!");
    error.statusCode = 400;
    throw error;
  }
  if (available_seats !== void 0) {
    const error = new Error("You cannot update available_seats directly!");
    error.statusCode = 400;
    throw error;
  }
  const unknownFields = Object.keys(payload).filter(
    (field) => !allowedFields.includes(field)
  );
  if (unknownFields.length > 0) {
    const error = new Error(
      `Unknown fields are not allowed: ${unknownFields.join(", ")}`
    );
    error.statusCode = 400;
    throw error;
  }
  if (!Number.isInteger(eventId) || eventId <= 0) {
    const error = new Error("Invalid event ID!");
    error.statusCode = 400;
    throw error;
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const eventResult = await client.query(
      `
      SELECT *
      FROM events
      WHERE id = $1
      FOR UPDATE
      `,
      [eventId]
    );
    if (eventResult.rowCount === 0) {
      const error = new Error("Event not found!");
      error.statusCode = 404;
      throw error;
    }
    const event = eventResult.rows[0];
    if (Number(event.organizer_id) !== organizerId) {
      const error = new Error("Unauthorized access!");
      error.statusCode = 403;
      throw error;
    }
    const bookingResult = await client.query(
      `
      SELECT COALESCE(SUM(tickets_booked), 0) AS sold_tickets
      FROM bookings
      WHERE event_id = $1
      AND status = 'confirmed'
      `,
      [eventId]
    );
    const soldTickets = Number(bookingResult.rows[0].sold_tickets);
    let newAvailableSeats = event.available_seats;
    if (total_seats !== void 0) {
      const newTotalSeats = Number(total_seats);
      if (!Number.isInteger(newTotalSeats) || newTotalSeats <= 0) {
        const error = new Error("Total seats must be greater than 0!");
        error.statusCode = 400;
        throw error;
      }
      if (newTotalSeats < soldTickets) {
        const error = new Error(
          "Total seats cannot be less than sold tickets!"
        );
        error.statusCode = 400;
        throw error;
      }
      newAvailableSeats = newTotalSeats - soldTickets;
    }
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
        total_seats === void 0 ? null : Number(total_seats),
        newAvailableSeats,
        price,
        eventId
      ]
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
var eventsService = {
  eventsCreateIntoDB,
  getAllEventsIntoDb,
  getSingleEventIntoDB,
  deletedEventsIntoDb,
  eventsUpdateIntoDB
};

// src/modules/events/events.controller.ts
var createEvents = async (req, res) => {
  try {
    const organizerId = Number(req.user.id);
    const result = await eventsService.eventsCreateIntoDB(
      req.body,
      organizerId
    );
    res.status(201).json({
      success: true,
      message: "Event create successfully!",
      data: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error
    });
  }
};
var getAllEvents = async (req, res) => {
  try {
    const search = typeof req.query.search === "string" ? req.query.search : "";
    const result = await eventsService.getAllEventsIntoDb(search);
    return res.status(200).json({
      success: true,
      message: "All events retrieved successfully!",
      data: result.rows
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error?.message
    });
  }
};
var getSingleEvents = async (req, res) => {
  try {
    const { id } = req.params;
    const eventId = Number(id);
    if (!Number.isInteger(eventId) || eventId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID!"
      });
    }
    const result = await eventsService.getSingleEventIntoDB(id);
    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Event not found!"
      });
    }
    res.status(200).json({
      success: true,
      message: "Event get successfully!",
      data: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error
    });
  }
};
var deletedEvents = async (req, res) => {
  try {
    const organizerId = Number(req.user.id);
    const { id } = req.params;
    const result = await eventsService.deletedEventsIntoDb(
      id,
      organizerId
    );
    if (result.rowCount === 0) {
      res.status(404).json({
        success: false,
        message: "Event not found!"
      });
    }
    res.status(200).json({
      success: true,
      message: "Event Delete successfully!",
      data: result.rows
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error
    });
  }
};
var updateEvent = async (req, res) => {
  try {
    const eventId = Number(req.params.id);
    const organizerId = Number(req.user.id);
    if (!Number.isInteger(eventId) || eventId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID!"
      });
    }
    const result = await eventsService.eventsUpdateIntoDB(
      eventId,
      req.body,
      organizerId
    );
    res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
var eventsController = {
  createEvents,
  getAllEvents,
  getSingleEvents,
  deletedEvents,
  updateEvent
};

// src/middleware/auth.ts
var import_jsonwebtoken2 = __toESM(require("jsonwebtoken"));

// src/config/index.ts
var import_dotenv2 = __toESM(require("dotenv"));
var import_path = __toESM(require("path"));
import_dotenv2.default.config({
  path: import_path.default.join(process.cwd(), ".env")
});
var config = {
  port: 8e3,
  connection_string: process.env.DATABASE_URL,
  jwt_secret: process.env.JWT_SECRET
};
var config_default = config;

// src/middleware/auth.ts
var auth = async (req, res, next) => {
  try {
    const authHeaders = req.headers.authorization;
    if (!authHeaders) {
      return res.status(401).json({
        success: false,
        message: "Token is required!"
      });
    }
    const token = authHeaders.replace(/^Bearer\s+/i, "").trim();
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Token is required!"
      });
    }
    const decode = import_jsonwebtoken2.default.verify(token, config_default.jwt_secret);
    const user = await pool.query(
      `
    SELECT * FROM users WHERE id=$1
    `,
      [decode.id]
    );
    console.log(decode);
    if (user.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found!"
      });
    }
    delete user.rows[0].password;
    const userInfo = {
      id: decode.id,
      role: decode.role
    };
    req.user = userInfo;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token!"
    });
  }
};
var auth_default = auth;

// src/middleware/authOrganizer.ts
var authOrganizer = (req, res, next) => {
  if (req.user.role !== "organizer") {
    return res.status(403).json({
      success: false,
      message: "Forbidden"
    });
  }
  next();
};
var authOrganizer_default = authOrganizer;

// src/modules/events/events.route.ts
var route2 = (0, import_express2.Router)();
route2.post("/", auth_default, authOrganizer_default, eventsController.createEvents);
route2.get("/", eventsController.getAllEvents);
route2.get("/:id", eventsController.getSingleEvents);
route2.delete("/:id", auth_default, eventsController.deletedEvents);
route2.patch("/:id", auth_default, authOrganizer_default, eventsController.updateEvent);
var eventsRoute = route2;

// src/modules/bookings/bookings.route.ts
var import_express3 = require("express");

// src/modules/bookings/bookings.service.ts
var createBookingsIntoDB = async (payload, attendeeId) => {
  const { event_id, tickets_booked } = payload;
  if (!Number.isInteger(event_id) || event_id <= 0 || !Number.isInteger(tickets_booked) || tickets_booked <= 0) {
    const error = new Error("Invalid booking information!");
    error.statusCode = 400;
    throw error;
  }
  if (!Number.isInteger(event_id) || event_id <= 0) {
    const error = new Error("Invalid booking information!");
    error.statusCode = 404;
    throw error;
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const eventResult = await client.query(
      `
        SELECT *
        FROM events
        WHERE id = $1
        FOR UPDATE
      `,
      [event_id]
    );
    if (eventResult.rowCount === 0) {
      const error = new Error("Event not found!");
      error.statusCode = 404;
      throw error;
    }
    const event = eventResult.rows[0];
    if (Number(event.organizer_id) === attendeeId) {
      const error = new Error("Organizers cannot book their own events!");
      error.statusCode = 403;
      throw error;
    }
    if (new Date(event.date).getTime() <= Date.now()) {
      const error = new Error("This event has already passed!");
      error.statusCode = 400;
      throw error;
    }
    if (event.available_seats < tickets_booked) {
      const error = new Error("Sold out / Insufficient available seats!");
      error.statusCode = 400;
      throw error;
    }
    const totalPrice = (Number(event.price) * tickets_booked).toFixed(2);
    await client.query(
      `
        UPDATE events
        SET
          available_seats = available_seats - $1,
          updated_at = NOW()
        WHERE id = $2
      `,
      [tickets_booked, event_id]
    );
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
      [event_id, attendeeId, tickets_booked, totalPrice]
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
var getUserBookingsFromDB = async (attendeeId) => {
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
    [attendeeId]
  );
  return result.rows;
};
var bookingsCancelInfoDB = async (bookingsId, attendeeId) => {
  if (!Number.isInteger(bookingsId) || bookingsId <= 0) {
    const error = new Error("Invalid booking ID!");
    error.statusCode = 400;
    throw error;
  }
  const bookings = await pool.query(
    `
        SELECT *
        FROM bookings
        WHERE id = $1
    `,
    [bookingsId]
  );
  if (bookings.rowCount === 0) {
    const error = new Error("Booking not found!");
    error.statusCode = 404;
    throw error;
  }
  if (bookings.rows[0].attendee_id !== attendeeId) {
    const error = new Error(
      "You are not authorized to cancel this booking!"
    );
    error.statusCode = 403;
    throw error;
  }
  if (bookings.rows[0].status === "cancelled") {
    const error = new Error("Booking is already cancelled!");
    error.statusCode = 409;
    throw error;
  }
  const events = await pool.query(
    `
        SELECT *
        FROM events
        WHERE id = $1
    `,
    [bookings.rows[0].event_id]
  );
  if (new Date(events.rows[0].date).getTime() <= Date.now()) {
    const error = new Error(
      "Cannot cancel booking after the event has started!"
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
    [bookingsId]
  );
  await pool.query(
    `
      UPDATE events
      SET
        available_seats = available_seats + $1,
        updated_at = NOW()
      WHERE id = $2
      `,
    [bookings.rows[0].tickets_booked, bookings.rows[0].event_id]
  );
  return cancelResult.rows[0];
};
var bookingsService = {
  createBookingsIntoDB,
  getUserBookingsFromDB,
  bookingsCancelInfoDB
};

// src/modules/bookings/bookings.controller.ts
var createBookings = async (req, res) => {
  try {
    const attendeeId = Number(req.user.id);
    const result = await bookingsService.createBookingsIntoDB(
      req.body,
      attendeeId
    );
    res.status(201).json({
      success: true,
      message: "Event Booking successfully!",
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error
    });
  }
};
var getUserBookings = async (req, res) => {
  try {
    const attendeeId = Number(req.user.id);
    const result = await bookingsService.getUserBookingsFromDB(attendeeId);
    res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: result
    });
  } catch (error) {
    res.status(error?.statusCode || 500).json({
      success: false,
      message: error?.message || "Something went wrong!"
    });
  }
};
var bookingsCancel = async (req, res) => {
  try {
    const attendeeId = Number(req.user.id);
    const bookingsId = Number(req.params.id);
    const result = await bookingsService.bookingsCancelInfoDB(
      bookingsId,
      attendeeId
    );
    res.status(201).json({
      success: true,
      message: " Booking Canceled successfully!",
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error
    });
  }
};
var bookingsController = {
  createBookings,
  getUserBookings,
  bookingsCancel
};

// src/modules/bookings/bookings.route.ts
var route3 = (0, import_express3.Router)();
route3.post("/", auth_default, bookingsController.createBookings);
route3.get("/", auth_default, bookingsController.getUserBookings);
route3.patch("/:id/cancel", auth_default, bookingsController.bookingsCancel);
var bookingsRoute = route3;

// src/middleware/logger.ts
var import_fs = __toESM(require("fs"));
var logger = (req, res, next) => {
  const log = `
Method : ${req.method} | URL : ${req.url} | Time : ${Date.now()}
`;
  import_fs.default.appendFile("Logger.txt", log, (err) => {
    console.log(err);
  });
  next();
};
var logger_default = logger;

// src/middleware/globalErrorHandler.ts
var globalErrorHandler = (err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: err.message || "Internal Server Error"
  });
};
var globalErrorHandler_default = globalErrorHandler;

// src/app.ts
import_dotenv3.default.config();
var app = (0, import_express4.default)();
app.use(logger_default);
app.use(import_express4.default.json());
app.use(import_express4.default.text());
app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventsRoute);
app.use("/api/v1/bookings", bookingsRoute);
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "This is root route",
    author: "PH"
  });
});
app.use(globalErrorHandler_default);
var app_default = app;

// src/server.ts
var main = async () => {
  initDB();
  app_default.listen(config_default.port, () => {
    console.log(`Example app listening on port ${config_default.port}`);
  });
};
main();
//# sourceMappingURL=server.js.map