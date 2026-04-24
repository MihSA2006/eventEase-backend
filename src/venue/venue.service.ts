import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Venue, VenueDocument, VenueStatus } from './schemas/venue.schema';
import { Reservation, ReservationDocument } from '../reservation/schemas/reservation.schema';
import { CreateVenueDto } from './dto/create-venue.dto';
import { UpdateVenueDto } from './dto/update-venue.dto';
import { VenueQueryDto } from './dto/venue-query.dto';

@Injectable()
export class VenueService {
  constructor(
    @InjectModel(Venue.name) private venueModel: Model<VenueDocument>,
    @InjectModel(Reservation.name) private reservationModel: Model<ReservationDocument>,
  ) {}

  async create(createVenueDto: CreateVenueDto): Promise<Venue> {
    const createdVenue = new this.venueModel(createVenueDto);
    return createdVenue.save();
  }

  async findAll(): Promise<Venue[]> {
    return this.venueModel.find().populate('subCategory').exec();
  }

  async findOne(id: string): Promise<any> {
    const venue = await this.venueModel.findById(id).populate('subCategory').exec();
    if (!venue) {
      throw new NotFoundException(`Venue with ID ${id} not found`);
    }

    const reservations = await this.reservationModel
      .find({ venue: new Types.ObjectId(id) })
      .populate('user', 'username firstname name')
      .exec();

    return {
      ...venue.toObject(),
      reservations,
    };
  }

  async findBySubCategory(subCategoryId: string): Promise<Venue[]> {
    return this.venueModel.find({ subCategory: new Types.ObjectId(subCategoryId) } as any).populate('subCategory').exec();
  }

  async update(id: string, updateVenueDto: UpdateVenueDto): Promise<Venue> {
    const updatedVenue = await this.venueModel
      .findByIdAndUpdate(id, updateVenueDto, { new: true })
      .populate('subCategory')
      .exec();
    if (!updatedVenue) {
      throw new NotFoundException(`Venue with ID ${id} not found`);
    }
    return updatedVenue;
  }

  async remove(id: string): Promise<Venue> {
    const deletedVenue = await this.venueModel.findByIdAndDelete(id).exec();
    if (!deletedVenue) {
      throw new NotFoundException(`Venue with ID ${id} not found`);
    }
    return deletedVenue;
  }

  async toggleStatus(id: string): Promise<Venue> {
    const venue = await this.venueModel.findById(id).exec();
    if (!venue) {
      throw new NotFoundException(`Venue with ID ${id} not found`);
    }
    const newStatus = venue.status === VenueStatus.ACTIF ? VenueStatus.SUSPENDU : VenueStatus.ACTIF;
    const updated = await this.venueModel
      .findByIdAndUpdate(id, { status: newStatus }, { new: true })
      .populate('subCategory')
      .exec();
      
    if (!updated) {
      throw new NotFoundException(`Venue with ID ${id} not found during update`);
    }
    return updated as unknown as Venue;
  }

  async search(query: VenueQueryDto): Promise<Venue[]> {
    const { q, subCategoryId, priceMin, priceMax, capacityMin, capacityMax, location, sortBy } = query;
    const filter: any = {};

    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
        { location: { $regex: q, $options: 'i' } },
      ];
    }

    if (subCategoryId) {
      filter.subCategory = new Types.ObjectId(subCategoryId);
    }

    if (priceMin !== undefined || priceMax !== undefined) {
      filter.price = {};
      if (priceMin !== undefined) filter.price.$gte = priceMin;
      if (priceMax !== undefined) filter.price.$lte = priceMax;
    }

    if (capacityMin !== undefined || capacityMax !== undefined) {
      filter.capacity = {};
      if (capacityMin !== undefined) filter.capacity.$gte = capacityMin;
      if (capacityMax !== undefined) filter.capacity.$lte = capacityMax;
    }

    if (location) {
      filter.location = { $regex: location, $options: 'i' };
    }

    let sort: any = { createdAt: -1 };
    if (sortBy) {
      switch (sortBy) {
        case 'price_asc': sort = { price: 1 }; break;
        case 'price_desc': sort = { price: -1 }; break;
        case 'rate_desc': sort = { rate: -1 }; break;
      }
    }

    return this.venueModel.find(filter).populate('subCategory').sort(sort).exec();
  }

  async updateVenueImage(id: string, imageUrl: string): Promise<Venue> {
    const venue = await this.venueModel.findById(id).exec();
    if (!venue) {
      throw new NotFoundException(`Venue with ID ${id} not found`);
    }
    // For simplicity, let's replace images array or add to it. 
    // Usually venues have multiple images, but we'll just keep one for now or push.
    venue.images = [imageUrl]; 
    return venue.save();
  }
}
