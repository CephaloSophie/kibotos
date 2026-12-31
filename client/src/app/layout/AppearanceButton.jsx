import { Palette } from 'lucide-react';
import { Button } from '../../shared/ui/Button.jsx';

export function AppearanceButton({ onAppearance }) {
  return (
    <Button variant="ghost" size="icon" onClick={onAppearance} aria-label="Apparence" title="Apparence : thème et modèle d'affichage">
      <Palette className="size-4" />
    </Button>
  );
}
