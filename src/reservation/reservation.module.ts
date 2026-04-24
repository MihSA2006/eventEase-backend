import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Reservation, ReservationSchema } from './schemas/reservation.schema';
import { Payment, PaymentSchema } from './schemas/payment.schema';
import { ReservationService } from './reservation.service';
import { ReservationController } from './reservation.controller';
import { ReservationTaskService } from './reservation.task.service';
import { VenueModule } from '../venue/venue.module';
import { WebsocketModule } from '../websocket/websocket.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Reservation.name, schema: ReservationSchema },
      { name: Payment.name, schema: PaymentSchema },
    ]),
    VenueModule,
    WebsocketModule,
  ],
  controllers: [ReservationController],
  providers: [ReservationService, ReservationTaskService],
  exports: [ReservationService],
})
export class ReservationModule {}
