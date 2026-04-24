// src/upload/upload.service.ts
import { Injectable, BadRequestException } from '@nestjs/common';
import { existsSync, mkdirSync } from 'fs';
import { writeFile, unlink } from 'fs/promises';
import { join } from 'path';

@Injectable()
export class UploadService {
    private readonly baseUploadPath = './uploads';

    constructor() {
        ['users', 'venues', 'categories'].forEach(folder => {
            const path = join(this.baseUploadPath, folder);
            if (!existsSync(path)) {
                mkdirSync(path, { recursive: true });
            }
        });
    }

    async uploadImage(file: Express.Multer.File, type: 'users' | 'venues' | 'categories', identifier: string): Promise<string> {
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
        const filename = `${type}_${identifier}_${timestamp}.${extension}`;
        const filepath = join(this.baseUploadPath, type, filename);

        await writeFile(filepath, file.buffer);

        return `/uploads/${type}/${filename}`;
    }

    async uploadUserPhoto(file: Express.Multer.File, userId: string): Promise<string> {
        return this.uploadImage(file, 'users', userId);
    }

    async deletePhoto(photoUrl: string): Promise<void> {
        if (!photoUrl || !photoUrl.startsWith('/uploads/')) return;

        try {
            const parts = photoUrl.split('/');
            const filename = parts.pop();
            const folder = parts.pop();

            if (!filename || !folder) {
                throw new Error('Invalid photo URL');
            }
            const filepath = join(this.baseUploadPath, folder, filename);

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