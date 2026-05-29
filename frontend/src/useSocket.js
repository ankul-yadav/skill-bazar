import { useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';

/**
 * useSocket — manages a single Socket.io connection per session.
 *
 * Usage:
 *   const { socket, connected } = useSocket(token, {
 *     onMessage:      (data) => ...,
 *     onNotification: (notif) => ...,
 *     onTyping:       (data) => ...,
 *     onOnlineUsers:  (users) => ...,
 *   });
 */
export function useSocket(token, handlers = {}) {
  const socketRef   = useRef(null);
  const handlersRef = useRef(handlers);

  // Keep handlers ref up to date without reconnecting
  useEffect(() => { handlersRef.current = handlers; });

  useEffect(() => {
    if (!token) return;

    // Create socket with JWT auth
    const socket = io(SOCKET_URL, {
      auth:          { token },
      transports:    ['websocket', 'polling'],
      reconnection:  true,
      reconnectionAttempts: 10,
      reconnectionDelay:    1000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('Socket connected:', socket.id);
      // Join personal notification room
      socket.emit('join_room');
    });

    socket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
    });

    socket.on('connect_error', (err) => {
      console.warn('Socket connect error:', err.message);
    });

    // ── Incoming message ──────────────────────────────────────────
    socket.on('receive_message', (data) => {
      handlersRef.current.onMessage?.(data);
    });

    // ── Message sent confirmation ─────────────────────────────────
    socket.on('message_sent', (data) => {
      handlersRef.current.onMessageSent?.(data);
    });

    // ── Real-time notification ────────────────────────────────────
    socket.on('new_notification', (notif) => {
      handlersRef.current.onNotification?.(notif);
    });

    // ── Typing indicators ─────────────────────────────────────────
    socket.on('user_typing',      (data) => handlersRef.current.onTyping?.(data));
    socket.on('user_stop_typing', (data) => handlersRef.current.onStopTyping?.(data));

    // ── Online users list ─────────────────────────────────────────
    socket.on('online_users', (users) => {
      handlersRef.current.onOnlineUsers?.(users);
    });

    // ── Messages read receipt ─────────────────────────────────────
    socket.on('messages_read', (data) => {
      handlersRef.current.onMessagesRead?.(data);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token]); // reconnect only if token changes

  // ── Emit helpers ──────────────────────────────────────────────
  const sendMessage = useCallback((receiverId, text, orderId) => {
    socketRef.current?.emit('send_message', { receiverId, text, orderId });
  }, []);

  const startTyping = useCallback((receiverId) => {
    socketRef.current?.emit('typing_start', { receiverId });
  }, []);

  const stopTyping = useCallback((receiverId) => {
    socketRef.current?.emit('typing_stop', { receiverId });
  }, []);

  const markRead = useCallback((senderId) => {
    socketRef.current?.emit('mark_read', { senderId });
  }, []);

  return {
    socket:     socketRef.current,
    connected:  socketRef.current?.connected || false,
    sendMessage,
    startTyping,
    stopTyping,
    markRead,
  };
}
