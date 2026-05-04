import { useEffect, useRef, useCallback } from 'react';
import { socketService } from '../services/socket';
import { useStore } from '../store/useStore';
import toast from 'react-hot-toast';

export function useCollaboration(roomId, { setIsConnected } = {}) {
  const {
    username, color,
    setCode, setLanguage,
    setUsers,
    setCursor, removeCursor,
    setTyping,
    addMessage, setMessages,
  } = useStore();

  const versionRef = useRef(0);

  const applyingRemote = useRef(false);

  useEffect(() => {
    if (!roomId || !username) return;

    const socket = socketService.connect();

    socket.emit('join-room', { roomId, username, color });

    const onConnect    = () => setIsConnected?.(true);
    const onDisconnect = () => setIsConnected?.(false);

    const onRoomJoined = ({ meta, users, chat }) => {
      setIsConnected?.(true);
      if (meta?.code !== undefined) {
        applyingRemote.current = true;
        setCode(meta.code);
        setLanguage(meta.language || 'javascript');
        applyingRemote.current = false;
      }
      if (users) setUsers(users);
      if (chat)  setMessages(chat);
      toast.success(`Joined room "${roomId}"`, { id: 'room-join' });
    };

    const onUserJoined  = ({ user }) =>
      toast(`👋 ${user.username} joined`, { duration: 3000, id: `join-${user.socketId}` });

    const onUserLeft    = ({ username: who, socketId }) => {
      removeCursor(socketId);
      toast(`👋 ${who} left`, { duration: 3000, id: `left-${socketId}` });
    };

    const onUsersUpdate = ({ users }) => setUsers(users);

    const onCodeUpdate = ({ fullCode, language: lang, authorId }) => {

      if (authorId === socket.id) return;

      applyingRemote.current = true;
      setCode(fullCode);
      if (lang) setLanguage(lang);
      applyingRemote.current = false;
    };

    const onCursorUpdate    = ({ socketId, username: u, color: c, position }) =>
      setCursor(socketId, { username: u, color: c, position });

    const onSelectionUpdate = ({ socketId, username: u, color: c, selection }) =>
      setCursor(socketId, { username: u, color: c, selection });

    const onChatUpdate = ({ message }) => addMessage(message);

    const onTypingUpdate = ({ socketId, username: u, isTyping }) =>
      setTyping(socketId, u, isTyping);

    const onError = ({ message }) => toast.error(message);

    socket.on('connect',          onConnect);
    socket.on('disconnect',       onDisconnect);
    socket.on('room-joined',      onRoomJoined);
    socket.on('user-joined',      onUserJoined);
    socket.on('user-left',        onUserLeft);
    socket.on('users-update',     onUsersUpdate);
    socket.on('code-update',      onCodeUpdate);
    socket.on('cursor-update',    onCursorUpdate);
    socket.on('selection-update', onSelectionUpdate);
    socket.on('chat-update',      onChatUpdate);
    socket.on('typing-update',    onTypingUpdate);
    socket.on('error',            onError);

    return () => {
      socket.off('connect',          onConnect);
      socket.off('disconnect',       onDisconnect);
      socket.off('room-joined',      onRoomJoined);
      socket.off('user-joined',      onUserJoined);
      socket.off('user-left',        onUserLeft);
      socket.off('users-update',     onUsersUpdate);
      socket.off('code-update',      onCodeUpdate);
      socket.off('cursor-update',    onCursorUpdate);
      socket.off('selection-update', onSelectionUpdate);
      socket.off('chat-update',      onChatUpdate);
      socket.off('typing-update',    onTypingUpdate);
      socket.off('error',            onError);
    };
  }, [roomId, username]);

  const emitCodeChange = useCallback((fullCode, delta, lang) => {
    if (applyingRemote.current) return;
    versionRef.current += 1;
    socketService.emit('code-change', {
      roomId,
      delta,
      fullCode,
      language: lang,
      version: versionRef.current,
    });
  }, [roomId]);

  const emitCursorMove = useCallback((position) => {
    socketService.emit('cursor-move', { roomId, position });
  }, [roomId]);

  const emitSelectionChange = useCallback((selection) => {
    socketService.emit('selection-change', { roomId, selection });
  }, [roomId]);

  const emitChatMessage = useCallback((message) => {
    socketService.emit('chat-message', { roomId, message });
  }, [roomId]);

  const emitTypingStart = useCallback(() => {
    socketService.emit('typing-start', { roomId });
  }, [roomId]);

  const emitTypingStop = useCallback(() => {
    socketService.emit('typing-stop', { roomId });
  }, [roomId]);

  return {
    emitCodeChange,
    emitCursorMove,
    emitSelectionChange,
    emitChatMessage,
    emitTypingStart,
    emitTypingStop,
    applyingRemote,
  };
}
