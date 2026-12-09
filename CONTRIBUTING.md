# Cómo trabajamos

Resumen de la sección 8 de `REQUERIMIENTOS.md`.

1. Toma un issue del tablero (GitHub Projects). El título lleva el ID, por ejemplo `RF-19 Tabla de flota`
2. Crea tu rama desde `main` actualizado

   ```bash
   git switch main && git pull
   git switch -c feat/RF-19-tabla-flota
   ```

3. Commits pequeños con Conventional Commits y el ID: `feat(frontend): tabla de flota (RF-19)`
4. Antes de abrir el PR: `npm run lint` y, en backend, `npm test`
5. Abre el PR contra `main`. Otra persona lo revisa antes del merge
6. Haz merge seguido y en pedazos chicos. No esperes al final

Tipos de commit: `feat`, `fix`, `docs`, `test`, `refactor`, `style`, `chore`.

Antes de escribir código revisa la sección 7 de `REQUERIMIENTOS.md`, sobre todo "No te repitas".
