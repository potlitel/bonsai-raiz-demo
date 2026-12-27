# Proposal

## Why

El buscador del hero del Home ofrece filtros avanzados de edad, altura, maceta y especies, pero `/catalogo` solo interpreta categoría, precio, dificultad, disponibilidad, texto, orden y página. La URL conserva `age`, `heightMin`, `heightMax`, `pot` y `species`, aunque los resultados no cambian: por ejemplo, `age=15%2B` sigue mostrando los 30 bonsáis en lugar de 5 y `heightMin=20&heightMax=25` devuelve 30 en lugar de 6. El hero queda como una puerta de entrada engañosa al catálogo.

## What Changes

- Interpretar en `/catalogo` los parámetros avanzados `age` (`6-9`, `10-14`, `15+`), `heightMin`/`heightMax` (cm), `pot` (`ceramica`, `ovalo`, `rectangular`, `maceta`, `bandeja`) y `species` (lista separada por comas), con validación, canonicalización y sincronización con la URL.
- Aplicar los filtros en la consulta pública de productos combinándolos con AND entre dimensiones y OR entre especies seleccionadas, siempre sobre productos `publicado` y conservando orden, búsqueda, paginación y estados existentes.
- Clasificar la maceta por el tipo inicial de `Product.pot` (`Cerámica`, `Óvalo`, `Rectangular`, `Maceta`, `Bandeja`) y mapear cada slug de especie del hero a su nombre botánico en `Product.species`, de forma explícita e insensible a tildes y mayúsculas, sin tocar el seed ni el esquema.
- Exponer los filtros avanzados en el panel `Filtros` del catálogo (edad, maceta, especies y rango de altura) reutilizando los estilos del template; el panel se abre automáticamente cuando la URL trae filtros avanzados activos para que sean visibles y editables.
- Incluir los nuevos filtros en el botón `Limpiar filtros`, en `hasActiveCatalogFilters`, en el estado vacío y en el reinicio de página; conservar orden y parámetros al cambiar de pestaña o de página.
- Compartir las opciones de edad, maceta y especies entre el hero y el catálogo para que no divergan.
- **Fuera de alcance**: cambios al seed, esquema de IndexedDB o formularios de administración; normalización de tildes en la búsqueda `q`; rediseño visual del hero o del catálogo; cambios en `home-animations-parity` o `checkout-account-admin`.

## Capabilities

### New Capabilities

- Ninguna.

### Modified Capabilities

- `catalog-browsing`: se amplían los filtros combinables sincronizados con la URL con edad, altura, maceta y especies, sus controles en el panel avanzado y su integración con limpieza y estado vacío.

## Impact

- `src/types.ts`: nuevos campos tipados en `ProductQueryFilters`.
- `src/lib/catalog.ts` y nuevo `src/lib/productAttributes.ts`: constantes de opciones compartidas, parseo de URL, filtros, clasificación de maceta y mapeo de especies.
- `src/db/repositories.ts`: filtrado de `productsRepository.query` por edad, altura, tipo de maceta y especies.
- `src/pages/CatalogPage.tsx` y `src/components/CatalogFilters.tsx`: estado/URL, controles avanzados, autoapertura, limpieza y límites de altura.
- `src/components/home/SearchForm.tsx`: reutiliza las opciones compartidas sin cambiar los parámetros que envía.
- Sin dependencias nuevas, sin cambios en `public/theme/` ni en el esquema de datos.
