import { Router } from "express";
import { eventsController } from "./events.controller";
import auth from "../../middleware/auth";
import authOrganizer from "../../middleware/authOrganizer";

const route = Router();

route.post("/", auth, authOrganizer, eventsController.createEvents);
route.get("/", eventsController.getAllEvents);
route.get("/:id", eventsController.getSingleEvents);
route.delete("/:id", auth, eventsController.deletedEvents);
route.patch("/:id", auth, authOrganizer, eventsController.updateEvent);

export const eventsRoute = route;
