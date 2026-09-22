import {
  independentApi,
  independentMutation,
} from './independent-engineer-api';
import type {
  IndependentConversationDetailResponse,
  IndependentConversationParams,
  IndependentConversationListResponse,
  IndependentConversationsParams,
  IndependentMessage,
  IndependentSendMessageInput,
} from '@/types/independent-messages';

const pageSuffix = (page?: number) => (page && page > 1 ? `?page=${page}` : '');

export const getIndependentConversations = (
  params: IndependentConversationsParams = {},
) =>
  independentApi<IndependentConversationListResponse>(
    `/messages${pageSuffix(params.page)}`,
  );

export const getIndependentConversation = (
  id: number,
  params: IndependentConversationParams = {},
) =>
  independentApi<IndependentConversationDetailResponse>(
    `/messages/${id}${pageSuffix(params.page)}`,
  );

export const sendIndependentMessage = (
  id: number,
  input: IndependentSendMessageInput,
) =>
  independentMutation<{ message: IndependentMessage }>(`/messages/${id}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
