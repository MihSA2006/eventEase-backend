import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from 'src/user/schemas/user.schema';

import { compare, hash } from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { UserPayload } from './jwt.strategy';
import { CreateUserDto } from 'src/user/dto/create-user.dto';
import { LoginUserDto } from 'src/user/dto/login-user.dto';

@Injectable()
export class AuthService {

    constructor(@InjectModel(User.name) private userModel: Model<UserDocument>, private readonly jwtService: JwtService) { }

    async login({ authBody }: { authBody: LoginUserDto }) {

        try {
            const { email, password } = authBody;

            const existingUser = await this.userModel.findOne({
                email: email
            })

            if (!existingUser) {
                throw new Error("L'utilisateur n'existe pas");
            }

            const isPasswordValid = await this.isPasswordValid({ password, hashedPassword: existingUser.password })

            if (!isPasswordValid) {
                throw new Error("Mot de passe Incorrecte")
            }

            return this.authenticateUser({ userId: existingUser.id });
        } catch (error) {
            return { error: true, message: error.message }
        }
    }


    async register({ registerBody }: { registerBody: CreateUserDto }) {
        try {

            const { email, firstname, password } = registerBody;

            const existingUser = await this.userModel.findOne({
                email: email
            })

            if (existingUser) {
                throw new Error("Un utilisateur utilise déjà cette email");
            }

            const hashedPassword = await this.hashPassword({ password });

            const createdUser = await this.userModel.create({
                email,
                firstname,
                password: hashedPassword
            })

            return this.authenticateUser({ userId: createdUser.id });
        } catch (error) {
            return { error: true, message: error.message }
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

    private async authenticateUser({ userId }: UserPayload) {
        const payload: UserPayload = { userId };
        const token = await this.jwtService.sign(payload);
        console.log({ token: token });


        return {
            access_token: token,
        };
    }

}
