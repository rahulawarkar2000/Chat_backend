    import { DataTypes, Model, InferAttributes,
  InferCreationAttributes, CreationOptional } from "sequelize";
import sequelize from "../config/database";

export class Chat extends Model<
  InferAttributes<Chat>,
  InferCreationAttributes<Chat>
> {
  declare id: CreationOptional<number>;
  declare directKey: string;
}

Chat.init({
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  directKey: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true
  }
}, {
  sequelize,
  tableName: "chats"
});