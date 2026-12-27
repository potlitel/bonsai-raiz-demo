# Spec Delta

## ADDED Requirements

### Requirement: Filtros avanzados de edad y altura en el catálogo

La ruta `/catalogo` SHALL interpretar los parámetros `age` (`6-9`, `10-14`, `15+`), `heightMin` y `heightMax` (cm) y aplicarlos como rangos inclusivos sobre `Product.ageYears` y `Product.heightCm`. Los parámetros ausentes o con valores inválidos o negativos SHALL ignorarse y estos filtros SHALL combinarse entre sí y con los existentes mediante AND, conservando solo productos publicados.

#### Scenario: Bandas de edad inclusivas

- **WHEN** se abre `/catalogo?age=6-9`, `/catalogo?age=10-14` o `/catalogo?age=15%2B` con el seed
- **THEN** se muestran respectivamente 13, 12 y 5 productos
- **AND** `6-9` incluye edades 6 y 9 y excluye 10; `10-14` incluye 10 y 14 y excluye 15; `15+` incluye 15 y superiores y excluye 14
- **AND** la grilla, el contador y la paginación reflejan el subconjunto filtrado

#### Scenario: Rango de altura inclusivo

- **WHEN** se abre `/catalogo?heightMin=20&heightMax=25`, `/catalogo?heightMin=40&heightMax=50` o `/catalogo?heightMin=46&heightMax=46`
- **THEN** se muestran respectivamente 6, 9 y 1 producto (Olivo)
- **AND** los productos en los bordes de `heightMin` y `heightMax` quedan incluidos

#### Scenario: Combinación con filtros existentes y valores inválidos

- **WHEN** se abre `/catalogo?age=10-14&category=exterior` o `/catalogo?heightMin=30&heightMax=36&category=interior`
- **THEN** se muestran respectivamente 3 y 5 productos que cumplen todos los criterios
- **AND** si la URL trae `age=99`, `heightMin=-5` o `heightMax=abc`, esos valores se ignoran sin romper la consulta ni la UI

### Requirement: Filtro avanzado de maceta por tipo

El parámetro `pot` SHALL aceptar `ceramica`, `ovalo`, `rectangular`, `maceta` o `bandeja` y filtrar productos cuyo `Product.pot` comience, sin distinguir tildes ni mayúsculas, por el tipo correspondiente (`Cerámica`, `Óvalo`, `Rectangular`, `Maceta` o `Bandeja`). Solo la primera palabra SHALL definir el tipo y los valores desconocidos SHALL ignorarse.

#### Scenario: Conteos por tipo de maceta

- **WHEN** se abre `/catalogo?pot=ceramica`, `?pot=ovalo`, `?pot=rectangular`, `?pot=maceta` o `?pot=bandeja` con el seed
- **THEN** se muestran respectivamente 4, 4, 4, 12 y 6 productos
- **AND** `pot=ovalo` incluye las macetas escritas con tilde («Óvalo esmaltado crema») y `pot=maceta` agrupa las macetas redondas, nanban y altas

#### Scenario: La primera palabra define el tipo

- **WHEN** se abre `/catalogo?pot=bandeja` y `/catalogo?pot=ceramica`
- **THEN** «Bandeja ovalada de cerámica» aparece solo en `pot=bandeja` y no en `pot=ceramica`
- **AND** `pot=ceramica` muestra las cerámicas cuyo texto comienza por «Cerámica»

#### Scenario: Combinación y valor desconocido

- **WHEN** se abre `/catalogo?pot=ceramica&age=6-9`
- **THEN** se muestran 2 productos (Schefflera y Crassula Ovata)
- **AND** un `pot` no reconocido como `plastico` se ignora y devuelve el catálogo completo de 30 publicados

### Requirement: Filtro avanzado de especies multiselección

El parámetro `species` SHALL aceptar uno o varios slugs canónicos del hero (`ficus-retusa`, `ficus-variegado`, `ficus-microcarpa`, `carmona`, `schefflera`, `murraya`, `crassula`, `olmo`, `arce`, `olivo`, `pino`, `azalea`, `haya`, `enebro`, `serissa`, `cotoneaster`, `glicina`, `zelkova`, `abedul`), separados por comas o repetidos, y filtrar por OR entre ellos según el nombre botánico de `Product.species`. Los valores desconocidos SHALL ignorarse.

