# VAR e IA: fuera de juego semiautomático (demo)
Demo corta para Code & Tell. React + Vite + TypeScript.

## Correr
    pnpm install
    pnpm dev

## Qué muestra
- `src/offside.ts`: la regla pura (penúltimo defensor, balón y mitad de cancha).
- `src/App.tsx`: cancha interactiva; arrastra jugadores y balón y la decisión se recalcula.

## Guion (5–8 min)
1. (1 min) Qué es el VAR: personas + tecnología. La IA no decide sola: es "semiautomático".
2. (1.5 min) Pipeline: 12 cámaras, 29 puntos del cuerpo, 50 veces por segundo, sensor en el balón, línea 3D.
3. (1 min) Mostrar `offside.ts`: la regla en pocas líneas.
4. (2.5 min) Demo: mover un delantero y mostrar cómo cambia de EN JUEGO a FUERA DE JUEGO con los centímetros.
5. (1 min) Límites: depende de detectar bien el momento del pase; el árbitro confirma. Cierre.
