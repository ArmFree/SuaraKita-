import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { query } from '../config/db.js';
import { AUTH_COOKIE_NAME } from '../middleware/auth.js';
import {
  getAuthorizedComplaintForChat,
  persistChatMessage,
  markConversationRead,
} from '../services/chatService.js';

function parseCookies(cookieHeader = '') {
  const map = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const key = part.slice(0, idx).trim();
      const val = part.slice(idx + 1).trim();
      map[key] = decodeURIComponent(val);
    }
  }
  return map;
}

export async function authenticateSocketUser(socket) {
  const cookies = parseCookies(socket.handshake.headers?.cookie || '');
  const bearer = socket.handshake.auth?.token || null;
  const token = cookies[AUTH_COOKIE_NAME] || bearer;

  if (!token || !env.jwtSecret) {
    throw new Error('Autentikasi Socket.IO diperlukan.');
  }

  const payload = jwt.verify(token, env.jwtSecret);
  const res = await query(
    `SELECT user_id, nama, role, admin_scope, district_id, village_id, is_active
     FROM users
     WHERE user_id = $1`,
    [payload.sub]
  );

  const user = res.rows[0];
  if (!user || !user.is_active) {
    throw new Error('Akun tidak valid atau nonaktif.');
  }

  return {
    userId: user.user_id,
    nama: user.nama,
    role: user.role,
    adminScope: user.admin_scope,
    districtId: user.district_id,
    villageId: user.village_id,
  };
}

export function initSocketServer(httpServer, app) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.clientOrigin,
      credentials: true,
    },
  });

  if (app) {
    app.set('io', io);
  }

  io.use(async (socket, next) => {
    try {
      socket.user = await authenticateSocketUser(socket);
      return next();
    } catch (err) {
      return next(new Error(err.message || 'Autentikasi gagal.'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.user.userId}`);

    socket.on('join_complaint_chat', async ({ laporanId } = {}, ack) => {
      try {
        await getAuthorizedComplaintForChat(socket.user, laporanId);
        socket.join(`complaint:${laporanId}`);
        ack?.({ success: true });
      } catch (err) {
        ack?.({ success: false, message: err.message });
      }
    });

    socket.on('send_message', async ({ laporanId, isi } = {}, ack) => {
      try {
        const saved = await persistChatMessage({
          user: socket.user,
          laporanId,
          isi,
          io,
        });
        ack?.({ success: true, data: saved });
      } catch (err) {
        ack?.({ success: false, message: err.message });
      }
    });

    socket.on('mark_chat_read', async ({ laporanId } = {}, ack) => {
      try {
        await markConversationRead({ user: socket.user, laporanId, io });
        ack?.({ success: true });
      } catch (err) {
        ack?.({ success: false, message: err.message });
      }
    });
  });

  return io;
}