#### Scenario: Un slug se mapea a su especie botánica

- **WHEN** se abre `/catalogo?species=carmona`, `?species=olivo` o `?species=olmo`
- **THEN** se muestran respectivamente 2, 2 y 4 productos
- **AND** los productos coinciden por `Product.species` aunque su nombre comercial no contenga el slug (`Ehretia microphylla` para `carmona`, `Olea europaea` para `olivo` y `Ulmus parvifolia` para `olmo`)

#### Scenario: Variantes de Ficus diferenciadas

- **WHEN** se abre `/catalogo?species=ficus-retusa`, `?species=ficus-variegado` o `?species=ficus-microcarpa`
- **THEN** cada uno devuelve 1 producto: Ficus Retusa, Ficus Variegado (`Ficus microcarpa 'Variegata'`) y Ficus en Cascada (`Ficus microcarpa`) respectivamente

#### Scenario: Selección múltiple con OR y combinación con AND

- **WHEN** se abre `/catalogo?species=ficus-retusa,olivo` o `/catalogo?species=ficus-retusa&species=olivo`
- **THEN** se muestran los 3 productos de ambas especies (OR)
- **AND** al abrir `/catalogo?species=olivo&age=15%2B` se muestra solo Olivo, aplicando AND con la edad

#### Scenario: Cobertura del catálogo y slugs inválidos

- **WHEN** se abre `/catalogo?species=<los 19 slugs canónicos>` con el seed
- **THEN** se muestran los 30 productos publicados
- **AND** `species=desconocida` o `species=olivo,desconocida` ignoran el slug inválido sin errores y este último devuelve los 2 productos de olivo

### Requirement: Controles y limpieza de filtros avanzados en el catálogo

El panel `Filtros` de `/catalogo` SHALL ofrecer controles para edad, maceta, especies y rango de altura sincronizados con la URL y SHALL mostrarse expandido al abrir una URL con filtros avanzados activos. Los cambios SHALL reflejarse en la URL y reiniciar la paginación; `Limpiar filtros` SHALL eliminar también estos parámetros conservando solo el orden válido, y el estado vacío SHALL ofrecer la misma limpieza.

#### Scenario: Enlace profundo con filtros avanzados

- **WHEN** se abre `/catalogo?age=6-9&pot=ceramica&species=crassula&heightMin=25&heightMax=35`
- **THEN** el panel avanzado aparece expandido y sus controles reflejan edad `6-9`, maceta `Cerámica`, especie Crassula marcada y altura 25–35 cm
- **AND** se muestra 1 producto (Crassula Ovata) y el botón `Limpiar filtros` queda habilitado

#### Scenario: Edición de controles y paginación

- **WHEN** el visitante cambia edad, maceta o especies en los controles, o mueve el rango de altura, desde una URL con `page=2`
- **THEN** la URL actualiza el parámetro correspondiente (`age`, `pot`, `species`, `heightMin`, `heightMax`), elimina `page` y muestra los resultados filtrados
- **AND** al recargar la URL los controles y resultados se mantienen
- **AND** al marcar o desmarcar una especie el parámetro `species` se serializa con los slugs seleccionados separados por comas o se elimina si no queda ninguno

#### Scenario: Limpiar filtros conserva el orden

- **WHEN** el visitante pulsa `Limpiar filtros` con `/catalogo?age=6-9&pot=ceramica&species=olivo&heightMin=20&heightMax=25&sort=precio-asc`
- **THEN** desaparecen `age`, `pot`, `species`, `heightMin`, `heightMax` y `page` de la URL y los controles vuelven a su estado inicial
- **AND** se conserva `sort=precio-asc`, se muestran los 30 productos ordenados por precio ascendente y el botón de limpieza queda deshabilitado

#### Scenario: Estado vacío y parámetros inválidos

- **WHEN** se abre `/catalogo?age=6-9&pot=ceramica&species=olivo`
- **THEN** se muestra el estado vacío con `Limpiar filtros` y al pulsarlo se restauran los 30 productos
- **AND** si la URL trae solo valores inválidos (`age=invalida&pot=invalida&heightMin=-1&heightMax=abc&species=invalida`), el catálogo muestra 30 productos con el panel cerrado y sin errores en consola
