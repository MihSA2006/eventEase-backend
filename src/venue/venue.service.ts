import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Venue, VenueDocument } from './schemas/venue.schema';
import { CreateVenueDto } from './dto/create-venue.dto';
import { UpdateVenueDto } from './dto/update-venue.dto';

@Injectable()
export class VenueService {
  constructor(
    @InjectModel(Venue.name) private venueModel: Model<VenueDocument>,
  ) {}

  async create(createVenueDto: CreateVenueDto): Promise<Venue> {
    const createdVenue = new this.venueModel(createVenueDto);
    return createdVenue.save();
  }

  async findAll(): Promise<Venue[]> {
    return this.venueModel.find().populate('subCategory').exec();
  }

  async findOne(id: string): Promise<Venue> {
    const venue = await this.venueModel.findById(id).populate('subCategory').exec();
    if (!venue) {
      throw new NotFoundException(`Venue with ID ${id} not found`);
    }
    return venue;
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
}
