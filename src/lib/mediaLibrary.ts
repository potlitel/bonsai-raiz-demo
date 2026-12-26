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
  'arce-japones-2.jpg',
  'arce-japones-3.jpg',
  'arce-japones.jpg',
  'arce-shohin-2.jpg',
  'arce-shohin-3.jpg',
  'arce-shohin.jpg',
  'azalea-2.jpg',
  'azalea-3.jpg',
  'azalea.jpg',
  'bosque-abedules-2.jpg',
  'bosque-abedules-3.jpg',
  'bosque-abedules.jpg',
  'bosque-arces-2.jpg',
  'bosque-arces-3.jpg',
  'bosque-arces.jpg',
  'bosque-hayas-2.jpg',
  'bosque-hayas-3.jpg',
  'bosque-hayas.jpg',
  'bosque-olmos-2.jpg',
  'bosque-olmos-3.jpg',
  'bosque-olmos.jpg',
  'bosque-pinos-2.jpg',
  'bosque-pinos-3.jpg',
  'bosque-pinos.jpg',
  'bosque-zelkova-2.jpg',
  'bosque-zelkova-3.jpg',
  'bosque-zelkova.jpg',
  'carmona-2.jpg',
  'carmona-3.jpg',
  'carmona-shohin-2.jpg',
  'carmona-shohin-3.jpg',
  'carmona-shohin.jpg',
  'carmona.jpg',
  'cotoneaster-cascada-2.jpg',
  'cotoneaster-cascada-3.jpg',
  'cotoneaster-cascada.jpg',
  'crassula-2.jpg',
  'crassula-3.jpg',
  'crassula.jpg',
  'enebro-shohin-2.jpg',
  'enebro-shohin-3.jpg',
  'enebro-shohin.jpg',
  'ficus-cascada-2.jpg',
  'ficus-cascada-3.jpg',
  'ficus-cascada.jpg',
  'ficus-retusa-2.jpg',
  'ficus-retusa-3.jpg',
  'ficus-retusa.jpg',
  'ficus-variegado-2.jpg',
  'ficus-variegado-3.jpg',
  'ficus-variegado.jpg',
  'glicina-cascada-2.jpg',
  'glicina-cascada-3.jpg',
  'glicina-cascada.jpg',
  'haya-2.jpg',
  'haya-3.jpg',
  'haya.jpg',
  'junipero-cascada-2.jpg',
  'junipero-cascada-3.jpg',
  'junipero-cascada.jpg',
  'murraya-2.jpg',
  'murraya-3.jpg',
  'murraya.jpg',
  'olivo-2.jpg',
  'olivo-3.jpg',
  'olivo-shohin-2.jpg',
  'olivo-shohin-3.jpg',
  'olivo-shohin.jpg',
  'olivo.jpg',
  'olmo-cascada-2.jpg',
  'olmo-cascada-3.jpg',
  'olmo-cascada.jpg',
  'olmo-chino-2.jpg',
  'olmo-chino-3.jpg',
  'olmo-chino.jpg',
  'olmo-shohin-2.jpg',
  'olmo-shohin-3.jpg',
  'olmo-shohin.jpg',
  'pino-negro-2.jpg',
  'pino-negro-3.jpg',
  'pino-negro.jpg',
  'pino-shohin-2.jpg',
  'pino-shohin-3.jpg',
  'pino-shohin.jpg',
  'schefflera-2.jpg',
  'schefflera-3.jpg',
  'schefflera.jpg',
  'serissa-cascada-2.jpg',
  'serissa-cascada-3.jpg',
  'serissa-cascada.jpg',
] as const;

const TEAM_FILES = ['team-1.jpg', 'team-2.jpg', 'team-3.jpg', 'team-4.jpg'] as const;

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
