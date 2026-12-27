# Design

## Context

Ver `proposal.md` para la motivación. La auditoría Playwright confirmó que el hero envía `age`, `pot`, `species`, `heightMin` y `heightMax`, pero `parseCatalogSearchParams` solo lee `category`, `min`, `max`, `difficulty`, `stock`, `q`, `sort` y `page`; `CatalogQueryState`, `CatalogFilters`, `ProductQueryFilters` y `productsRepository.query` tampoco contemplan esos campos.

El modelo `Product` ya contiene `ageYears`, `heightCm`, `pot` y `species`. El seed tiene 30 productos publicados con edades 6–22, alturas 21–55 cm, 5 tipos de maceta en texto libre y 19 especies botánicas. El hero usa valores cortos para maceta (`ceramica`, `ovalo`, `rectangular`, `maceta`, `bandeja`) y slugs para especies (`ficus-retusa`, `carmona`, `olmo`, etc.), por lo que no alcanza con agregar el parámetro a la consulta: hay que definir cómo se traducen las opciones del hero a los datos almacenados sin cambiar el seed ni el esquema de IndexedDB.

El catálogo mantiene el estado en la URL y vuelve a consultar `productsRepository.query` ante cada cambio de `searchParams`; la paginación y el orden se derivan en la página. Los estilos de selects y sliders ya existen en el template y en `src/styles/native.css` (`.bonsai-select-wrap`, `.bonsai-select`, `.bonsai-range`) y se usan en el hero y en el panel de filtros del catálogo.

## Goals / Non-Goals

**Goals:**

- Definir un contrato único de parámetros, opciones y clasificación para edad, altura, maceta y especies, compartido entre hero y catálogo.
- Integrar los filtros en la consulta pública combinándolos por AND con los existentes y por OR entre especies seleccionadas.
- Exponer controles en el panel avanzado del catálogo, con autoapertura en enlaces profundos, edición, persistencia en URL, reseteo de página y limpieza total.
- Mantener intactos orden, búsqueda existente, paginación, estado vacío, publicados solamente y estilos del template.

**Non-Goals:**

- No agregar campos a `Product`, no modificar `src/seed/products.json`, no migrar IndexedDB ni tocar formularios de administración.
- No cambiar la búsqueda de texto `q` para hacerla insensible a tildes.
- No rediseñar el panel ni crear CSS nuevo salvo ajustes mínimos aditivos con prefijo `.bonsai-*` si el layout responsive lo exige.
- No tocar los cambios OpenSpec `home-animations-parity` ni `checkout-account-admin`.

## Decisions

### D1. Contrato de estado y parámetros de URL

Se amplían `CatalogQueryState` y `CatalogFilterPatch` en `src/lib/catalog.ts` con `age`, `heightMinCm`, `heightMaxCm`, `pot` y `species`. En `src/types.ts` se agregan los tipos de dominio `AgeBand`, `PotType` y `SpeciesSlug` y los campos correspondientes a `ProductQueryFilters`.

`parseCatalogSearchParams` aplica estas reglas:

- `age`: acepta solo `6-9`, `10-14` o `15+`; cualquier otro valor queda vacío.
- `heightMin`/`heightMax`: si son numéricos, finitos y `>= 0`, se redondean a entero; si faltan, son inválidos o negativos, quedan en `null`.
- `pot`: acepta solo `ceramica`, `ovalo`, `rectangular`, `maceta` o `bandeja`; otro valor queda vacío.
- `species`: lee todas las apariciones del parámetro (`params.getAll('species')`), separa cada una por comas, recorta espacios, descarta slugs desconocidos y deduplica. Admite tanto `species=a,b` como `species=a&species=b`.

`buildProductQueryFilters` traduce la edad a `minAgeYears`/`maxAgeYears` (`6-9` → 6–9; `10-14` → 10–14; `15+` → mínimo 15 sin máximo), la altura a `minHeightCm`/`maxHeightCm`, la maceta a `potType` y las especies a `speciesSlugs`. `hasActiveCatalogFilters` incorpora estas dimensiones y se añade un helper para detectar filtros avanzados activos (`age`, `pot`, `species` o límites de altura) usado por la autoapertura.

`CatalogPage.updateQuery` agrega ramas para setear o borrar `age`, `pot`, `species` (lista unida por comas), `heightMin` y `heightMax`; todas las ramas siguen borrando `page`. `clearFilters` ya reconstruye la URL conservando únicamente un `sort` válido, por lo que limpia los nuevos parámetros sin cambios. Los parámetros inválidos no activan filtros ni habilitan la limpieza; si el usuario modifica un control, su valor canónico reemplaza al inválido.

