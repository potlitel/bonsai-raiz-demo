import type { MouseEvent } from 'react';

export function SkipLink() {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    const main = document.getElementById('main');
    if (!main) return;
    event.preventDefault();
    main.focus({ preventScroll: true });
    main.scrollIntoView({ block: 'start' });
  };

  return (
    <a href="#main" className="bonsai-skip-link" onClick={handleClick}>
      Saltar al contenido
    </a>
  );
}
