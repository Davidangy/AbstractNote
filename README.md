# AbstractNote

**AbstractNote** es una aplicación de notas con estética de **estudio editorial** para pensar con claridad, dibujar bocetos rápidos, conectar ideas en constelación y almacenar tus notas como archivos `.md` reales en disco.

## Características principales

- **Tres atmósferas visuales**: *Papel Atelier* (claro cálido), *Tinta Obsidiana* (oscuro editorial) y *Plano Blueprint* (mesa arquitectónica).
- **Portadas abstractas generativas**: Composiciones vectoriales determinísticas (*Bauhaus*, *Topografía*, *Constelación*, *Monolito*) con 6 tintas de acento.
- **Tres vistas de trabajo**:
  - **Estudio**: barra lateral, lista de notas colapsable (`Ctrl+Shift+L`), editor Markdown con vista dividida y **Modo Enfoque Zen** (`Ctrl+Shift+F`).
  - **Galería (Mesa de Fichas)**: cuadrícula táctil de tarjetas con portadas abstractas y progreso de tareas.
  - **Constelación**: grafo interactivo de conexiones `[[nota]]` y afinidad por `#etiquetas`.
- **Almacenamiento local en archivos `.md` reales**: Al ejecutar `npm run dev`, el middleware integrado sincroniza tus notas con frontmatter YAML en `./vault/notes/*.md` y tus bocetos en `./vault/assets/*.png` (con respaldo automático en `localStorage`).
- **Lienzo de bocetos embebido (SketchPad)**: Dibuja a mano alzada con pluma, resaltador, borrador, papel de puntos o cuadrícula e inserta el boceto directamente en la nota.
- **Historial de versiones (Snapshots)**: Guarda versiones manuales o automáticas y restaura cualquier punto anterior desde el panel **Inspector → Historial**.
- **Biblioteca de plantillas reutilizables**: Incluye plantillas de *Reunión*, *Lectura*, *RFC*, *Revisión Semanal* y *Zettelkasten*, además de permitir guardar cualquier nota propia como plantilla.
- **Productividad integrada**: Paleta global (`Ctrl+K`), comandos `/`, autocompletado `[[`, checklists interactivas, Nota de Hoy y temporizador Pomodoro.

## Inicio rápido

```bash
npm install
npm run dev
```

Abre `http://localhost:5173/` en tu navegador.

## Scripts

- `npm run dev` — Inicia el servidor local de desarrollo junto con el Vault Markdown en `./vault/`.
- `npm run build` — Verifica tipos con TypeScript y genera el bundle de producción en `dist/`.
- `npm run preview` — Previsualiza el build de producción.
