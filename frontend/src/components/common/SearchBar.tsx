import type { FormEvent } from 'react';
import { Button, Input } from '@/components/ui';

interface SearchBarProps {
  placeholder?: string;
  onSearch?: (value: string) => void;
}

export const SearchBar = ({ onSearch, placeholder = 'Search professionals, offices, or services' }: SearchBarProps) => {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const query = String(formData.get('query') ?? '');
    onSearch?.(query);
  };

  return (
    <form className="flex flex-col gap-3 sm:flex-row" onSubmit={handleSubmit}>
      <Input name="query" placeholder={placeholder} className="sm:flex-1" />
      <Button type="submit">Search</Button>
    </form>
  );
};
