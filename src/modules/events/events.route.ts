import { Router } from "express";
import { eventsController } from "./events.controller";
import auth from "../../middleware/auth";

const route = Router();

route.post("/", auth, eventsController.createEvents);
route.get("/",auth, eventsController.getAllEvents);
route.get("/:id", eventsController.getSingleEvents);
route.delete("/:id", auth, eventsController.deletedEvents);
route.patch("/:id", auth, eventsController.updateEvent);

export const eventsRoute = route;
