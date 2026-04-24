import { Module } from '@nestjs/common';
import { UploadModule } from 'src/upload/upload.module';
import { MongooseModule } from '@nestjs/mongoose';
import { VenueController } from './venue.controller';
import { VenueService } from './venue.service';
import { Venue, VenueSchema } from './schemas/venue.schema';
import { Reservation, ReservationSchema } from '../reservation/schemas/reservation.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Venue.name, schema: VenueSchema },
      { name: Reservation.name, schema: ReservationSchema },
    ]),
    UploadModule,
  ],
  controllers: [VenueController],
  providers: [VenueService],
  exports: [VenueService],
})
export class VenueModule {}
