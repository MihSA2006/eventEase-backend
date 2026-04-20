import { Controller, Post, Get, Body, Param, UseGuards, Request, Query } from '@nestjs/common';
import { ReservationService } from './reservation.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { UserRole } from '../user/schemas/user.schema';

@Controller('reservation')
export class ReservationController {
  constructor(private readonly reservationService: ReservationService) {}

  @UseGuards(JwtAuthGuard)
  @Post('draft')
  async createDraft(
    @Request() req,
    @Body() body: { venueId: string; start: string; end: string },
  ) {
    return this.reservationService.createDraft(req.user.userId, body.venueId, body.start, body.end);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/initiate-payment')
  async initiatePayment(@Param('id') id: string) {
    return this.reservationService.initiatePayment(id);
  }

  @UseGuards(JwtAuthGuard)
  @Post('payment/:paymentId/confirm')
  async confirmPayment(
    @Param('paymentId') paymentId: string,
    @Body('providerRef') providerRef: string,
  ) {
    return this.reservationService.confirmPayment(paymentId, providerRef);
  }

  @UseGuards(JwtAuthGuard)
  @Get('history')
  async getHistory(@Request() req) {
    return this.reservationService.getUserReservations(req.user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('transactions')
  async getTransactions(@Request() req) {
    return this.reservationService.getUserPayments(req.user.userId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Get('all')
  async getAllReservations() {
    return this.reservationService.getAllReservations();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Get('payments/all')
  async getAllPayments() {
    return this.reservationService.getAllPayments();
  }

  @Get('check-availability')
  async checkAvailability(
    @Query('venueId') venueId: string,
    @Query('start') start: string,
    @Query('end') end: string,
  ) {
    return {
      available: await this.reservationService.checkAvailability(
        venueId,
        new Date(start),
        new Date(end),
      ),
    };
  }
}
