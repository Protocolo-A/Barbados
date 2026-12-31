'use client';
import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { Paperclip, Send, Trash2, MessageCircle, X, FileText, Image as ImageIcon } from 'lucide-react';

async function readJsonSafe(response) {
  const raw = await response.text();
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export default function ChatPanel({ user }) {
  const [rooms, setRooms] = useState([]);
  const [room, setRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [barbers, setBarbers] = useState([]);
  const [barberId, setBarberId] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const socketRef = useRef(null);
  const bottom = useRef(null);
  const fileRef = useRef(null);
  const roomIdRef = useRef(null);

  async function loadRooms(selectFirst = false) {
    try {
      const r = await fetch('/api/chats');
      if (r.ok) {
        const d = await readJsonSafe(r);
        setRooms(d?.rooms || []);
        if (selectFirst && !roomIdRef.current && d?.rooms?.length) {
          setRoom(d.rooms[0]);
        }
      }
    } catch {
      setError('Sin conexiÃ³n con el servidor.');
    }
  }

  async function loadMessages(roomId) {
    try {
      const r = await fetch(`/api/chats/${roomId}/messages`);
      if (r.ok) {
        const d = await readJsonSafe(r);
        setMessages(d?.messages || []);
      }
    } catch {
      setError('No se pudieron cargar los mensajes.');
    }
  }
  function beep() {
    try {
      const C = window.AudioContext || window.webkitAudioContext;
      const c = new C();
      const o = c.createOscillator();
      const g = c.createGain();
      o.connect(g);
      g.connect(c.destination);
      o.frequency.value = 740;
      g.gain.value = 0.045;
      o.start();
      o.stop(c.currentTime + 0.12);
      if (c.state === 'suspended') c.resume();
    } catch {}
  }


  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => { if (active) loadRooms(true); });
    if (user.role === 'CLIENT') {
      fetch('/api/barbers')
        .then((r) => readJsonSafe(r))
        .then((d) => setBarbers(d?.barbers || []))
        .catch(() => {});
    }
    const s = io({ withCredentials: true, transports: ['websocket', 'polling'] });
    socketRef.current = s;
    s.on('chat:message', (m) => {
      if (m.roomId === roomIdRef.current) {
        setMessages((old) => (old.some((x) => x.id === m.id) ? old : [...old, m]));
      }
      loadRooms();
      beep();
    });
    s.on('chat:deleted', ({ messageId }) =>
      setMessages((old) => old.filter((m) => m.id !== messageId))
    );
    return () => { active = false; s.disconnect(); };
  }, [user?.role]);

  useEffect(() => {
    roomIdRef.current = room?.id || null;
    if (room?.id) {
      const targetRoomId = room.id;
      queueMicrotask(() => { if (roomIdRef.current === targetRoomId) loadMessages(targetRoomId); });
      socketRef.current?.emit('room:join', room.id);
    }
  }, [room?.id]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function openRoom() {
    setError('');
    try {
      const r = await fetch('/api/chats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ barberId: barberId || undefined }),
      });
      const d = await readJsonSafe(r);
      if (!r.ok) {
        setError(d?.error || 'No se pudo abrir el chat.');
        return;
      }
      const openedRoom = d?.room || (d?.id ? d : null);
      if (!openedRoom?.id) {
        setError('No se pudo abrir el chat.');
        return;
      }
      roomIdRef.current = openedRoom.id;
      setRoom(openedRoom);
      await loadRooms();
      await loadMessages(openedRoom.id);
      socketRef.current?.emit('room:join', openedRoom.id);
    } catch {
      setError('Sin conexiÃ³n con el servidor.');
    }
  }

  async function send(body = text, file) {
    if (!room) return;
    setSending(true);
    setError('');
    try {
      let attachment = {};
      if (file) {
        const fd = new FormData();
        fd.append('file', file);
        const up = await fetch('/api/uploads', { method: 'POST', body: fd });
        const ud = await readJsonSafe(up);
        if (!up.ok) throw new Error(ud?.error || 'No se pudo subir el archivo.');
        attachment = { fileUrl: ud.url, fileName: ud.name, fileType: file.type };
      }
      const r = await fetch(`/api/chats/${room.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...attachment, body: body.trim() || undefined }),
      });
      const d = await readJsonSafe(r);
      if (!r.ok) throw new Error(d?.error || 'No se pudo enviar.');
      setMessages((old) =>
        old.some((m) => m.id === d.message.id) ? old : [...old, d.message]
      );
      setText('');
    } catch (e) {
      setError(e.message || 'Sin conexiÃ³n con el servidor.');
    } finally {
      setSending(false);
    }
  }

  async function submit(e) {
    e.preventDefault();
    if (text.trim()) await send(text);
  }

  async function clear() {
    if (!room || !confirm('Â¿Limpiar el historial visible de esta conversaciÃ³n?')) return;
    setError('');
    try {
      const r = await fetch(`/api/chats/${room.id}/clear`, { method: 'DELETE' });
      if (r.ok) {
        setMessages([]);
        await loadRooms();
      } else {
        const d = await readJsonSafe(r);
        setError(d?.error || 'No se pudo limpiar el chat.');
      }
    } catch {
      setError('Sin conexiÃ³n con el servidor.');
    }
  }

  async function deleteRoom(targetId = room?.id) {
    if (!targetId || !confirm('Â¿Eliminar definitivamente esta conversaciÃ³n?')) return;
    setError('');
    try {
      const r = await fetch(`/api/chats/${targetId}`, { method: 'DELETE' });
      if (r.ok) {
        setRooms((old) => old.filter((x) => x.id !== targetId));
        if (roomIdRef.current === targetId) {
          roomIdRef.current = null;
          setRoom(null);
          setMessages([]);
        }
        await loadRooms();
      } else {
        const d = await readJsonSafe(r);
        setError(d?.error || 'No se pudo eliminar la conversaciÃ³n.');
      }
    } catch {
      setError('Sin conexiÃ³n con el servidor.');
    }
  }

  async function removeMessage(m) {
    if (!confirm('Â¿Eliminar este mensaje?')) return;
    try {
      await fetch(`/api/chats/${room.id}/messages/${m.id}`, { method: 'DELETE' });
    } catch {
      setError('Sin conexiÃ³n con el servidor.');
    }
  }

  return (
    <div className="chat-layout">
      <aside className="chat-sidebar">
        <div className="chat-sidebar-title">
          <b>Conversaciones</b>
          <MessageCircle size={18} />
        </div>
        {user.role === 'CLIENT' && (
          <div className="new-chat">
            <select value={barberId} onChange={(e) => setBarberId(e.target.value)}>
              <option value="">Equipo Barbados</option>
              {barbers.map((b) => (
                <option value={b.id} key={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <button type="button" className="btn btn-primary btn-sm" onClick={openRoom}>
              Nuevo chat
            </button>
          </div>
        )}
        {rooms.map((r) => (
          <div className={`chat-room ${room?.id === r.id ? 'active' : ''}`} key={r.id}>
            <button
              type="button"
              className="chat-room-select"
              onClick={() => setRoom(r)}
            >
              <span className="chat-avatar">
                {(user.role === 'CLIENT' ? r.barber?.name : r.client?.name)?.slice(0, 1) ||
                  'B'}
              </span>
              <span>
                <b>
                  {user.role === 'CLIENT'
                    ? r.barber?.name || 'Equipo Barbados'
                    : r.client?.name}
                </b>
                <small>{r.messages?.[0]?.body || 'Sin mensajes todavÃ­a'}</small>
              </span>
            </button>
            <button
              type="button"
              className="icon-btn danger"
              onClick={(e) => {
                e.stopPropagation();
                deleteRoom(r.id);
              }}
              title="Eliminar conversaciÃ³n"
            >
              <Trash2 size={15} />
            </button>
          </div>
        ))}
        {!rooms.length && (
          <p className="muted empty-chat">TodavÃ­a no hay conversaciones.</p>
        )}
      </aside>
      <section className="chat-main">
        {room ? (
          <>
            <div className="chat-top">
              <div>
                <b>
                  {user.role === 'CLIENT'
                    ? room.barber?.name || 'Equipo Barbados'
                    : room.client?.name}
                </b>
                <small>MensajerÃ­a de Barbados</small>
              </div>
              <div className="chat-top-actions">
                <button
                  type="button"
                  className="icon-btn"
                  onClick={clear}
                  title="Limpiar historial"
                >
                  <Trash2 size={17} />
                </button>
              </div>
            </div>
            <div className="messages-area">
              {messages.map((m) => (
                <div
                  className={`message-row ${m.senderId === user.id ? 'mine' : ''}`}
                  key={m.id}
                >
                  <div className="message-bubble">
                    <small>{m.sender?.name || 'Usuario'}</small>
                    {m.body && <p>{m.body}</p>}
                    {m.fileUrl &&
                      (m.fileType?.startsWith('image/') ? (
                        <a href={m.fileUrl} target="_blank" rel="noreferrer">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
<img
                            className="chat-image"
                            src={m.fileUrl}
                            alt={m.fileName || 'Imagen adjunta'}
                          />
                        </a>
                      ) : (
                        <a
                          className="file-attachment"
                          href={m.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <FileText size={20} />
                          {m.fileName || 'Descargar documento'}
                        </a>
                      ))}
                    <div className="message-foot">
                      <time>
                        {new Date(m.createdAt).toLocaleTimeString('es-SV', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </time>
                      {(m.senderId === user.id || user.role === 'ADMIN') && (
                        <button
                          type="button"
                          onClick={() => removeMessage(m)}
                          title="Eliminar mensaje"
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              <div ref={bottom} />
            </div>
            {error && <p className="form-error chat-error">{error}</p>}
            <form className="chat-compose" onSubmit={submit}>
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Escribe un mensajeâ€¦"
                maxLength={3000}
              />
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf,.docx,.txt"
                hidden
                onChange={(e) => {
                  if (e.target.files?.[0]) send('', e.target.files[0]);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                className="icon-btn"
                onClick={() => fileRef.current?.click()}
                title="Adjuntar archivo"
              >
                <Paperclip size={18} />
              </button>
              <button className="btn btn-primary" disabled={sending || !text.trim()}>
                <Send size={16} />
              </button>
            </form>
          </>
        ) : (
          <div className="chat-no-selection">
            <MessageCircle size={36} />
            <b>Selecciona una conversaciÃ³n</b>
            <span className="muted">Tus mensajes y archivos aparecerÃ¡n aquÃ­.</span>
          </div>
        )}
      </section>
    </div>
  );
}


