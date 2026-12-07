export const state = {
  me: null,
  users: [],
  conversations: [],
  activeId: null,

  messages: new Map(),
  hasMore: new Map(),

  filter: 'all',
  search: '',

  socket: null,
  peer: null,
  peerId: null,

  call: null,
  incomingCall: null,
  typingTimeout: null,
};

export function activeConversation() {
  return state.conversations.find((c) => c.id === state.activeId) || null;
}

export function conversationTitle(conversation) {
  if (conversation.type === 'group') return conversation.name || 'Groupe';
  const other = conversation.members.find((m) => m.id !== state.me?.id);
  return other?.displayName || 'Discussion privée';
}

export function conversationColor(conversation) {
  if (conversation.type === 'group') return '#4a6d7e';
  const other = conversation.members.find((m) => m.id !== state.me?.id);
  return other?.avatarColor || '#00a884';
}

export function otherMember(conversation) {
  return conversation.members.find((m) => m.id !== state.me?.id) || null;
}
