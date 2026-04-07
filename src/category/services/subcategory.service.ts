import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { SubCategory, SubCategoryDocument } from '../schemas/subcategory.schema';
import { CreateSubCategoryDto } from '../dto/create-subcategory.dto';
import { UpdateSubCategoryDto } from '../dto/update-subcategory.dto';

@Injectable()
export class SubCategoryService {
  constructor(
    @InjectModel(SubCategory.name) private subCategoryModel: Model<SubCategoryDocument>,
  ) {}

  async create(createSubCategoryDto: CreateSubCategoryDto): Promise<SubCategory> {
    const createdSubCategory = new this.subCategoryModel(createSubCategoryDto);
    return createdSubCategory.save();
  }

  async findAll(): Promise<SubCategory[]> {
    return this.subCategoryModel.find().populate('category').exec();
  }

  async findOne(id: string): Promise<SubCategory> {
    const subCategory = await this.subCategoryModel.findById(id).populate('category').exec();
    if (!subCategory) {
      throw new NotFoundException(`SubCategory with ID ${id} not found`);
    }
    return subCategory;
  }

  async findByCategory(categoryId: string): Promise<SubCategory[]> {
    return this.subCategoryModel.find({ category: new Types.ObjectId(categoryId) } as any).populate('category').exec();
  }

  async update(id: string, updateSubCategoryDto: UpdateSubCategoryDto): Promise<SubCategory> {
    const updatedSubCategory = await this.subCategoryModel
      .findByIdAndUpdate(id, updateSubCategoryDto, { new: true })
      .populate('category')
      .exec();
    if (!updatedSubCategory) {
      throw new NotFoundException(`SubCategory with ID ${id} not found`);
    }
    return updatedSubCategory;
  }

  async remove(id: string): Promise<SubCategory> {
    const deletedSubCategory = await this.subCategoryModel.findByIdAndDelete(id).exec();
    if (!deletedSubCategory) {
      throw new NotFoundException(`SubCategory with ID ${id} not found`);
    }
    return deletedSubCategory;
  }
}
