import { Request, Response } from "express";
import { eventsService } from "./events.service";

const createEvents = async (req: Request, res: Response) => {
  try {
    const result = await eventsService.eventsCreateIntoDB(req.body);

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
    const result = await eventsService.getAllEventsIntoDb();

    res.status(200).json({
      success: true,
      message: "All Event get successfully!",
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

const getSingleEvents = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await eventsService.getSingleEventIntoDB(id as string);

    if (result.rowCount === 0) {
      res.status(404).json({
        success: false,
        message: "User Not Found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Event get successfully!",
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

const deletedEvents = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await eventsService.deletedEventsIntoDb(id as string);

    if (result.rowCount === 0) {
      res.status(404).json({
        success: false,
        message: "User Not Found",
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

    if (!Number.isInteger(eventId) || eventId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID!",
      });
    }

    const result = await eventsService.eventsUpdateIntoDB(eventId, req.body);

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
