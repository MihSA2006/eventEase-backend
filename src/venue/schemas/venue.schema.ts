import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type VenueDocument = Venue & Document;

export enum VenueStatus {
  ACTIF = 'ACTIF',
  SUSPENDU = 'SUSPENDU'
}

@Schema({ timestamps: true })
export class Venue {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true, unique: true })
  slug: string;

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

  @Prop({ type: String, enum: VenueStatus, default: VenueStatus.ACTIF })
  status: VenueStatus;
}

export const VenueSchema = SchemaFactory.createForClass(Venue);

const slugify = (text: string) => {
  return text
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]+/g, '')
    .replace(/--+/g, '-');
};

VenueSchema.pre<VenueDocument>('save', function () {
  if (this.isModified('name')) {
    this.slug = slugify(this.name);
  }
});

VenueSchema.pre<VenueDocument>('validate', function () {
  if (this.isModified('name')) {
    this.slug = slugify(this.name);
  }
});

VenueSchema.pre('findOneAndUpdate', function () {
  const update = this.getUpdate() as any;
  if (update && update.name) {
    update.slug = slugify(update.name);
  } else if (update && update.$set && update.$set.name) {
    update.$set.slug = slugify(update.$set.name);
  }
});
