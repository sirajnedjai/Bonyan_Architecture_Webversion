import { independentMutation } from './independent-engineer-api';
import {
  getIndependentProposal,
  getIndependentProposals,
} from './independent-project-requests-api';

export { getIndependentProposal, getIndependentProposals };

export const withdrawIndependentProposal = (id: number) => independentMutation<{ message: string }>(`/proposals/${id}/withdraw`, { method: 'POST' });
