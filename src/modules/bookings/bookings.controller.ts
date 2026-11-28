import { Request, Response } from "express";
import { bookingsService } from "./bookings.service";

const createBookings = async (req: Request, res: Response) => {
  try {
    // const attendeeId = req.params.id ;

    const result = await bookingsService.createBookingsIntoDB(req.body);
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

export const bookingsController = {
  createBookings,
};
