import { BadRequestException, Body, Controller, Get, Post, Request, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import type { RequestWithUser } from './jwt.strategy';
import { UserService } from 'src/user/user.service';
import { CreateUserDto } from 'src/user/dto/create-user.dto';
import { LoginUserDto } from 'src/user/dto/login-user.dto';
import { UploadService } from 'src/upload/upload.service';
import { FileInterceptor } from '@nestjs/platform-express';
import { ReservationService } from 'src/reservation/reservation.service';
import { ReservationStatus } from 'src/reservation/schemas/reservation.schema';


@Controller('auth')
export class AuthController {

    constructor(
        private readonly authService: AuthService,
        private readonly userService: UserService,
        private readonly uploadService: UploadService,
        private readonly reservationService: ReservationService,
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
        const userId = request.user.userId;
        const user = await this.userService.getUser({ userId });

        if (!user) {
            throw new BadRequestException('User not found');
        }

        const reservations = await this.reservationService.getUserReservations(userId);
        const payments = await this.reservationService.getUserPayments(userId);
        const favorites = await this.userService.getFavorites(userId);

        const now = new Date();
        const upcomingBookings = reservations.filter(res =>
            new Date(res.startDateTime) > now &&
            (res.status === ReservationStatus.CONFIRMED || res.status === ReservationStatus.PENDING_PAYMENT)
        );

        const historyBookings = reservations.filter(res =>
            new Date(res.startDateTime) <= now ||
            res.status === ReservationStatus.CANCELLED ||
            res.status === ReservationStatus.COMPLETED
        );

        const mapReservation = (res: any) => ({
            id: res._id,
            venueName: res.venue?.name || 'Unknown Venue',
            venuePhoto: res.venue?.main_photo || null,
            startDateTime: res.startDateTime,
            endDateTime: res.endDateTime,
            status: res.status,
            totalPrice: res.totalPrice
        });

        const mapPayment = (p: any) => ({
            id: p._id,
            amount: p.amount,
            status: p.status,
            createdAt: p.createdAt,
            venueName: p.reservation?.venue?.name || 'Unknown Venue',
            venuePhoto: p.reservation?.venue?.main_photo || null,
            reservationId: p.reservation?._id
        });

        return {
            ...(user as any).toJSON(),
            favorites,
            reservations: {
                all: reservations.map(mapReservation),
                upcoming: upcomingBookings.map(mapReservation),
                history: historyBookings.map(mapReservation),
                total: reservations.length,
                totalUpcoming: upcomingBookings.length
            },
            payments: {
                list: payments.map(mapPayment),
                total: payments.length
            }
        };
    }

    @Post('logout')
    async logout() {
        return { message: 'Logged out successfully' };
    }
}
