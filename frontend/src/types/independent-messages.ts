import type { Pagination } from './independent-projects';

export type IndependentConversationParticipant = { id: number; name: string };

export type IndependentConversationListItem = {
  id: number;
  title: string | null;
  participants: IndependentConversationParticipant[];
  last_message: { body_preview: string; sent_at: string | null } | null;
  last_activity_at: string | null;
  created_at: string | null;
};

export type IndependentConversationListResponse = {
  conversations: Pagination<IndependentConversationListItem>;
};

export type IndependentMessage = {
  id: number;
  body: string;
  sent_at: string | null;
  mine: boolean;
  sender: IndependentConversationParticipant | null;
};

export type IndependentConversationDetail = {
  id: number;
  title: string | null;
  participants: IndependentConversationParticipant[];
};

export type IndependentConversationDetailResponse = {
  conversation: IndependentConversationDetail;
  messages: Pagination<IndependentMessage>;
};

export type IndependentConversationsParams = { page?: number };
export type IndependentConversationParams = { page?: number };
export type IndependentSendMessageInput = { body: string };
