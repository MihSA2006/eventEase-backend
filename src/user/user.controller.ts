// user.controller.ts
import { Controller, Get, Param, Patch, Delete, Body, UseGuards, Request, Post, UseInterceptors, BadRequestException, UploadedFile } from '@nestjs/common';
import { UserService } from './user.service';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { UserRole } from './schemas/user.schema';
import { UpdateUserDto } from './dto/update-user.dto';
import { UploadService } from '../upload/upload.service'
import { FileInterceptor } from '@nestjs/platform-express';

interface RequestWithUserAndRole extends Request {
    user: {
        userId: string;
        role: UserRole;
    };
}

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UserController {
    constructor(
        private readonly userService: UserService,
        private readonly uploadService: UploadService,
    ) { }

    @Get('')
    @Roles(UserRole.ADMIN)
    @UseGuards(RolesGuard)
    getUsers() {
        return this.userService.getUsers();
    }

    @Get(':userId')
    async getUser(
        @Param('userId') userId: string,
        @Request() req: RequestWithUserAndRole
    ) {
        if (req.user.userId !== userId && req.user.role !== UserRole.ADMIN) {
            return { error: true, message: 'You can only access your own profile' };
        }
        return this.userService.getUser({ userId });
    }

    @Patch(':userId')
    async updateUser(
        @Param('userId') userId: string,
        @Body() updateData: UpdateUserDto,
        @Request() req: RequestWithUserAndRole
    ) {
        // Si user_photo est explicitement null dans le body, supprime l'ancienne photo
        if (updateData.user_photo === null) {
            const currentUser = await this.userService.getUser({ userId });

            if (!currentUser) {
                throw new BadRequestException('User not found');
            }

            if (currentUser.user_photo) {
                await this.uploadService.deleteOldUserPhoto(currentUser.user_photo);
            }
        }

        return this.userService.updateUser({
            userId,
            updateData,
            currentUserId: req.user.userId,
            currentUserRole: req.user.role,
        });
    }

    @Post(':userId/photo')
    @UseInterceptors(
        FileInterceptor('photo', {
            limits: { fileSize: 5 * 1024 * 1024 },
            fileFilter: (req, file, callback) => {
                if (!file.originalname.match(/\.(jpg|jpeg|png|webp)$/)) {
                    return callback(
                        new BadRequestException('Only image files are allowed!'),
                        false
                    );
                }
                callback(null, true);
            },
        })
    )
    async uploadPhoto(
        @Param('userId') userId: string,
        @UploadedFile() file: Express.Multer.File,
        @Request() req: RequestWithUserAndRole
    ) {
        if (req.user.userId !== userId && req.user.role !== UserRole.ADMIN) {
            throw new BadRequestException('You can only update your own photo');
        }

        if (!file) {
            throw new BadRequestException('No file uploaded');
        }

        const currentUser = await this.userService.getUser({ userId });

        if (!currentUser) {
            throw new BadRequestException('User not found');
        }

        const photoUrl = await this.uploadService.uploadUserPhoto(file, userId);

        if (currentUser.user_photo) {
            await this.uploadService.deleteOldUserPhoto(currentUser.user_photo);
        }

        const updatedUser = await this.userService.updateUser({
            userId,
            updateData: { user_photo: photoUrl },
            currentUserId: req.user.userId,
            currentUserRole: req.user.role,
        });

        return {
            message: 'Photo updated successfully',
            user: updatedUser,
        };
    }

    @Delete(':userId/photo')
    async deletePhoto(
        @Param('userId') userId: string,
        @Request() req: RequestWithUserAndRole
    ) {
        if (req.user.userId !== userId && req.user.role !== UserRole.ADMIN) {
            throw new BadRequestException('You can only delete your own photo');
        }

        const currentUser = await this.userService.getUser({ userId });

        if (!currentUser) {
            throw new BadRequestException('User not found')
        }

        if (currentUser.user_photo) {
            await this.uploadService.deleteOldUserPhoto(currentUser.user_photo);
        }

        // Met à jour user_photo à null
        const updatedUser = await this.userService.updateUser({
            userId,
            updateData: { user_photo: null },
            currentUserId: req.user.userId,
            currentUserRole: req.user.role,
        });

        return {
            message: 'Photo deleted successfully',
            user: updatedUser,
        };
    }

    @Delete(':userId')
    async deleteUser(
        @Param('userId') userId: string,
        @Request() req: RequestWithUserAndRole
    ) {
        const user = await this.userService.getUser({ userId });
        if (!user) {
            throw new BadRequestException('User not found');
        }

        if (user.user_photo) {
            await this.uploadService.deleteOldUserPhoto(user.user_photo);
        }

        return this.userService.deleteUser({
            userId,
            currentUserId: req.user.userId,
            currentUserRole: req.user.role,
        });
    }

    @Patch(':userId/password')
    async changePassword(
        @Param('userId') userId: string,
        @Body() body: { oldPassword?: string; newPassword: string },
        @Request() req: RequestWithUserAndRole
    ) {
        if (req.user.userId !== userId && req.user.role !== UserRole.ADMIN) {
            throw new BadRequestException('You can only change your own password');
        }

        return this.userService.updatePassword(userId, body.oldPassword, body.newPassword);
    }

    @Post('favorites/:venueId')
    async toggleFavorite(
        @Param('venueId') venueId: string,
        @Request() req: RequestWithUserAndRole
    ) {
        return this.userService.toggleFavorite(req.user.userId, venueId);
    }

    @Get('favorites/all')
    async getFavorites(@Request() req: RequestWithUserAndRole) {
        return this.userService.getFavorites(req.user.userId);
    }
}
