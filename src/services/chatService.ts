import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { Op } from "sequelize";
import sequelize from "../config/database";
import { firestore } from "../config/firebase";
import { Chat, ChatMember, User } from "../models";

export class HttpError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = "HttpError";
  }
}

function messageCollection(chatId: number) {
  return firestore.collection("chats").doc(String(chatId)).collection("messages");
}

export async function createOrGetChat(userAId: number, userBId: number): Promise<number> {
  if (userAId === userBId) {
    throw new HttpError(400, "A direct chat requires two different users");
  }

  const [userA, userB] = await Promise.all([
    User.findByPk(userAId),
    User.findByPk(userBId)
  ]);
  if (!userA || !userB) {
    throw new HttpError(404, "One or both users were not found");
  }

  const [firstId, secondId] = [userAId, userBId].sort((a, b) => a - b);
  const directKey = `${firstId}:${secondId}`;
  const chat = await sequelize.transaction(async (transaction) => {
    const [createdChat] = await Chat.findOrCreate({
      where: { directKey },
      defaults: { directKey },
      transaction
    });

    await ChatMember.findOrCreate({
      where: { chatId: createdChat.id, userId: firstId },
      defaults: { chatId: createdChat.id, userId: firstId },
      transaction
    });
    await ChatMember.findOrCreate({
      where: { chatId: createdChat.id, userId: secondId },
      defaults: { chatId: createdChat.id, userId: secondId },
      transaction
    });
    return createdChat;
  });

  return chat.id;
}

async function requireChatMember(chatId: number, userId: number): Promise<void> {
  const member = await ChatMember.findOne({ where: { chatId, userId } });
  if (!member) {
    throw new HttpError(403, "User is not a member of this chat");
  }
}

export async function sendMessage(chatId: number, senderId: number, text: string) {
  await requireChatMember(chatId, senderId);

  const timestamp = Timestamp.now();
  const document = await messageCollection(chatId).add({
    senderId,
    text,
    timestamp
  });

  return {
    id: document.id,
    senderId,
    text,
    timestamp: timestamp.toDate().toISOString()
  };
}

export async function getMessages(chatId: number, limit: number) {
  const snapshot = await messageCollection(chatId)
    .orderBy("timestamp", "desc")
    .limit(limit)
    .get();

  return snapshot.docs.reverse().map((document) => {
    const data = document.data();
    return {
      id: document.id,
      senderId: data.senderId as number,
      text: data.text as string,
      timestamp: (data.timestamp as Timestamp).toDate().toISOString()
    };
  });
}

export async function markMessageRead(
  chatId: number,
  messageId: string,
  userId: number
): Promise<void> {
  await requireChatMember(chatId, userId);
  const message = await messageCollection(chatId).doc(messageId).get();
  if (!message.exists) {
    throw new HttpError(404, "Message was not found");
  }

  await message.ref.collection("readReceipts").doc(String(userId)).set({
    userId,
    readAt: FieldValue.serverTimestamp()
  });
}

export async function updateLastSeen(
  chatId: number,
  userId: number,
  messageId: string
): Promise<void> {
  await requireChatMember(chatId, userId);
  const message = await messageCollection(chatId).doc(messageId).get();
  if (!message.exists) {
    throw new HttpError(404, "Message was not found");
  }

  await firestore.collection("chats")
    .doc(String(chatId))
    .collection("lastSeen")
    .doc(String(userId))
    .set({
      userId,
      messageId,
      updatedAt: FieldValue.serverTimestamp()
    });
}

export async function listUserChats(userId: number) {
  const user = await User.findByPk(userId);
  if (!user) {
    throw new HttpError(404, "User was not found");
  }

  const memberships = await ChatMember.findAll({
    where: { userId },
    attributes: ["chatId"]
  });
  const chatIds = memberships.map(({ chatId }) => chatId);
  if (chatIds.length === 0) {
    return [];
  }

  const [chats, members] = await Promise.all([
    Chat.findAll({ where: { id: { [Op.in]: chatIds } } }),
    ChatMember.findAll({ where: { chatId: { [Op.in]: chatIds } } })
  ]);
  const memberIdsByChat = new Map<number, number[]>();
  for (const member of members) {
    const ids = memberIdsByChat.get(member.chatId) ?? [];
    ids.push(member.userId);
    memberIdsByChat.set(member.chatId, ids);
  }

  return chats.map((chat) => ({
    chatId: chat.id,
    memberIds: memberIdsByChat.get(chat.id) ?? []
  }));
}
