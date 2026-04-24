import { Module } from '@nestjs/common';
import { UploadModule } from 'src/upload/upload.module';
import { MongooseModule } from '@nestjs/mongoose';
import { CategoryController } from './controllers/category.controller';
import { SubCategoryController } from './controllers/subcategory.controller';
import { CategoryService } from './services/category.service';
import { SubCategoryService } from './services/subcategory.service';
import { Category, CategorySchema } from './schemas/category.schema';
import { SubCategory, SubCategorySchema } from './schemas/subcategory.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Category.name, schema: CategorySchema },
      { name: SubCategory.name, schema: SubCategorySchema },
    ]),
    UploadModule,
  ],
  controllers: [CategoryController, SubCategoryController],
  providers: [CategoryService, SubCategoryService],
  exports: [CategoryService, SubCategoryService],
})
export class CategoryModule {}
