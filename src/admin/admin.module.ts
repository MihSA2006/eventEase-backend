import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { User, UserSchema } from '../user/schemas/user.schema';
import { Venue, VenueSchema } from '../venue/schemas/venue.schema';
import { Reservation, ReservationSchema } from '../reservation/schemas/reservation.schema';
import { Payment, PaymentSchema } from '../reservation/schemas/payment.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Venue.name, schema: VenueSchema },
      { name: Reservation.name, schema: ReservationSchema },
      { name: Payment.name, schema: PaymentSchema },
    ]),
  ],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
