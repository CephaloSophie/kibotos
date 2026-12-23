import { Moon, Sun } from 'lucide-react';
import { Button } from '../../shared/ui/Button.jsx';

export function ThemeButton({ theme, toggleTheme }) {
  return (
    <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Changer de thème" title={theme === 'dark' ? 'Passer au thème clair' : 'Passer au thème sombre'}>
      {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </Button>
  );
}
