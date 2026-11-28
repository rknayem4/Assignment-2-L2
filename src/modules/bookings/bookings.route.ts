import { Router } from "express";
import { bookingsController } from "./bookings.controller";

const route = Router();

route.post("/", bookingsController.createBookings)

export const bookingsRoute = route;
