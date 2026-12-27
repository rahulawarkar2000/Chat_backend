import { Router } from "express";
import { z } from "zod";
import {
  createOrGetChat,
  getMessages,
  listUserChats,
  markMessageRead,
  sendMessage,
  updateLastSeen
} from "../services/chatService";

const router = Router();
const positiveId = z.coerce.number().int().positive();
const chatParams = z.object({ chatId: positiveId });
const userParams = z.object({ userId: positiveId });

router.post("/chat/create", async (req, res) => {
  const body = z.object({
    userAId: positiveId,
    userBId: positiveId
  }).parse(req.body);

  const chatId = await createOrGetChat(body.userAId, body.userBId);
  res.status(200).json({ chatId });
});

router.post("/chat/:chatId/message/send", async (req, res) => {
  const { chatId } = chatParams.parse(req.params);
  const body = z.object({
    senderId: positiveId,
    text: z.string().trim().min(1).max(10000)
  }).parse(req.body);

  const message = await sendMessage(chatId, body.senderId, body.text);
  res.status(201).json(message);
});

router.get("/chat/:chatId/messages", async (req, res) => {
  const { chatId } = chatParams.parse(req.params);
  const query = z.object({
    limit: z.coerce.number().int().min(1).max(100).default(50)
  }).parse(req.query);

  const messages = await getMessages(chatId, query.limit);
  res.json({ messages });
});

router.post("/chat/:chatId/message/:messageId/read", async (req, res) => {
  const { chatId } = chatParams.parse(req.params);
  const { messageId } = z.object({ messageId: z.string().min(1) }).parse(req.params);
  const body = z.object({ userId: positiveId }).parse(req.body);

  await markMessageRead(chatId, messageId, body.userId);
  res.status(200).json({ success: true });
});

router.post("/chat/:chatId/lastseen", async (req, res) => {
  const { chatId } = chatParams.parse(req.params);
  const body = z.object({
    userId: positiveId,
    messageId: z.string().min(1)
  }).parse(req.body);

  await updateLastSeen(chatId, body.userId, body.messageId);
  res.status(200).json({ success: true });
});

router.get("/user/:userId/chats", async (req, res) => {
  const { userId } = userParams.parse(req.params);
  const chats = await listUserChats(userId);
  res.json({ chats });
});

export default router;
