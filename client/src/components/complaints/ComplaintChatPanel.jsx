import { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { Send, Wifi, WifiOff, RotateCcw, CheckCheck } from 'lucide-react';
import { apiRequest, getAuthToken } from '../../api/client';
import './ComplaintChatPanel.css';

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

function formatTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ComplaintChatPanel({
  laporanId,
  currentUserId = null,
  currentUserRole = null,
}) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [connected, setConnected] = useState(false);
  const [sending, setSending] = useState(false);

  const socketRef = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!laporanId) return;
    let active = true;
    setLoading(true);
    setError('');

    apiRequest(`/complaints/${laporanId}/chat`)
      .then((res) => {
        if (active) {
          setMessages(res.data?.messages || []);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Gagal memuat riwayat percakapan.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const token = getAuthToken();
    const socket = io(SOCKET_URL, {
      withCredentials: true,
      auth: token ? { token } : undefined,
      autoConnect: true,
      reconnection: true,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      if (!active) return;
      setConnected(true);
      socket.emit('join_complaint_chat', { laporanId }, (ack) => {
        if (active && ack && !ack.success) {
          setError(ack.message || 'Tidak diizinkan bergabung ke ruang chat.');
        }
      });
    });

    socket.on('disconnect', () => {
      if (active) setConnected(false);
    });

    socket.on('receive_message', (msg) => {
      if (!active) return;

      setMessages((prev) => {
        // Pesan dari server sudah ada, jangan tambahkan lagi.
        if (prev.some((m) => m.chat_id === msg.chat_id)) {
          return prev;
        }

        // Cocokkan pesan server dengan pesan sementara milik pengirim.
        const pendingIndex = prev.findIndex(
          (m) =>
            m.pending &&
            m.isi === msg.isi &&
            (
              (currentUserId && msg.sender_id === currentUserId) ||
              (!currentUserId &&
                m.sender_role === msg.sender_role)
            )
        );

        // Jika ditemukan, ganti pesan sementara dengan pesan dari server.
        if (pendingIndex !== -1) {
          return prev.map((m, index) =>
            index === pendingIndex ? msg : m
          );
        }

        // Jika bukan pesan sementara milik sendiri, tambahkan pesan baru.
        return [...prev, msg];
      });
    });

    socket.on('messages_read', ({ readerId, readAt }) => {
      if (!active) return;
      setMessages((prev) =>
        prev.map((m) =>
          m.sender_id !== readerId && !m.read_at
            ? { ...m, read_at: readAt }
            : m
        )
      );
    });

    return () => {
      active = false;
      socket.disconnect();
      socketRef.current = null;
    };
  }, [laporanId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const sendMessage = async (textToSend, retryTempId = null) => {
    const clean = textToSend.trim();
    if (!clean || !laporanId) return;

    const tempId = retryTempId || `temp-${Date.now()}`;
    if (!retryTempId) {
      setInput('');
      setMessages((prev) => [
        ...prev,
        {
          chat_id: tempId,
          isi: clean,
          sender_id: currentUserId || 'me',
          sender_name: 'Anda',
          sender_role: currentUserRole || 'warga',
          created_at: new Date().toISOString(),
          pending: true,
          failed: false,
        },
      ]);
    } else {
      setMessages((prev) =>
        prev.map((m) =>
          m.chat_id === tempId ? { ...m, pending: true, failed: false } : m
        )
      );
    }

    setSending(true);
    const socket = socketRef.current;

    if (socket && socket.connected) {
      socket.emit('send_message', { laporanId, isi: clean }, (ack) => {
        setSending(false);
        if (ack?.success && ack.data) {
          setMessages((prev) =>
            prev.map((m) => (m.chat_id === tempId ? ack.data : m))
          );
        } else {
          setMessages((prev) =>
            prev.map((m) =>
              m.chat_id === tempId ? { ...m, pending: false, failed: true } : m
            )
          );
        }
      });
    } else {
      try {
        const res = await apiRequest(`/complaints/${laporanId}/chat`, {
          method: 'POST',
          body: { isi: clean },
        });
        setMessages((prev) =>
          prev.map((m) => (m.chat_id === tempId ? res.data : m))
        );
      } catch {
        setMessages((prev) =>
          prev.map((m) =>
            m.chat_id === tempId ? { ...m, pending: false, failed: true } : m
          )
        );
      } finally {
        setSending(false);
      }
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="sk-chat-panel">
      <div className="sk-chat-head">
        <h3>Live Chat Pengaduan</h3>
        <span
          className={`sk-chat-status ${connected ? 'is-online' : 'is-offline'}`}
        >
          {connected ? <Wifi size={12} /> : <WifiOff size={12} />}
          <span>{connected ? 'Terhubung' : 'Offline / Reconnecting'}</span>
        </span>
      </div>

      {error && (
        <div className="sk-chat-error" role="alert">
          {error}
        </div>
      )}

      <div className="sk-chat-messages">
        {loading ? (
          <p className="sk-chat-empty">Memuat riwayat percakapan...</p>
        ) : messages.length === 0 ? (
          <p className="sk-chat-empty">
            Belum ada pesan. Mulai percakapan terkait pengaduan ini.
          </p>
        ) : (
          messages.map((m) => {
            const isOwn = currentUserId
              ? m.sender_id === currentUserId
              : currentUserRole
                ? m.sender_role === currentUserRole
                : m.sender_id === 'me';

            return (
              <div
                key={m.chat_id}
                className={`sk-chat-bubble ${isOwn ? 'is-own' : 'is-other'}`}
              >
                <div className="sk-chat-meta">
                  <strong>{isOwn ? 'Anda' : m.sender_name}</strong>
                  <span>{formatTime(m.created_at)}</span>
                </div>
                <p>{m.isi}</p>
                {m.failed && (
                  <button
                    type="button"
                    className="sk-chat-retry"
                    onClick={() => sendMessage(m.isi, m.chat_id)}
                  >
                    <RotateCcw size={12} />
                    <span>Gagal dikirim — Coba lagi</span>
                  </button>
                )}
                {isOwn && !m.failed && m.read_at && (
                  <span className="sk-chat-read">
                    <CheckCheck size={12} /> Dibaca
                  </span>
                )}
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form className="sk-chat-form" onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Tulis pesan..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={sending}
          aria-label="Tulis pesan chat"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          aria-label="Kirim pesan"
        >
          <Send size={15} />
        </button>
      </form>
    </div>
  );
}
