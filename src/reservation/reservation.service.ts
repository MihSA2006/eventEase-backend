import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Reservation, ReservationDocument, ReservationStatus } from './schemas/reservation.schema';
import { Payment, PaymentDocument, PaymentStatus } from './schemas/payment.schema';
import { VenueService } from '../venue/venue.service';
import { AppGateway } from '../websocket/app.gateway';

@Injectable()
export class ReservationService {
  constructor(
    @InjectModel(Reservation.name) private reservationModel: Model<ReservationDocument>,
    @InjectModel(Payment.name) private paymentModel: Model<PaymentDocument>,
    private venueService: VenueService,
    private appGateway: AppGateway,
  ) { }

  async checkAvailability(venueId: string, start: Date, end: Date): Promise<boolean> {
    const overlappingRes = await this.reservationModel.findOne({
      venue: new Types.ObjectId(venueId),
      status: { $in: [ReservationStatus.CONFIRMED, ReservationStatus.PENDING_PAYMENT] },
      $or: [
        { startDateTime: { $lt: end }, endDateTime: { $gt: start } },
      ],
    });
    return !overlappingRes;
  }

  calculatePrice(basePrice: number, start: Date, end: Date) {
    const durationHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
    let total = 0;

    for (let i = 0; i < Math.ceil(durationHours); i++) {
      const hourDate = new Date(start.getTime() + i * 3600000);
      let hourlyRate = basePrice;

      // Weekend markup (+20%)
      const day = hourDate.getDay();
      if (day === 0 || day === 6) {
        hourlyRate *= 1.2;
      }

      // Evening markup (+15%) after 18:00
      const hour = hourDate.getHours();
      if (hour >= 18) {
        hourlyRate *= 1.15;
      }

      total += hourlyRate;
    }

    const deposit = total * 0.3;
    return {
      total: Math.round(total * 100) / 100,
      deposit: Math.round(deposit * 100) / 100
    };
  }

  async createDraft(userId: string, venueId: string, startStr: string, endStr: string) {
    const start = new Date(startStr);
    const end = new Date(endStr);

    // Constraints
    const duration = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
    if (duration < 1) throw new BadRequestException('Min duration is 1 hour');
    if (duration > 24) throw new BadRequestException('Max duration is 24 hours');

    const now = new Date();
    const leadTime = (start.getTime() - now.getTime()) / (1000 * 60 * 60);
    if (leadTime < 2) throw new BadRequestException('Must reserve at least 2 hours in advance');

    const isAvailable = await this.checkAvailability(venueId, start, end);
    if (!isAvailable) throw new BadRequestException('Venue is not available for this period');

    const venue = await this.venueService.findOne(venueId);
    const { total, deposit } = this.calculatePrice(venue.price, start, end);

    const reservation = new this.reservationModel({
      user: new Types.ObjectId(userId),
      venue: new Types.ObjectId(venueId),
      startDateTime: start,
      endDateTime: end,
      status: ReservationStatus.DRAFT,
      totalPrice: total,
      depositAmount: deposit,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000), // Draft expires in 15 mins
    });

    const savedReservation = await reservation.save();
    
    this.appGateway.emitReservationUpdated({ venueId, reservation: savedReservation });
    this.appGateway.emitNewNotification({ type: 'NEW_DRAFT', message: `Nouvelle réservation en cours pour: ${venue.name}`, data: savedReservation });

