import { Request, Response } from "express";
import { bookingsService } from "./bookings.service";

const createBookings = async (req: Request, res: Response) => {
  try {
    // const attendeeId = req.params.id ;
    const attendeeId = Number(req.user.id);
    const result = await bookingsService.createBookingsIntoDB(
      req.body,
      attendeeId,
    );

    res.status(201).json({
      success: true,
      message: "Event Booking successfully!",
      data: result,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error: error,
    });
  }
};

const getUserBookings = async (req: Request, res: Response) => {
  try {
    const attendeeId = Number(req.user.id);

    const result = await bookingsService.getUserBookingsFromDB(attendeeId);

    res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: result,
    });
  } catch (error: any) {
    res.status(error?.statusCode || 500).json({
      success: false,
      message: error?.message || "Something went wrong!",
    });
  }
};

const bookingsCancel = async (req: Request, res: Response) => {
  try {
    // const attendeeId = req.params.id ;
    const attendeeId = Number(req.user.id);
    const bookingsId = Number(req.params.id)
    const result = await bookingsService.bookingsCancelInfoDB(
      bookingsId,
      attendeeId
    );

    res.status(201).json({
      success: true,
      message: " Booking Canceled successfully!",
      data: result,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error: error,
    });
  }
};

export const bookingsController = {
  createBookings,
  getUserBookings,
  bookingsCancel,
};
