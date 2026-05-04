import { create } from 'zustand';

export const useStore = create((set, get) => ({

  username: localStorage.getItem('collab_username') || '',
  color: localStorage.getItem('collab_color') || randomColor(),

  setUsername: (username) => {
    localStorage.setItem('collab_username', username);
    set({ username });
  },
  setColor: (color) => {
    localStorage.setItem('collab_color', color);
    set({ color });
  },

  roomId: null,
  users: [],
  isConnected: false,

  setRoom: (roomId) => set({ roomId }),
  setUsers: (users) => set({ users }),
  setConnected: (v) => set({ isConnected: v }),

  code: '// Start coding together!\n',
  language: 'javascript',
  theme: localStorage.getItem('collab_theme') || 'dark',

  setCode: (code) => set({ code }),
  setLanguage: (language) => set({ language }),
  toggleTheme: () =>
    set((s) => {
      const next = s.theme === 'dark' ? 'light' : 'dark';
      localStorage.setItem('collab_theme', next);
      return { theme: next };
    }),

  cursors: {},
  setCursor: (socketId, data) =>
    set((s) => ({ cursors: { ...s.cursors, [socketId]: { ...s.cursors[socketId], ...data } } })),
  removeCursor: (socketId) =>
    set((s) => {
      const c = { ...s.cursors };
      delete c[socketId];
      return { cursors: c };
    }),

  messages: [],
  addMessage: (msg) => set((s) => ({ messages: [...s.messages, msg] })),
  setMessages: (messages) => set({ messages }),

  typingUsers: {},
  setTyping: (socketId, username, isTyping) =>
    set((s) => {
      const t = { ...s.typingUsers };
      if (isTyping) t[socketId] = username;
      else delete t[socketId];
      return { typingUsers: t };
    }),

  execOutput: null,
  execError: null,
  execTime: null,
  isExecuting: false,
  setExecResult: ({ output, error, executionTime }) =>
    set({ execOutput: output, execError: error, execTime: executionTime, isExecuting: false }),
  setExecuting: () => set({ isExecuting: true, execOutput: null, execError: null }),
}));

function randomColor() {
  const colors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4',
    '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F',
  ];
  const c = colors[Math.floor(Math.random() * colors.length)];
  localStorage.setItem('collab_color', c);
  return c;
}
