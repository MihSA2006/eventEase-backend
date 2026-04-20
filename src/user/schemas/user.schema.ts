// schemas/user.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type UserDocument = HydratedDocument<User>;

export enum UserRole {
  USER = 'USER',
  ADMIN = 'ADMIN'
}

@Schema({
    timestamps: true,
    toJSON: {
        transform: (_doc: unknown, ret: any) => {
            delete ret.password;
            delete ret.__v;
            ret.id = ret._id?.toString();
            delete ret._id;
            return ret;
        }
    }
})
export class User {
    @Prop({ required: true, unique: true })
    email: string;

    @Prop({ required: true })
    firstname: string;

    @Prop({ required: true })
    name: string;

    @Prop({ required: true, unique: true })
    username: string;

    @Prop({ required: true, select: false })  // select: false pour ne jamais retourner le password par défaut
    password: string;

    @Prop({ type: String, default: null })  // ✅ Type explicite + valeur par défaut
    user_photo: string | null;

    @Prop({ required: true })
    phone_number: string;

    @Prop({ 
        type: String,  // ✅ Type explicite pour l'enum
        required: true, 
        enum: UserRole, 
        default: UserRole.USER 
    })
    role: UserRole;

    @Prop({ type: [{ type: Types.ObjectId, ref: 'Venue' }], default: [] })
    favorites: Types.ObjectId[];
}

export const UserSchema = SchemaFactory.createForClass(User);