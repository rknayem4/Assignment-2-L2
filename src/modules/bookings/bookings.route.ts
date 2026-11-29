import { Router } from "express";
import { bookingsController } from "./bookings.controller";
import auth from "../../middleware/auth";

const route = Router();

route.post("/", auth, bookingsController.createBookings);
route.get("/", auth, bookingsController.getUserBookings);

export const bookingsRoute = route;
