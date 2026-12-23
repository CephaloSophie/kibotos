import { CategoryChooser } from '../../categories/components/CategoryChooser.jsx';
import { useAuth } from '../AuthProvider.jsx';

/** Première connexion : on choisit ce qu'on collectionne. */
export function Welcome() {
  const { user } = useAuth();
  return (
    <div className="relative z-10 mx-auto max-w-4xl px-4 py-12 sm:py-16">
      <div className="mb-8 anim-rise">
        <p className="text-[0.8rem] font-medium uppercase tracking-wider text-faint">Bienvenue, {user?.displayName}</p>
        <h1 className="mt-2 font-display text-[1.8rem] font-semibold leading-tight tracking-tight sm:text-[2.2rem]">
          Que collectionnez-vous ?
        </h1>
        <p className="mt-2 max-w-xl text-[0.92rem] text-muted">
          Choisissez une ou plusieurs collections. Vous passerez de l'une à l'autre d'un geste,
          et vous pourrez en ajouter à tout moment depuis votre compte.
        </p>
      </div>
      <CategoryChooser />
    </div>
  );
}
