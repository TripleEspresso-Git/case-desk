# Case Desk

Demo del sistema que controla la relación entre Conexión Legal y Orange Nebula. Solo datos de muestra.

**Para usarla:** abre `dist/case-desk-demo.html` en el navegador. No necesita internet ni cuenta. Lo que hagas se guarda en ese navegador.

| Archivo | Qué es |
|---|---|
| `dist/case-desk-demo.html` | La demo, lista para abrir |
| `src/engine.js` | Reglas, permisos, relojes y dinero |
| `src/seed.js` | El mes de muestra |
| `src/app.js`, `style.css`, `index.html` | Pantallas |
| `test/` | Pruebas de reglas y de pantallas |
| `PLAN.md` | Decisiones y plan del sistema real |
| `GO-LIVE-ZOHO.md` | Mapa de Zoho y correos para el go live |
| `reference/` | Prompt y prototipo originales |

```bash
npm run build
npm test
npm run test:screens
```

La prueba de pantallas necesita Playwright con Chromium.

**Lo que la demo no hace:** no tiene login, servidor, correos ni mensajes reales. Los permisos los aplica el motor dentro de la página, así que no protegen datos reales. Con la página cerrada, los vencimientos se aplican al volver a abrirla, con la hora correcta.
