import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument, UserRole } from 'src/user/schemas/user.schema';

import { compare, hash } from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { UserPayload } from './jwt.strategy';
import { CreateUserDto } from 'src/user/dto/create-user.dto';
import { LoginUserDto } from 'src/user/dto/login-user.dto';
import { MailerService } from 'src/mailer.service';
import { join } from 'path';
import { rename } from 'fs/promises';
import { UploadService } from 'src/upload/upload.service';

@Injectable()
export class AuthService {

    constructor(
        @InjectModel(User.name) private userModel: Model<UserDocument>,
        private readonly jwtService: JwtService,
        private readonly mailerService: MailerService,
        private readonly uploadService: UploadService,
    ) { }

    async login({ authBody }: { authBody: LoginUserDto }) {
        try {
            const { email, password } = authBody;

            // +password car le schéma a select: false sur password
            const existingUser = await this.userModel.findOne({
                email: email
            }).select('+password').exec();

            if (!existingUser) {
                throw new Error("User does not exist");
            }

            const isPasswordValid = await this.isPasswordValid({
                password,
                hashedPassword: existingUser.password
            });

            if (!isPasswordValid) {
                throw new Error("Invalid password");
            }

            return this.authenticateUser({
                userId: existingUser.id,
                role: existingUser.role  // On inclut le rôle
            });
        } catch (error) {
            return { error: true, message: error.message };
        }
    }

    async register({ registerBody, photoUrl }: { registerBody: CreateUserDto, photoUrl: string | null }) {
        try {
            const { email, firstname, name, username, password, phone_number, role } = registerBody;

            // Vérification email
            const existingEmail = await this.userModel.findOne({ email });
            if (existingEmail) {
                if (photoUrl) await this.uploadService.deletePhoto(photoUrl);
                throw new Error("An user already uses this email");
            }

            // Vérification username unique
            const existingUsername = await this.userModel.findOne({ username });
            if (existingUsername) {
                if (photoUrl) await this.uploadService.deletePhoto(photoUrl);
                throw new Error("Username already taken");
            }

            const hashedPassword = await this.hashPassword({ password });

            const createdUser = await this.userModel.create({
                email,
                firstname,
                name,
                username,
                password: hashedPassword,
                phone_number,
                user_photo: photoUrl,
                role: role || UserRole.USER
            });

            if (photoUrl && photoUrl.includes('temp_')) {
                const newPhotoUrl = await this.renamePhotoWithUserId(photoUrl, createdUser.id);
                createdUser.user_photo = newPhotoUrl;
                await createdUser.save();
            }

            // Envoi email (décommente quand prêt)
            // await this.mailerService.sendCreatedAccountEmail({
            //     recipientEmail: email,
            //     firstname
            // });

            return this.authenticateUser({
                userId: createdUser.id,
                role: createdUser.role
            });

        } catch (error) {
            if (photoUrl) await this.uploadService.deletePhoto(photoUrl);
            return { error: true, message: error.message };
        }
    }

    private async hashPassword({ password }: { password: string }) {
        const hashedPassword = await hash(password, 10);
        return hashedPassword;
    }

    private async isPasswordValid({ password, hashedPassword }: { password: string, hashedPassword: string }) {
        const isPasswordValid = await compare(password, hashedPassword);
        return isPasswordValid;
    }

    // Modifié pour inclure le rôle dans le payload JWT
    private async authenticateUser({ userId, role }: { userId: string, role: UserRole }) {
        const payload = { userId, role };
        const token = await this.jwtService.signAsync(payload);

        return {
            access_token: token,
            user: {
                id: userId,
                role: role
            }
        };
    }

    private async renamePhotoWithUserId(oldUrl: string, userId: string): Promise<string> {
        const oldFilename = oldUrl.split('/').pop();

        if (!oldFilename) {
            throw new Error('Invalid photo URL');
        }

        const extension = oldFilename.split('.').pop();
        const newFilename = `user_${userId}_${Date.now()}.${extension}`;

        const oldPath = join('./uploads/users', oldFilename);
        const newPath = join('./uploads/users', newFilename);

        await rename(oldPath, newPath);

        return `/uploads/users/${newFilename}`;
    }

}