export type MessageDelivery = 'preparing' | 'queued' | 'accepted' | 'unknown' | 'rejected' | 'cancelled';

export type MessageState = {
  id: string;
  delivery: MessageDelivery;
  turnId?: string;
  after?: string;
  afterTurnId?: string;
  updatedAt: number;
  input?: readonly unknown[];
  startedAt?: number;
  deliveryUnknown?: 'creation' | 'delivery';
};

export type MessageAction =
  | { type: 'prepare'; message: Omit<MessageState, 'delivery'>; at: number }
  | { type: 'queue'; id: string; at: number }
  | { type: 'accepted'; id: string; turnId?: string; at: number }
  | { type: 'unknown'; id: string; at: number; deliveryUnknown?: 'creation' | 'delivery' }
  | { type: 'reject'; id: string; at: number }
  | { type: 'cancel'; id: string; at: number };

const terminal = new Set<MessageDelivery>(['accepted', 'rejected', 'cancelled']);

/** Idempotent delivery state transitions for optimistic user messages.
 * Backend acknowledgements may arrive after a local cancel or timeout; a
 * terminal local decision therefore owns the message and cannot be resurrected. */
export function reduceMessage(state: MessageState | undefined, action: MessageAction): MessageState | undefined {
  if (action.type === 'prepare') return { ...action.message, delivery: 'preparing', updatedAt: action.at };
  if (!state || state.id !== action.id) return state;
  if (terminal.has(state.delivery)) return state;
  switch (action.type) {
    case 'queue': return { ...state, delivery: 'queued', updatedAt: action.at };
    case 'accepted': return { ...state, delivery: 'accepted', ...(action.turnId ? { turnId: action.turnId } : {}), updatedAt: action.at };
    case 'unknown': return { ...state, delivery: 'unknown',
      ...(action.deliveryUnknown && state.deliveryUnknown !== 'creation' ? { deliveryUnknown: action.deliveryUnknown } : {}), updatedAt: action.at };
    case 'reject': return { ...state, delivery: 'rejected', updatedAt: action.at };
    case 'cancel': return { ...state, delivery: 'cancelled', updatedAt: action.at };
    default: return state;
  }
}

export function reduceMessages(states: readonly MessageState[], action: MessageAction): readonly MessageState[] {
  if (action.type === 'prepare') return [...states, reduceMessage(undefined, action)!];
  return states.map(state => state.id === action.id ? reduceMessage(state, action)! : state);
}
