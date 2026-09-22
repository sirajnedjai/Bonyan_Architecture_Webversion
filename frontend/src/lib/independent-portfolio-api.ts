import { independentApi, independentMutation } from './independent-engineer-api';

export type IndependentPortfolio = { id: number; title: string; description: string | null; project_type: string | null; location: string | null; completed_at: string | null; is_public: boolean };
export type IndependentPortfolioInput = { title: string; description?: string; project_type?: string; location?: string; completed_at?: string; is_public: boolean };
type PortfolioList = { portfolios: { data: IndependentPortfolio[]; current_page: number; last_page: number } };
export const getIndependentPortfolios = () => independentApi<PortfolioList>('/portfolio');
export const getIndependentPortfolio = (id: string) => independentApi<{ portfolio: IndependentPortfolio }>(`/portfolio/${id}`);
export const createIndependentPortfolio = (input: IndependentPortfolioInput) => independentMutation<{ portfolio: IndependentPortfolio }>('/portfolio', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
export const updateIndependentPortfolio = (id: string, input: IndependentPortfolioInput) => independentMutation<{ portfolio: IndependentPortfolio }>(`/portfolio/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
export const deleteIndependentPortfolio = (id: string) => independentMutation<{ message: string }>(`/portfolio/${id}`, { method: 'DELETE' });
