import { Router } from "express";
import { eventsController } from "./events.controller";

const route = Router();
route.post("/", eventsController.createEvents);
route.get("/", eventsController.getAllEvents);
route.get("/:id", eventsController.getSingleEvents);
route.delete("/:id", eventsController.deletedEvents);
route.patch("/:id", eventsController.updateEvent);

export const eventsRoute = route;
