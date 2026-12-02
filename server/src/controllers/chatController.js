import {
  getAuthorizedComplaintForChat,
  fetchConversationMessages,
  persistChatMessage,
  markConversationRead,
} from '../services/chatService.js';

export async function getChatHistory(req, res, next) {
  try {
    await getAuthorizedComplaintForChat(req.user, req.params.id);
    const data = await fetchConversationMessages(req.params.id, req.user.userId);
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    return next(err);
  }
}

export async function postChatMessage(req, res, next) {
  try {
    const saved = await persistChatMessage({
      user: req.user,
      laporanId: req.params.id,
      isi: req.body?.isi,
      io: req.app.get('io'),
    });
    return res.status(201).json({
      success: true,
      data: saved,
    });
  } catch (err) {
    return next(err);
  }
}

export async function markChatRead(req, res, next) {
  try {
    const rows = await markConversationRead({
      user: req.user,
      laporanId: req.params.id,
      io: req.app.get('io'),
    });
    return res.status(200).json({
      success: true,
      data: { updatedCount: rows.length },
    });
  } catch (err) {
    return next(err);
  }
}
