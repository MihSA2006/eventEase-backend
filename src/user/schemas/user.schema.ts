import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

// TypeScript : définit le type d'un document User hydraté (avec méthodes Mongoose)
export type UserDocument = HydratedDocument<User>;

@Schema({
    // timestamps: true,
    // toJSON: {
    //     transform: (_doc: unknown, ret: any) => {
    //         delete ret.password;
    //         delete ret.__v;
    //         // ret.id = ret._id?.toString();
    //         // delete ret._id;  
    //         return ret;
    //     }
    // }
})
export class User {
    @Prop({ required: true, unique: true })
    email: string;

    @Prop({ required: true })
    firstname: string;

    // @Prop({ required: true, select: false })
    @Prop({ required: true })
    password: string;
}

// Crée le schéma Mongoose à partir de la classe
export const UserSchema = SchemaFactory.createForClass(User);