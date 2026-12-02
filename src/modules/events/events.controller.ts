import { Request, Response } from "express";
import { eventsService } from "./events.service";
import { pool } from "../../db";

const createEvents = async (req: Request, res: Response) => {
  try {
    const organizerId = Number(req.user.id);
    const result = await eventsService.eventsCreateIntoDB(
      req.body,
      organizerId,
    );

    res.status(201).json({
      success: true,
      message: "Event create successfully!",
      data: result.rows[0],
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error: error,
    });
  }
};

const getAllEvents = async (req: Request, res: Response) => {
  try {
    const search = typeof req.query.search === "string" ? req.query.search : "";

    const result = await eventsService.getAllEventsIntoDb(search);

    return res.status(200).json({
      success: true,
      message: "All events retrieved successfully!",
      data: result.rows,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error?.message,
    });
  }
};

const getSingleEvents = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const eventId = Number(id);

    // Validate event ID
    if (!Number.isInteger(eventId) || eventId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID!",
      });
    }
    const result = await eventsService.getSingleEventIntoDB(id as string);

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Event not found!",
      });
    }

    res.status(200).json({
      success: true,
      message: "Event get successfully!",
      data: result.rows[0],
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error: error,
    });
  }
};

const deletedEvents = async (req: Request, res: Response) => {
  try {
    const organizerId = Number(req.user.id);
    const { id } = req.params;
    const result = await eventsService.deletedEventsIntoDb(
      id as string,
      organizerId,
    );

    if (result.rowCount === 0) {
      res.status(404).json({
        success: false,
        message: "Event not found!",
      });
    }

    res.status(200).json({
      success: true,
      message: "Event Delete successfully!",
      data: result.rows,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error: error,
    });
  }
};

const updateEvent = async (req: Request, res: Response) => {
  try {
    const eventId = Number(req.params.id);
    const organizerId = Number(req.user.id);
    // console.log(organizerId);

    if (!Number.isInteger(eventId) || eventId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID!",
      });
    }

    const result = await eventsService.eventsUpdateIntoDB(
      eventId,
      req.body,
      organizerId as number,
    );

    res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: result,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const eventsController = {
  createEvents,
  getAllEvents,
  getSingleEvents,
  deletedEvents,
  updateEvent,
};
