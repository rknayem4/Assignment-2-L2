import { Router } from "express";
import { bookingsController } from "./bookings.controller";
import auth from "../../middleware/auth";

const route = Router();

route.post("/", auth, bookingsController.createBookings);
route.get("/", auth, bookingsController.getUserBookings);
route.patch("/:id/cancel", auth, bookingsController.bookingsCancel);

export const bookingsRoute = route;