    return savedReservation;
  }

  async initiatePayment(reservationId: string) {
    const reservation = await this.reservationModel.findById(reservationId);
    if (!reservation) throw new NotFoundException('Reservation not found');
    if (reservation.status !== ReservationStatus.DRAFT) throw new BadRequestException('Invalid status (must be DRAFT)');

    reservation.status = ReservationStatus.PENDING_PAYMENT;
    reservation.expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 mins to pay
    await reservation.save();

    const payment = new this.paymentModel({
      reservation: reservation._id,
      amount: reservation.totalPrice,
      status: PaymentStatus.PENDING,
    });
    const savedPayment = await payment.save();

    reservation.payment = savedPayment._id as Types.ObjectId;
    await reservation.save();

    return { reservation, payment: savedPayment };
  }

  async confirmPayment(paymentId: string, providerRef: string) {
    const payment = await this.paymentModel.findById(paymentId);
    if (!payment) throw new NotFoundException('Payment not found');

    payment.status = PaymentStatus.SUCCESS;
    payment.providerReference = providerRef;
    payment.paidAt = new Date();
    await payment.save();

    const reservation = await this.reservationModel.findById(payment.reservation);

    if (!reservation) throw new NotFoundException('Reservation not found');
    // if (reservation.status !== ReservationStatus.PENDING_PAYMENT) throw new BadRequestException('Invalid status (must be PENDING_PAYMENT)');

    reservation.status = ReservationStatus.CONFIRMED;
    reservation.expiresAt = undefined ; // No longer expires
    const saved = await reservation.save();
    this.appGateway.emitReservationUpdated({ venueId: reservation.venue, reservation: saved });
    this.appGateway.emitNewNotification({ type: 'CONFIRMED', message: `Réservation confirmée`, data: saved });
    this.appGateway.emitStatsUpdated({ type: 'RESERVATION_CONFIRMED' });
    return saved;
  }

  async cancelReservation(reservationId: string) {
    const reservation = await this.reservationModel.findById(reservationId);
    if (!reservation) throw new NotFoundException('Reservation not found');

    const now = new Date();
    const timeToStart = (reservation.startDateTime.getTime() - now.getTime()) / (1000 * 60 * 60);

    reservation.status = ReservationStatus.CANCELLED;
    // Refund logic if > 24h
    let refundAmount = 0;
    if (timeToStart >= 24) {
      refundAmount = reservation.totalPrice;
    }

    const saved = await reservation.save();
    this.appGateway.emitReservationUpdated({ venueId: reservation.venue, reservation: saved });
    this.appGateway.emitNewNotification({ type: 'CANCELLED', message: `Réservation annulée`, data: saved });
    this.appGateway.emitStatsUpdated({ type: 'RESERVATION_CANCELLED' });

    return { reservation: saved, refundAmount };
  }

  async getUserReservations(userId: string) {
    return this.reservationModel.find({ user: new Types.ObjectId(userId) })
      .populate('venue')
      .sort({ createdAt: -1 })
      .exec();
  }

  async getUserPayments(userId: string) {
    const reservations = await this.reservationModel.find({ user: new Types.ObjectId(userId) }).select('_id');
    const resIds = reservations.map(r => r._id);
    
    return this.paymentModel.find({ reservation: { $in: resIds } })
      .populate({
        path: 'reservation',
        populate: { path: 'venue' }
      })
      .sort({ createdAt: -1 })
      .exec();
  }

  async getAllReservations() {
    return this.reservationModel.find()
      .populate('user', 'firstname name email')
      .populate('venue', 'name main_photo price')
      .sort({ createdAt: -1 })
      .exec();
  }

  async getAllPayments() {
    return this.paymentModel.find()
      .populate({
        path: 'reservation',
        populate: [
          { path: 'user', select: 'firstname name email' },
          { path: 'venue', select: 'name main_photo' }
        ]
      })
      .sort({ createdAt: -1 })
      .exec();
  }

  // Background task methods
  async cleanupExpired() {
    const now = new Date();

    // Cleanup DRAFT/PENDING_PAYMENT that are expired
    const expired = await this.reservationModel.updateMany(
      {
        status: { $in: [ReservationStatus.DRAFT, ReservationStatus.PENDING_PAYMENT] },
        expiresAt: { $lt: now }
      },
      { status: ReservationStatus.CANCELLED }
    );

    if (expired.modifiedCount > 0) {
      this.appGateway.emitReservationUpdated({ bulk: true });
      this.appGateway.emitStatsUpdated({ type: 'EXPIRED_CLEANUP' });
    }

    return expired.modifiedCount;
  }

  async updateCompletedReservations() {
    const now = new Date();
    const completed = await this.reservationModel.updateMany(
      {
        status: ReservationStatus.CONFIRMED,
        endDateTime: { $lt: now }
      },
      { status: ReservationStatus.COMPLETED }
    );
    if (completed.modifiedCount > 0) {
      this.appGateway.emitReservationUpdated({ bulk: true });
      this.appGateway.emitStatsUpdated({ type: 'COMPLETED_CLEANUP' });
    }
    return completed.modifiedCount;
  }
}
