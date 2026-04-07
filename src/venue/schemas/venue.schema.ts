import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type VenueDocument = Venue & Document;

@Schema({ timestamps: true })
export class Venue {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  description: string;

  @Prop({ required: true })
  price: number;

  @Prop({ default: 0 })
  rate: number;

  @Prop({ required: true })
  capacity: number;

  @Prop({ required: true })
  location: string;

  @Prop({ type: [String], default: [] })
  images: string[];

  @Prop({ type: [String], default: [] })
  amenities: string[];

  @Prop({ type: Types.ObjectId, ref: 'SubCategory', required: true })
  subCategory: Types.ObjectId;

  @Prop()
  contactEmail: string;

  @Prop()
  contactPhone: string;
}

export const VenueSchema = SchemaFactory.createForClass(Venue);
