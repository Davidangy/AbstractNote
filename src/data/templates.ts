import { NoteTemplate } from '../types/note';

export const BUILTIN_TEMPLATES: NoteTemplate[] = [
  {
    id: 'tpl-meeting',
    name: 'Nota de Reunión',
    description: 'Agenda clara, decisiones tomadas y compromisos con responsables.',
    category: 'Trabajo',
    accent: 'cobalt',
    coverStyle: 'monolith',
    tags: ['reunión', 'acuerdos'],
    titleTemplate: 'Reunión — {{fecha}}',
    subtitleTemplate: 'Resumen ejecutivo, decisiones y próximos pasos.',
    builtin: true,
    content: `> [!note] Contexto de la sesión
> **Asistentes:** 
> **Objetivo principal:** 

## Agenda

1. Revisión de avances
2. Puntos de decisión
3. Bloqueos y riesgos

## Decisiones clave

- 

## Compromisos y acciones

- [ ] Definir entregable y responsable — *@persona*
- [ ] Compartir resumen con el equipo
- [ ] Agendar seguimiento
`,
  },
  {
    id: 'tpl-reading',
    name: 'Ficha de Lectura',
    description: 'Destila tesis, citas memorables y conexiones con tus notas.',
    category: 'Estudio',
    accent: 'ochre',
    coverStyle: 'bauhaus',
    tags: ['lectura', 'síntesis'],
    titleTemplate: 'Lectura — Título del libro o artículo',
    subtitleTemplate: 'Autor · Año · Ideas fundamentales y crítica personal.',
    builtin: true,
    content: `> [!quote] Cita más memorable
> «Escribe aquí la frase que mejor resume la obra.»

## Tesis central

¿Qué intenta demostrar el autor y por qué importa?

## Ideas clave

- **Idea 1:** 
- **Idea 2:** 
- **Idea 3:** 

## Conexiones con mi estudio

Relacionado con [[Arquitectura del Pensamiento]] y [[Manifiesto de AbstractNote]].

## Qué quiero aplicar

- [ ] 
`,
  },
  {
    id: 'tpl-rfc',
    name: 'Especificación / RFC',
    description: 'Documento técnico de diseño: problema, propuesta, trade-offs y plan.',
    category: 'Ingeniería',
    accent: 'terracotta',
    coverStyle: 'constellation',
    tags: ['arquitectura', 'rfc', 'proyecto'],
    titleTemplate: 'RFC — Nombre de la propuesta',
    subtitleTemplate: 'Estado: Borrador · Contexto, arquitectura y plan de entrega.',
    builtin: true,
    content: `> [!idea] Resumen de la propuesta
> Describe en dos líneas qué problema resolvemos y el enfoque elegido.

## Contexto y problema

¿Qué limitación actual motiva este cambio?

## Diseño propuesto

\`\`\`ts
// Esbozo de interfaz o arquitectura
interface Proposal {
  goal: string;
  impact: 'alto' | 'medio';
}
\`\`\`

## Alternativas evaluadas

| Opción | Ventajas | Desventajas |
| --- | --- | --- |
| Opción A (Elegida) | Simple y extensible | Requiere migración inicial |
| Opción B | Sin cambios en API | Mayor deuda técnica |

## Plan de implementación

- [ ] Validar diseño técnico
- [ ] Implementar prototipo funcional
- [ ] Pruebas y verificación visual
`,
  },
  {
    id: 'tpl-weekly',
    name: 'Revisión Semanal',
    description: 'Cierre reflexivo: logros, aprendizajes y foco para la semana entrante.',
    category: 'Diario',
    accent: 'sage',
    coverStyle: 'topography',
    tags: ['revisión', 'semanal', 'diario'],
    titleTemplate: 'Revisión Semanal — {{fecha}}',
    subtitleTemplate: 'Balance de energía, logros y brújula para los próximos 7 días.',
    builtin: true,
    content: `> [!tip] Pulso de la semana
> Una palabra que resume estos días: 

## 3 logros que celebro

1. 
2. 
3. 

## Qué aprendí o qué ajustaría

- 

## Foco para la próxima semana

- [ ] Prioridad 1 (la más importante)
- [ ] Prioridad 2
- [ ] Prioridad 3
`,
  },
  {
    id: 'tpl-zettel',
    name: 'Nota Zettelkasten',
    description: 'Idea atómica con pregunta guía, argumento propio y red de enlaces.',
    category: 'Conocimiento',
    accent: 'plum',
    coverStyle: 'constellation',
    tags: ['zettel', 'conocimiento'],
    titleTemplate: 'Concepto atómico',
    subtitleTemplate: 'Una sola idea clara expresada con palabras propias.',
    builtin: true,
    content: `> [!idea] Pregunta guía
> ¿Qué pregunta responde exactamente esta nota?

## Desarrollo con palabras propias

Explica la idea como si se la contaras a un colega en un párrafo limpio y directo.

## Evidencia o ejemplo concreto

- 

## Red de conexiones

- Conecta con: [[Arquitectura del Pensamiento]]
- Contrasta con: 
`,
  },
];
