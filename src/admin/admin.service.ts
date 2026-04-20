import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '../user/schemas/user.schema';
import { Venue, VenueDocument } from '../venue/schemas/venue.schema';
import { Reservation, ReservationDocument } from '../reservation/schemas/reservation.schema';
import { Payment, PaymentDocument, PaymentStatus } from '../reservation/schemas/payment.schema';

@Injectable()
export class AdminService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Venue.name) private venueModel: Model<VenueDocument>,
    @InjectModel(Reservation.name) private reservationModel: Model<ReservationDocument>,
    @InjectModel(Payment.name) private paymentModel: Model<PaymentDocument>,
  ) {}

  async getDashboardStats() {
    // 1. Core KPIs
    const totalUsers = await this.userModel.countDocuments();
    const totalVenues = await this.venueModel.countDocuments();
    const totalReservations = await this.reservationModel.countDocuments();
    
    // Total Revenue (Sum of successful payments)
    const revenueResult = await this.paymentModel.aggregate([
      { $match: { status: PaymentStatus.SUCCESS } },
      { $group: { _id: null, total: { $sum: "$amount" } } }
    ]);
    const totalRevenue = revenueResult.length > 0 ? revenueResult[0].total : 0;

    // 2. Reservations breakdown by Status (Doughnut Chart)
    const reservationsByStatusRaw = await this.reservationModel.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } }
    ]);
    
    // Format to simpler object
    const reservationsByStatus = reservationsByStatusRaw.reduce((acc, curr) => {
      acc[curr._id] = curr.count;
      return acc;
    }, {});

    // 3. Revenue by Month for the last 6 months (Bar Chart)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1); // Start of the month 6 months ago

    const revenueByMonthRaw = await this.paymentModel.aggregate([
      { 
        $match: { 
          status: PaymentStatus.SUCCESS,
          createdAt: { $gte: sixMonthsAgo } 
        } 
      },
      {
        $group: {
          _id: { 
            year: { $year: "$createdAt" }, 
            month: { $month: "$createdAt" } 
          },
          total: { $sum: "$amount" }
        }
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } }
    ]);

    // Format array for frontend (filling empty months is generally done on frontend, but backend can just return raw)
    const revenueByMonth = revenueByMonthRaw.map(item => ({
      year: item._id.year,
      month: item._id.month,
      total: item.total
    }));

    return {
      kpis: {
        totalUsers,
        totalVenues,
        totalReservations,
        totalRevenue
      },
      reservationsByStatus,
      revenueByMonth
    };
  }

  async getAllVenues() {
    return this.venueModel.find()
      .populate('subCategory')
      .sort({ createdAt: -1 })
      .exec();
  }
}

