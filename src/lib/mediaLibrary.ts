export type MediaGroupId = 'bonsai' | 'team';

export interface MediaAsset {
  id: string;
  /** Nombre de archivo visible en la biblioteca. */
  name: string;
  /** Ruta pública relativa al origen de la app. */
  path: string;
  group: MediaGroupId;
  groupLabel: string;
}

export interface MediaGroup {
  id: MediaGroupId;
  label: string;
  items: MediaAsset[];
}

const MEDIA_ROOT = '/images/bonsai/';

const ROOT_FILES = [
  'arce-japones-2.webp',
  'arce-japones-3.webp',
  'arce-japones.webp',
  'arce-shohin-2.webp',
  'arce-shohin-3.webp',
  'arce-shohin.webp',
  'azalea-2.webp',
  'azalea-3.webp',
  'azalea.webp',
  'bosque-abedules-2.webp',
  'bosque-abedules-3.webp',
  'bosque-abedules.webp',
  'bosque-arces-2.webp',
  'bosque-arces-3.webp',
  'bosque-arces.webp',
  'bosque-hayas-2.webp',
  'bosque-hayas-3.webp',
  'bosque-hayas.webp',
  'bosque-olmos-2.webp',
  'bosque-olmos-3.webp',
  'bosque-olmos.webp',
  'bosque-pinos-2.webp',
  'bosque-pinos-3.webp',
  'bosque-pinos.webp',
  'bosque-zelkova-2.webp',
  'bosque-zelkova-3.webp',
  'bosque-zelkova.webp',
  'carmona-2.webp',
  'carmona-3.webp',
  'carmona-shohin-2.webp',
  'carmona-shohin-3.webp',
  'carmona-shohin.webp',
  'carmona.webp',
  'cotoneaster-cascada-2.webp',
  'cotoneaster-cascada-3.webp',
  'cotoneaster-cascada.webp',
  'crassula-2.webp',
  'crassula-3.webp',
  'crassula.webp',
  'enebro-shohin-2.webp',
  'enebro-shohin-3.webp',
  'enebro-shohin.webp',
  'ficus-cascada-2.webp',
  'ficus-cascada-3.webp',
  'ficus-cascada.webp',
  'ficus-retusa-2.webp',
  'ficus-retusa-3.webp',
  'ficus-retusa.webp',
  'ficus-variegado-2.webp',
  'ficus-variegado-3.webp',
  'ficus-variegado.webp',
  'glicina-cascada-2.webp',
  'glicina-cascada-3.webp',
  'glicina-cascada.webp',
  'haya-2.webp',
  'haya-3.webp',
  'haya.webp',
  'junipero-cascada-2.webp',
  'junipero-cascada-3.webp',
  'junipero-cascada.webp',
  'murraya-2.webp',
  'murraya-3.webp',
  'murraya.webp',
  'olivo-2.webp',
  'olivo-3.webp',
  'olivo-shohin-2.webp',
  'olivo-shohin-3.webp',
  'olivo-shohin.webp',
  'olivo.webp',
  'olmo-cascada-2.webp',
  'olmo-cascada-3.webp',
  'olmo-cascada.webp',
  'olmo-chino-2.webp',
  'olmo-chino-3.webp',
  'olmo-chino.webp',
  'olmo-shohin-2.webp',
  'olmo-shohin-3.webp',
  'olmo-shohin.webp',
  'pino-negro-2.webp',
  'pino-negro-3.webp',
  'pino-negro.webp',
  'pino-shohin-2.webp',
  'pino-shohin-3.webp',
  'pino-shohin.webp',
  'schefflera-2.webp',
  'schefflera-3.webp',
  'schefflera.webp',
  'serissa-cascada-2.webp',
  'serissa-cascada-3.webp',
  'serissa-cascada.webp',
] as const;

const TEAM_FILES = ['team-1.webp', 'team-2.webp', 'team-3.webp', 'team-4.webp'] as const;

function buildGroup(
  id: MediaGroupId,
  label: string,
  basePath: string,
  files: readonly string[],
): MediaGroup {
  return {
    id,
    label,
    items: files.map((name) => {
      const path = `${basePath}${name}`;
      return { id: path, name, path, group: id, groupLabel: label };
    }),
  };
}

/** Manifiesto estático de las imágenes locales de `/images/bonsai`. */
export const MEDIA_GROUPS: MediaGroup[] = [
  buildGroup('bonsai', 'Bonsáis', MEDIA_ROOT, ROOT_FILES),
  buildGroup('team', 'Equipo', `${MEDIA_ROOT}team/`, TEAM_FILES),
];

export const MEDIA_LIBRARY: MediaAsset[] = MEDIA_GROUPS.flatMap((group) => group.items);

/** Búsqueda por nombre de archivo o ruta, sin distinguir mayúsculas. */
export function searchMediaLibrary(query: string): MediaAsset[] {
  const needle = query.trim().toLocaleLowerCase('es');
  if (!needle) return MEDIA_LIBRARY;
  return MEDIA_LIBRARY.filter(
    (asset) =>
      asset.name.toLocaleLowerCase('es').includes(needle) ||
      asset.path.toLocaleLowerCase('es').includes(needle),
  );
}

/** Agrupa una lista de assets (por ejemplo resultados filtrados) por colección. */
export function groupMediaAssets(
  assets: MediaAsset[],
): { id: MediaGroupId; label: string; items: MediaAsset[] }[] {
  return MEDIA_GROUPS.map((group) => ({
    id: group.id,
    label: group.label,
    items: assets.filter((asset) => asset.group === group.id),
  })).filter((group) => group.items.length > 0);
}

export function findMediaAsset(path: string): MediaAsset | undefined {
  const normalized = path.trim();
  return MEDIA_LIBRARY.find((asset) => asset.path === normalized);
}
