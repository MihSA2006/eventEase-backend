import { Controller, Get, Post, Body, Put, Param, Delete, UseGuards, Query, Patch, UseInterceptors, UploadedFile, BadRequestException } from '@nestjs/common';
import { VenueService } from './venue.service';
import { CreateVenueDto } from './dto/create-venue.dto';
import { UpdateVenueDto } from './dto/update-venue.dto';
import { VenueQueryDto } from './dto/venue-query.dto';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';
import { Roles } from 'src/auth/roles.decorator';
import { UserRole } from 'src/user/schemas/user.schema';
import { FileInterceptor } from '@nestjs/platform-express';
import { UploadService } from 'src/upload/upload.service';

@Controller('venues')
export class VenueController {
  constructor(
    private readonly venueService: VenueService,
    private readonly uploadService: UploadService
  ) { }

  @Post()
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.ADMIN)
  create(@Body() createVenueDto: CreateVenueDto) {
    return this.venueService.create(createVenueDto);
  }

  @Get()
  findAll() {
    return this.venueService.findAll();
  }

  @Get('search')
  search(@Query() query: VenueQueryDto) {
    return this.venueService.search(query);
  }
  
  @Get('subcategory/:subCategoryId')
  findBySubCategory(@Param('subCategoryId') subCategoryId: string) {
    return this.venueService.findBySubCategory(subCategoryId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.venueService.findOne(id);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.ADMIN)
  update(@Param('id') id: string, @Body() updateVenueDto: UpdateVenueDto) {
    return this.venueService.update(id, updateVenueDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.ADMIN)
  remove(@Param('id') id: string) {
    return this.venueService.remove(id);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.ADMIN)
  toggleStatus(@Param('id') id: string) {
    return this.venueService.toggleStatus(id);
  }

  @Post('upload-image')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.ADMIN)
  @UseInterceptors(FileInterceptor('image'))
  async uploadImage(@UploadedFile() file: Express.Multer.File, @Body('id') id: string) {
    if (!file) throw new BadRequestException('No file uploaded');
    const url = await this.uploadService.uploadImage(file, 'venues', id || 'temp');
    if (id) {
      await this.venueService.updateVenueImage(id, url);
    }
    return { url };
  }
}
