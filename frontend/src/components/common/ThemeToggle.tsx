import { useTheme } from '@/hooks/use-theme';
import { Button } from '@/components/ui';

export const ThemeToggle = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <Button variant="ghost" onClick={toggleTheme}>
      {theme === 'light' ? 'Dark mode' : 'Light mode'}
    </Button>
  );
};