Alternativa descartada: normalizar los parámetros en el parser y reescribir la URL al montar; complica el ciclo de navegación y cambia el comportamiento actual de parámetros desconocidos. Se mantiene el criterio existente de ignorar valores inválidos.

### D2. Taxonomía y clasificación compartida en `src/lib/productAttributes.ts`

Se crea un módulo puro (sin React ni IndexedDB) con las opciones canónicas que hoy están duplicadas en `SearchForm` y que ahora también necesita el catálogo:

- `AGE_OPTIONS`: valores `''`, `6-9`, `10-14`, `15+` con las etiquetas actuales del hero.
- `POT_OPTIONS`: valores `''`, `ceramica`, `ovalo`, `rectangular`, `maceta`, `bandeja` con las etiquetas actuales.
- `SPECIES_COLUMNS` y `SPECIES_OPTIONS`: las 19 especies con sus slugs y etiquetas actuales; se derivan las listas de slugs válidos.

También concentra las funciones de comparación:

- `normalizeAttributeText(value)`: Normaliza Unicode NFD, elimina diacríticos, pasa a minúsculas con `toLocaleLowerCase('es')`, reemplaza puntuación por espacios y colapsa espacios.
- `potTypeOf(pot)`: toma el primer token normalizado y lo mapea a `ceramica`, `ovalo`, `rectangular`, `maceta` o `bandeja`. Solo cuenta la primera palabra: `«Bandeja ovalada de cerámica»` → `bandeja`, `«Cerámica artesanal negra»` → `ceramica`, `«Óvalo esmaltado crema»` → `ovalo`. Texto no reconocido devuelve `null`.
- `matchesSpeciesSlugs(species, slugs)`: tokeniza la especie normalizada y la compara contra una tabla explícita de binomiales por slug (`carmona` → `ehretia microphylla`, `olmo` → `ulmus parvifolia`, `arce` → `acer palmatum`, etc.). Devuelve `true` si coincide con alguno de los slugs (OR). Los tokens iniciales deben coincidir con género y epíteto para tolerar cultivares; para las variantes de Ficus se aplican reglas explícitas: `ficus-variegado` exige los tokens `ficus microcarpa` y el token `variegata`, mientras `ficus-microcarpa` exige `ficus microcarpa` sin `variegata`. Texto libre no mapeado no coincide.

`SearchForm` deja de definir copias locales y consume `AGE_OPTIONS`, `POT_OPTIONS`, `SPECIES_COLUMNS` desde este módulo, manteniendo idénticos valores, etiquetas y parámetros enviados.

Alternativa descartada: agregar `potType` y `speciesSlug` estructurados a `Product`, seed, admin y migración. Es la solución más robusta a largo plazo, pero rompe el alcance acotado y obliga a migrar datos existentes; queda como evolución posible si el admin necesita garantizar la taxonomía. También se descarta `includes` sobre texto libre porque solaparía «Bandeja ovalada de cerámica» con `ceramica` y no resolvería nombres comerciales frente a binomiales.

### D3. Filtrado en `productsRepository.query`

`productsRepository.query` mantiene la carga de todos los productos y el filtro en memoria (dataset pequeño, ya existente); no requiere nuevos índices ni versión de IndexedDB. Después de verificar `status === 'publicado'`, aplica:

- Edad: `minAgeYears`/`maxAgeYears` inclusivos sobre `product.ageYears`.
- Altura: `minHeightCm`/`maxHeightCm` inclusivos sobre `product.heightCm`.
- Maceta: `potTypeOf(product.pot) === filters.potType`.
- Especies: `matchesSpeciesSlugs(product.species, filters.speciesSlugs)` cuando hay slugs seleccionados.

Todas las condiciones existentes (categoría, rango de precio, dificultad, stock, texto `q`) se conservan y combinan con AND. El orden se aplica después del filtrado con `sortProducts`, y la paginación de `CatalogPage` opera sobre el resultado ya filtrado. No se modifica `matchesText` ni la sensibilidad a tildes de `q` (fuera de alcance).

Alternativa descartada: resolver maceta/especies con índices de IndexedDB; no aporta con 30 productos y las clasificaciones son derivadas de texto libre, por lo que un índice requeriría mantener campos denormalizados.

### D4. Controles en el panel avanzado del catálogo

`CatalogFilters` incorpora dentro de `#catalog-advanced-panel` un bloque de filtros avanzados reutilizando las clases y el markup del hero y del catálogo, sin nueva librería ni CSS de diseño:

