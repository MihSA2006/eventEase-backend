import { BadRequestException, Body, Controller, Get, Post, Request, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import type { RequestWithUser } from './jwt.strategy';
import { UserService } from 'src/user/user.service';
import { CreateUserDto } from 'src/user/dto/create-user.dto';
import { LoginUserDto } from 'src/user/dto/login-user.dto';
import { UploadService } from 'src/upload/upload.service';
import { FileInterceptor } from '@nestjs/platform-express';


@Controller('auth')
export class AuthController {

    constructor(
        private readonly authService: AuthService,
        private readonly userService: UserService,
        private readonly uploadService: UploadService,
    ) { }

    @Post('login')
    async login(@Body() authBody: LoginUserDto) {
        return await this.authService.login({ authBody });
    }

    @Post('register')
    @UseInterceptors(
        FileInterceptor('photo', {
            limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
            fileFilter: (req, file, callback) => {
                if (!file) {
                    // Pas de fichier = OK (photo optionnelle)
                    return callback(null, true);
                }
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
    async register(
        @Body() registerBody: CreateUserDto,
        @UploadedFile() file?: Express.Multer.File
    ) {
        let photoUrl: string | null = null;

        if (file) {
            const tempId = `temp_${Date.now()}`;
            photoUrl = await this.uploadService.uploadUserPhoto(file, tempId);
        }

        return await this.authService.register({
            registerBody,
            photoUrl,
        });
    }

    @UseGuards(JwtAuthGuard)
    @Get('')
    async getAuthenticatedUser(@Request() request: RequestWithUser) {
        const user = await this.userService.getUser({ userId: request.user.userId });
        console.log(user);

        return user;
    }

}
