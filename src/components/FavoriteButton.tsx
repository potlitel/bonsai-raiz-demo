import { useState, type MouseEvent } from 'react';
import { useFavorites } from '../state/FavoritesContext';
import { useToast } from '../state/ToastContext';

interface FavoriteButtonProps {
  productId: string;
  productName: string;
  className?: string;
  showLabel?: boolean;
}

export function FavoriteButton({
  productId,
  productName,
  className = '',
  showLabel = false,
}: FavoriteButtonProps) {
  const { isFavorite, toggle } = useFavorites();
  const { toast } = useToast();
  const [pending, setPending] = useState(false);
  const active = isFavorite(productId);

  const handleClick = async (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (pending) return;
    setPending(true);
    try {
      const favorited = await toggle(productId);
      if (favorited) {
        toast.success(`${productName} guardado en favoritos.`);
      } else {
        toast.info(`${productName} eliminado de favoritos.`);
      }
    } catch {
      // El provider ya muestra el toast de error.
    } finally {
      setPending(false);
    }
  };

  const accessibleLabel = active
    ? `Quitar ${productName} de favoritos`
    : `Añadir ${productName} a favoritos`;

  return (
    <button
      type="button"
      className={`bonsai-favorite-btn${active ? ' is-active' : ''}${className ? ` ${className}` : ''}`}
      aria-pressed={active}
      aria-label={accessibleLabel}
      title={accessibleLabel}
      disabled={pending}
      onClick={(event) => {
        void handleClick(event);
      }}
    >
      <span className="icon icon-heart" aria-hidden="true" />
      {showLabel && (
        <span className="bonsai-favorite-label">
          {active ? 'En favoritos' : 'Añadir a favoritos'}
        </span>
      )}
    </button>
  );
}
