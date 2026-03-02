import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { User, UserDocument } from './schemas/user.schema';
import { Model } from 'mongoose';

@Injectable()
export class UserService {

    constructor(@InjectModel(User.name) private userModel: Model<UserDocument>) {}

    async getUsers(): Promise<User[]> {
        const users = await this.userModel.find().exec();
        return users;
    }

    async getUser({ userId } : {userId: string}): Promise<User | null> {
        const user = await this.userModel.findById(userId).exec();

        // if (!user) {
        //     throw new NotFoundException(`User with ID ${userId} not found`);
        // }

        return user;
    }
}
