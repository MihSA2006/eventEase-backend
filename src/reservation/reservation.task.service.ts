import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ReservationService } from './reservation.service';

@Injectable()
export class ReservationTaskService {
  private readonly logger = new Logger(ReservationTaskService.name);

  constructor(private readonly reservationService: ReservationService) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async handleCleanup() {
    this.logger.debug('Running reservation cleanup cron...');
    const count = await this.reservationService.cleanupExpired();
    if (count > 0) {
      this.logger.log(`Cleaned up ${count} expired reservations`);
    }
  }

  @Cron(CronExpression.EVERY_HOUR)
  async handleStatusUpdates() {
    this.logger.debug('Running reservation status updates cron...');
    const count = await this.reservationService.updateCompletedReservations();
    if (count > 0) {
      this.logger.log(`Marked ${count} reservations as COMPLETED`);
    }
  }
}
