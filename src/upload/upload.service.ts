// src/upload/upload.service.ts
import { Injectable, BadRequestException } from '@nestjs/common';
import { existsSync, mkdirSync } from 'fs';
import { writeFile, unlink } from 'fs/promises';
import { join } from 'path';

@Injectable()
export class UploadService {
    private readonly uploadPath = './uploads/users';

    constructor() {
        if (!existsSync(this.uploadPath)) {
            mkdirSync(this.uploadPath, { recursive: true });
        }
    }

    async uploadUserPhoto(file: Express.Multer.File, userId: string): Promise<string> {
        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
        if (!allowedTypes.includes(file.mimetype)) {
            throw new BadRequestException('Only JPEG, PNG and WebP images are allowed');
        }

        const maxSize = 5 * 1024 * 1024;
        if (file.size > maxSize) {
            throw new BadRequestException('File size must not exceed 5MB');
        }

        const timestamp = Date.now();
        const extension = file.originalname.split('.').pop();
        const filename = `user_${userId}_${timestamp}.${extension}`;
        const filepath = join(this.uploadPath, filename);

        await writeFile(filepath, file.buffer);

        return `/uploads/users/${filename}`;
    }

    async deletePhoto(photoUrl: string): Promise<void> {
        if (!photoUrl || !photoUrl.startsWith('/uploads/')) return;

        try {
            const filename = photoUrl.split('/').pop();

            if (!filename) {
                throw new Error('Invalid photo URL');
            }
            const filepath = join(this.uploadPath, filename);

            if (existsSync(filepath)) {
                await unlink(filepath);
            }
        } catch (error) {
            console.error('Error deleting photo:', error);
        }
    }

    async deleteOldUserPhoto(oldPhotoUrl: string | null | undefined): Promise<void> {
        if (!oldPhotoUrl) return;
        await this.deletePhoto(oldPhotoUrl);
    }
}