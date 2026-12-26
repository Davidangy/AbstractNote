import { Note, Notebook } from '../types/note';

const now = Date.now();
const hour = 3600 * 1000;
const day = 24 * hour;

export const SEED_NOTEBOOKS: Notebook[] = [
  {
    id: 'nb-atelier',
    name: 'Estudio & Manifiesto',
    accent: 'terracotta',
    createdAt: now - 14 * day,
  },
  {
    id: 'nb-design',
    name: 'Diseño & Arquitectura',
    accent: 'cobalt',
    createdAt: now - 12 * day,
  },
  {
    id: 'nb-journal',
    name: 'Diario & Reflexiones',
    accent: 'sage',
    createdAt: now - 10 * day,
  },
  {
    id: 'nb-projects',
    name: 'Proyectos Activos',
    accent: 'ochre',
    createdAt: now - 8 * day,
  },
];

export const SEED_NOTES: Note[] = [
  {
    id: 'note-welcome',
    title: 'Manifiesto de AbstractNote',
    subtitle: 'Un estudio sereno para pensar con claridad, conectar ideas y diseñar conocimiento.',
    notebookId: 'nb-atelier',
    tags: ['manifiesto', 'flujo', 'editorial'],
    accent: 'terracotta',
    coverStyle: 'bauhaus',
    coverSeed: 42,
    icon: '✦',
    pinned: true,
    favorite: true,
    trashed: false,
    createdAt: now - 5 * day,
    updatedAt: now - 18 * 60 * 1000,
    content: `> [!idea] Filosofía del Estudio
> Las mejores ideas rara vez nacen en listas infinitas. Nacen en espacios con textura, calma tipográfica y conexiones visibles.

Bienvenido a **AbstractNote**. Cada documento aquí funciona como una ficha de estudio: puedes escribir con fluidez en Markdown, generar portadas geométricas únicas y tejer una constelación viva de conocimiento.

## Qué puedes explorar ahora mismo

- [x] Probar los tres ambientes visuales: **Papel Atelier**, **Tinta Obsidiana** y **Plano Blueprint**
- [x] Usar enlaces bidireccionales como [[Sistema de Diseño Editorial]] o [[Arquitectura del Pensamiento]]
- [ ] Escribir \`/\` en una línea nueva para abrir el menú de comandos rápidos
- [ ] Cambiar a la vista **Galería** o **Constelación** en la barra superior
- [ ] Abrir la paleta global con \`Ctrl + K\` para saltar entre cualquier nota

## Conexiones vivas

Cuando enlazas dos notas mediante corchetes dobles —por ejemplo [[Rituales de Enfoque Profundo]] y [[Cuaderno de Tipografía y Ritmo]]— el panel lateral de **Inspector** registra automáticamente las *menciones entrantes* y el mapa de **Constelación** dibuja los vínculos entre ellas.

> "La claridad no es la ausencia de complejidad, sino la arquitectura visible que la vuelve habitable."

## Atajos esenciales

| Acción | Atajo |
| --- | --- |
| Paleta de comandos | \`Ctrl + K\` |
| Nueva nota rápida | \`Alt + N\` |
| Modo Enfoque Zen | \`Ctrl + Shift + F\` |
| Insertar bloque | Escribe \`/\` en el editor |
| Enlazar otra nota | Escribe \`[[\` en el editor |
`,
  },
  {
    id: 'note-design-system',
    title: 'Sistema de Diseño Editorial',
    subtitle: 'Principios de papel, tinta, ritmo vertical y micro-interacciones táctiles.',
    notebookId: 'nb-design',
    tags: ['diseño', 'tipografía', 'editorial'],
    accent: 'cobalt',
    coverStyle: 'monolith',
    coverSeed: 108,
    icon: '📐',
    pinned: true,
    favorite: true,
    trashed: false,
    createdAt: now - 4 * day,
    updatedAt: now - 2 * hour,
    content: `Una interfaz para escribir debe desaparecer cuando las ideas fluyen y ofrecer herramientas exactas en el instante en que se necesitan. Este documento conecta directamente con [[Manifiesto de AbstractNote]] y [[Cuaderno de Tipografía y Ritmo]].

## Jerarquía de superficies

1. **Mesa de trabajo**: tono base cálido y contenido que enmarca la lectura sin competir por atención.
2. **Hoja de papel**: superficie principal con contraste suave (evitando blancos agresivos o negros absolutos).
3. **Acentos de tinta**: terracota, salvia, cobalto, ocre y ciruela inspirados en tintas de pluma fuente.

> [!note] Regla de la medida óptima
> El ancho ideal de lectura ronda entre **64 y 72 caracteres por línea**. Por encima de eso, el ojo pierde el retorno al cambiar de renglón.

## Ejemplo de tokens CSS

\`\`\`css
:root {
  --paper-cotton: #FBF9F4;
  --ink-espresso: #1C1917;
  --ink-terracotta: #C84B31;
  --measure-reading: 68ch;
}
\`\`\`

## Lista de verificación visual

- [x] Separación clara entre navegación, índice y lienzo
- [x] Portadas generativas determinísticas por semilla
- [ ] Revisar contraste en tema Blueprint bajo luz ambiental baja
`,
  },
  {
    id: 'note-thought-architecture',
    title: 'Arquitectura del Pensamiento',
    subtitle: 'Notas atómicas, método Zettelkasten y síntesis creativa.',
    notebookId: 'nb-atelier',
    tags: ['conocimiento', 'flujo', 'ideas'],
    accent: 'plum',
    coverStyle: 'constellation',
    coverSeed: 77,
    icon: '🧠',
    pinned: false,
    favorite: true,
    trashed: false,
    createdAt: now - 3 * day,
    updatedAt: now - 5 * hour,
    content: `Capturar información es fácil; transformarla en criterio propio requiere **fricción fértil**. En lugar de archivar citas muertas, cada nota debería responder a una pregunta concreta.

## Las tres capas de una buena nota

### 1. Captura cruda
Anotaciones rápidas durante el día, lecturas o caminatas. Ver [[Rituales de Enfoque Profundo]] para mantener la mente despejada.

### 2. Destilación editorial
Reescribir con palabras propias. Si no puedes resumir una idea en tres líneas claras, todavía no la has comprendido del todo.

### 3. Síntesis en red
Conectar el concepto nuevo con notas previas como [[Manifiesto de AbstractNote]] y [[Roadmap — Lanzamiento Estudio v1]].

> [!quote] Nota al margen
> Una nota aislada envejece; una nota conectada multiplica su valor cada vez que vuelves a ella.
`,
  },
  {
    id: 'note-focus-rituals',
    title: 'Rituales de Enfoque Profundo',
    subtitle: 'Bloques de 25 minutos, silencio visual y cierre de ciclos diarios.',
    notebookId: 'nb-journal',
    tags: ['enfoque', 'hábitos', 'diario'],
    accent: 'sage',
    coverStyle: 'topography',
    coverSeed: 215,
    icon: '🌿',
    pinned: false,
    favorite: false,
    trashed: false,
    createdAt: now - 2 * day,
    updatedAt: now - 9 * hour,
    content: `Trabajar en profundidad no depende únicamente de la fuerza de voluntad, sino de diseñar un entorno donde empezar sea liviano.

## Rutina de inicio (5 minutos)

- [x] Cerrar pestañas irrelevantes y activar el **Modo Enfoque**
- [x] Definir una sola meta verificable para el bloque actual
- [ ] Activar el temporizador Pomodoro en la barra superior
- [ ] Dejar 3 minutos al final para anotar el próximo paso

## Principio de continuidad

Hemingway solía detenerse a mitad de una frase cuando todavía sabía exactamente qué seguía. Al día siguiente, retomar el hilo era inmediato. Esta técnica complementa muy bien [[Arquitectura del Pensamiento]].

> [!tip] Consejo práctico
> Antes de cerrar tu sesión, escribe en una línea el primer micro-paso de mañana. Tu yo futuro te lo agradecerá.
`,
  },
  {
    id: 'note-typography',
    title: 'Cuaderno de Tipografía y Ritmo',
    subtitle: 'Cómo combinar serifas editoriales con sans geométricas y monoespaciadas.',
    notebookId: 'nb-design',
    tags: ['tipografía', 'diseño', 'inspiración'],
    accent: 'ochre',
    coverStyle: 'bauhaus',
    coverSeed: 319,
    icon: '✎',
    pinned: false,
    favorite: false,
    trashed: false,
    createdAt: now - 6 * day,
    updatedAt: now - 1 * day,
    content: `El trío tipográfico de este espacio sigue una regla clásica del diseño editorial moderno, documentada también en [[Sistema de Diseño Editorial]]:

- **Newsreader (Serif óptica)**: aporta voz literaria a títulos, citas y encabezados.
- **Plus Jakarta Sans**: ofrece legibilidad cristalina en controles, etiquetas y párrafos largos.
- **JetBrains Mono**: da precisión técnica a bloques de código, fechas y métricas.

## Proporciones armónicas

| Rol | Familia | Uso principal |
| --- | --- | --- |
| Display / Título | Newsreader | Encabezado de nota y citas |
| Cuerpo / UI | Plus Jakarta Sans | Redacción y navegación |
| Telemetría / Código | JetBrains Mono | Bloques de código y contadores |
`,
  },
  {
    id: 'note-roadmap',
    title: 'Roadmap — Lanzamiento Estudio v1',
    subtitle: 'Plan de iteración, detalles táctiles y entregables clave.',
    notebookId: 'nb-projects',
    tags: ['proyecto', 'roadmap', 'ideas'],
    accent: 'terracotta',
    coverStyle: 'topography',
    coverSeed: 901,
    icon: '🎯',
    pinned: false,
    favorite: false,
    trashed: false,
    createdAt: now - 1 * day,
    updatedAt: now - 45 * 60 * 1000,
    content: `Seguimiento de las piezas clave para nuestra primera versión de **AbstractNote**, alineado con [[Manifiesto de AbstractNote]] y [[Arquitectura del Pensamiento]].

## Entregables del ciclo actual

- [x] Arquitectura de tres temas (Atelier, Obsidiana y Blueprint)
- [x] Portadas abstractas generativas (Bauhaus, Topografía, Constelación, Monolito)
- [x] Editor Markdown con vista dividida, comandos \`/\` y autocompletado \`[[\`
- [x] Galería táctil de tarjetas y grafo interactivo de constelación
- [ ] Exportar selección de notas en formato Markdown y respaldo JSON
- [ ] Escribir la nota de diario de hoy usando el botón **Nota de Hoy**

## Notas de arquitectura

\`\`\`ts
interface KnowledgeEdge {
  sourceId: string;
  targetId: string;
  kind: 'wikilink' | 'shared-tag';
}
\`\`\`
`,
  },
];