- **Edad y maceta**: selects nativos en `.bonsai-select-wrap > select.bonsai-select` (ya estilados dentro de `.wd-search-form`) con `AGE_OPTIONS` y `POT_OPTIONS`.
- **Altura**: reutiliza `.bonsai-range` con dos inputs range superpuestos y el mismo patrón de `CatalogFilters` para precio. `CatalogPage` calcula `heightBounds` con un helper `catalogHeightBounds(products)` (mínimo redondeado hacia abajo y máximo hacia arriba a múltiplos de 10, con fallback `20–60`; con el seed da `20–60`). Los valores nulos se muestran en los extremos; mover un pulgar fija `heightMin`/`heightMax` solo si se separa del extremo y mantiene `min <= max` como en el hero; llevar un pulgar al extremo borra el parámetro correspondiente.
- **Especies**: checkboxes `tf-checkbox style-1` agrupados con las mismas clases de amenities del hero, controlados por `query.species`; marcar o desmarcar aplica el patch con la lista resultante.

El estado `advancedOpen` se inicializa con `hasAdvancedCatalogFilters(query)` para que un enlace proveniente del hero (o compartido) abra el panel y muestre los controles aplicados y el botón `Limpiar filtros`. El usuario puede cerrarlo; el clic fuera y `Escape` conservan el comportamiento actual. `handleClear` lo vuelve a cerrar. La búsqueda, categoría, dificultad, precio, disponibilidad y `Limpiar filtros` existentes permanecen en su lugar.

Se actualiza el mensaje del estado vacío para mencionar también altura, edad, maceta y especies, manteniendo el título «No encontramos bonsáis con esos filtros» y el botón `Limpiar filtros`. Si en 360 px el bloque de especies excede el ancho del panel, se agrega solo el ajuste aditivo mínimo necesario con prefijo `.bonsai-*` en `src/styles/native.css`; no se alteran clases del template.

Alternativa descartada: mostrar chips de filtros activos fuera del panel. Añade UI y CSS no presentes en el template; con la autoapertura y los controles visibles se cubre la necesidad de transparencia sin salir del espejo visual.

### D5. Persistencia, subfiltros y regresiones

- Cambiar pestaña de categoría usa `categoryHref`, que copia todos los `searchParams`: los filtros avanzados se conservan y se agrega/actualiza `category`.
- Cambiar orden (`changeSort`) conserva los filtros y borra `page`; cambiar cualquier filtro avanzado también borra `page` mediante `updateQuery`.
- Recargar una URL con filtros avanzados vuelve a parsear, aplicar y mostrar controles; `Limpiar filtros` deja solo `sort` válido y resultados completos.
- La consulta sigue excluyendo borradores y archivados antes de aplicar cualquier filtro nuevo; las combinaciones con `q`, categoría, precio, dificultad y stock se verifican en pruebas de integración.
- No se requieren cambios en `StoreContext`, repositorios de escritura ni componentes de detalle.

## Risks / Trade-offs

- **[Maceta basada en texto libre]** Un texto de maceta que no empiece por Cerámica/Óvalo/Rectangular/Maceta/Bandeja no coincidirá con ningún `pot` → documentar la regla de primera palabra en la spec y centralizar el clasificador; si el admin requiere taxonomía estricta, proponer un cambio futuro de campo estructurado.
- **[Especies limitadas a la tabla explícita]** Un producto nuevo con una especie botánica fuera de los 19 slugs del hero no aparecerá al filtrar por especie → mantener la tabla en un único módulo y cubrir los 19 slugs del seed con pruebas; ampliarla junto con la lista de opciones del hero cuando se agreguen especies.
- **[Variantes de Ficus]** `ficus-variegado` y `ficus-microcarpa` comparten género y epíteto → reglas explícitas por token `variegata` y casos de prueba con los tres Ficus del seed.
- **[Límites de altura fuera del rango de productos]** Un valor de URL fuera de `heightBounds` se muestra recortado en el slider pero la consulta usa el valor parseado → el conjunto resultante es equivalente porque los bounds cubren todos los productos; se prueban rangos válidos, límites inclusivos y valores negativos/inválidos.
- **[Panel avanzado más largo en móvil]** Se agregan 19 checkboxes de especies al panel → reutilizar el layout del hero y verificar 360/768/1440 sin scroll horizontal ni desbordes; añadir solo CSS aditivo mínimo si hace falta.
- **[Regresiones en filtros existentes]** Cambios en el parser y en `updateQuery` podrían afectar categoría, precio, dificultad, stock, orden o paginación → ejecutar la suite Playwright existente del catálogo (51 controles) además de los casos nuevos y el build/typecheck.

## Migration Plan

No hay migración de datos ni de esquema: el seed, IndexedDB, el admin y los assets quedan iguales. El cambio es solo de código de lectura/consulta y UI. Un rollback es seguro porque las URLs con los nuevos parámetros volverían a ignorarse sin afectar datos persistidos.

## Open Questions

Ninguna.
