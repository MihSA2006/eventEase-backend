import { Injectable, NotFoundException, ConflictException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { User, UserDocument, UserRole } from './schemas/user.schema';
import { Model, Types } from 'mongoose';
import { UpdateUserDto } from './dto/update-user.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { compare, hash } from 'bcrypt';

@Injectable()
export class UserService {

    constructor(@InjectModel(User.name) private userModel: Model<UserDocument>) { }

    async getUsers(): Promise<User[]> {
        const users = await this.userModel.find().exec();
        return users;
    }

    async getUser({ userId }: { userId: string }): Promise<User | null> {
        const user = await this.userModel.findById(userId).exec();

        if (!user) {
            throw new NotFoundException(`User with ID ${userId} not found`);
        }

        return user;
    }

    // Nouvelle méthode : mise à jour d'un user
    async updateUser(
        { userId, updateData, currentUserId, currentUserRole }:
            { userId: string; updateData: UpdateUserDto; currentUserId: string; currentUserRole: UserRole }
    ): Promise<User> {
        if (currentUserRole === UserRole.USER && userId !== currentUserId) {
            throw new ForbiddenException('You can only update your own profile');
        }

        if (currentUserRole === UserRole.USER && updateData.role) {
            throw new ForbiddenException('You cannot change your own role');
        }

        if (updateData.username) {
            const existingUser = await this.userModel.findOne({
                username: updateData.username,
                _id: { $ne: userId }  // $ne = not equal, exclut l'utilisateur actuel
            });
            if (existingUser) {
                throw new ConflictException('Username already taken');
            }
        }

        if (updateData.email) {
            const existingUser = await this.userModel.findOne({
                email: updateData.email,
                _id: { $ne: userId }
            });
            if (existingUser) {
                throw new ConflictException('Email already in use');
            }
        }

        const updatedUser = await this.userModel
            .findByIdAndUpdate(userId, updateData, { new: true })
            .exec();

        if (!updatedUser) {
            throw new NotFoundException(`User with ID ${userId} not found`);
        }
        return updatedUser;
    }

    async deleteUser(
        { userId, currentUserId, currentUserRole }:
            { userId: string; currentUserId: string; currentUserRole: UserRole }
    ): Promise<{ message: string }> {

        if (currentUserRole === UserRole.USER && userId !== currentUserId) {
            throw new ForbiddenException('You can only delete your own account');
        }

        const result = await this.userModel.findByIdAndDelete(userId).exec();

        if (!result) {
            throw new NotFoundException(`User with ID ${userId} not found`);
        }

        return { message: 'User deleted successfully' };
    }


    async findByUsername(username: string): Promise<User | null> {
        return this.userModel.findOne({ username }).exec();
    }

    async updatePassword(userId: string, oldPassword?: string, newPassword?: string): Promise<{ message: string }> {
        if (!newPassword) {
            throw new BadRequestException('New password is required');
        }

        const user = await this.userModel.findById(userId).select('+password').exec();
        if (!user) {
            throw new NotFoundException('User not found');
        }

        // If oldPassword is provided, verify it (for security)
        if (oldPassword) {
            const isMatch = await compare(oldPassword, user.password);
            if (!isMatch) {
                throw new BadRequestException('Invalid old password');
            }
        }

        const hashedPassword = await hash(newPassword, 10);
        user.password = hashedPassword;
        await user.save();

        return { message: 'Password updated successfully' };
    }

    async toggleFavorite(userId: string, venueId: string): Promise<User> {
        const user = await this.userModel.findById(userId).exec();
        if (!user) {
            throw new NotFoundException('User not found');
        }

        const venueObjectId = new Types.ObjectId(venueId);
        const index = user.favorites.findIndex(id => id.toString() === venueId);

        if (index > -1) {
            user.favorites.splice(index, 1);
        } else {
            user.favorites.push(venueObjectId);
        }

        return await user.save();
    }

    async getFavorites(userId: string): Promise<any[]> {
        const user = await this.userModel.findById(userId).populate('favorites').exec();
        if (!user) {
            throw new NotFoundException('User not found');
        }
        return user.favorites;
    }
}