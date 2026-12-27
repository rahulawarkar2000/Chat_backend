import { DataTypes, Model, InferAttributes,
  InferCreationAttributes, CreationOptional } from "sequelize";
import sequelize from "../config/database";

export class ChatMember extends Model<
  InferAttributes<ChatMember>,
  InferCreationAttributes<ChatMember>
> {
  declare id: CreationOptional<number>;
  declare chatId: number;
  declare userId: number;
}

ChatMember.init({
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  chatId: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false
  }
}, {
  sequelize,
  tableName: "chat_members",
  indexes: [{ unique: true, fields: ["chatId", "userId"] }]
});