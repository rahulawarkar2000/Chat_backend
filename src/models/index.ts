import { User } from "./User";
import { Chat } from "./Chat";
import { ChatMember } from "./ChatMember";

Chat.hasMany(ChatMember, { foreignKey: "chatId" });
ChatMember.belongsTo(Chat, { foreignKey: "chatId" });

User.hasMany(ChatMember, { foreignKey: "userId" });
ChatMember.belongsTo(User, { foreignKey: "userId" });

export { User, Chat, ChatMember };