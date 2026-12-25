# Case Desk: plan y modelo de datos

Aprobado por Patrick el 25 de diciembre de 2026, con cambios en D, E y F. Lo construido hasta hoy es una demo de un solo archivo; las secciones 3 y 4 describen el sistema real, que espera al primer pago de Rafi.

## 1. Decisiones

| # | Problema | Decisión |
|---|---|---|
| A | **"Cumple los criterios" no está definido.** De eso dependen el bono y la meta de 70%. | Cumple si se pudo ofrecer: sin ningún bloqueo de la regla 30 y con 2 estrellas o más. Si Rafi no está de acuerdo, abre una disputa. |
| B | **Una disputa tuya no puede ganar nada.** Los tres resultados de la regla 27 favorecen a Rafi o dejan todo igual. | Agregar un cuarto: "Excepción a favor del proveedor" (cobrar el bono, contar el caso o anular un drop). |
| C | **El retainer revela el nombre antes de tiempo.** Con 4 estrellas o más se firma antes de que Rafi acepte, pero la regla 36 oculta nombre y teléfono hasta entonces. | Antes de aceptar, Rafi ve "Signed retainer on file" sin poder abrirlo. Si declina, pierde el acceso. |
| D | El retainer puede decir "Conexión Legal". | **Las firmas pueden ver ese nombre sin problema.** Siguen entrando con la marca Orange Nebula. Esto reemplaza la prohibición del prompt. |
| E | Firmado sin retainer. | **Aceptado significa que Rafi acepta que se firme. La firma es un paso interno.** El retainer pendiente solo lo ve Conexión Legal y no detiene el bono, que se factura al estar aceptado y firmado. |
| F | Drops después de la hora 240. | **Se puede droppear, pero ya no se acredita.** Aplica a Rafi y a las firmas. El caso sigue contando para la meta. Esto reemplaza el bloqueo de las reglas 16 y 17. |

## 2. Otros huecos, con lo que haré si no dices otra cosa

**Relojes**
- El horario incluye las 9:00:00 y excluye las 19:00:00. Ofrecido a las 18:59 vence a las 19:59; a las 19:00, a las 11:00 del día siguiente.
- Cada extensión se suma al límite vigente, una por una. Da igual usarlas juntas o separadas.
- El "tiempo original" para cambiar de aceptado a declinado no incluye extensiones ni revisión.
- La revisión usa el calendario (5 o 7 días) que corresponda al empezar, aunque el caso se firme después.
- Si el proveedor nunca contesta, el caso queda detenido sin límite. Dirección verá una alerta; nada se cierra solo.

**Dinero y meta**
- "Ya facturado" significa invoice enviado, no borrador.
- Un caso acreditado no se vuelve a cobrar, aunque se recupere.
- La meta cuenta cada caso una vez: en el mes en que se firmó, o en el que se declinó si nunca se firmó.
- El 10% de extensiones se redondea hacia abajo.
- Una disputa sin respuesta retiene el bono sin límite. Avisará a los dos lados.
- Alex no ve la alerta de costo, pero con el gasto y los firmados podría calcular el costo por estado. Lo que sí le oculto es la cotización.

**Casos y privacidad**
- Los bloqueos de la regla 30 no se saltan subiendo estrellas. Solo cambian si se corrige el dato.
- Con un caso firmado y declinado, el texto "no aceptado" no aparece mientras lo ofreces a otro abogado.
- Hay estados con dos zonas horarias, como Texas y Florida. Guardo la zona por caso y propongo una según el estado.
- El nombre también puede colarse en notas y fotos. Pondré un aviso al enviar, pero el sistema no puede garantizarlo.
- El drop de una firma solo lo ven Rafi, su equipo y esa firma. Tú tampoco lo ves, ni sus mensajes.
- Si una firma droppea en la hora 239, Rafi casi no tiene tiempo de reportar el suyo con crédito.
- El agente solo ve los casos que capturó.

**Fernanda:** las lesiones no bajan estrellas, aunque "Injuries too minor" es motivo para declinar. Convendría preguntárselo en el cuestionario.

## 3. Modelo de datos

Cada registro pertenece a una organización y a un programa.

| Grupo | Qué guarda |
|---|---|
| **Quién** | Organizaciones (proveedor, comprador, firma) con marca y dominio; programas; personas; permisos por persona, organización y programa |
| **Reglas** | Versiones por programa con fecha de vigencia; cotización por estado; casos contratados por mes |
| **Caso** | Accidente, lesión, tratamiento, seguro, evidencia. Nombre y teléfono en una tabla aparte. Estrellas sugeridas, finales y razón |
| **Relojes** | Oferta, límite, tiempo restante, de quién es la pelota, preguntas y respuestas, extensiones |
| **Decisiones** | Cada aceptación, declinación y cambio, con motivo y si fue automática |
| **Firma** | Etapas, citas, uno o más retainers (qué documento y con quién), fotos |
| **Firmas compradoras** | Asignaciones y mensajes de cada asignación |
| **Excepciones** | Drops, retiros, disputas, ofertas a otro abogado (interno) |
| **Dinero** | Bonos (máximo uno por caso), créditos (máximo uno por bono), invoices y sus líneas |
| **Publicidad** | Campañas, gasto por día, sugerencias de filtros, reportes mensuales congelados al enviarse |
| **Comunicación** | Plantillas, bandeja de prueba, consentimiento, bajas, respuestas |
| **Historial** | Solo se agrega, nunca se edita. Cada línea dice quién puede verla |

**Tres decisiones de seguridad**
1. Rafi y las firmas nunca leen las tablas completas. Reciben una versión recortada que sale así de la base de datos. Ocultar algo en pantalla no basta.
2. Toda acción pasa por una función del servidor que revisa permiso, límite y estado, y guarda el historial en el mismo paso.
3. La base de datos misma impide cobrar o acreditar dos veces, aunque dos personas hagan clic a la vez.

## 4. Tecnología

De acuerdo con Next.js, TypeScript y Supabase. No veo una opción claramente mejor. La tarea de vencimientos corre cada minuto dentro de la base de datos.

- **Ahora:** una demo en un solo archivo, sin cuentas, pagos ni internet. No se gasta nada hasta que Rafi pague la primera cuota mensual. Las reglas viven en `src/engine.js`, separadas de las pantallas, para reutilizarlas en el servidor.
- **Operación real:** el plan gratis de Supabase puede pausar un proyecto con poca actividad en 7 días. Pausado, los relojes no corren. Hará falta un plan de pago, con el OK de Rafi.
- **Vercel:** sus términos limitan el plan gratis a uso personal o no comercial. Para publicar esto, cuenta con un plan de pago u otro proveedor.
- **Demo:** otra base de datos, con otras claves. El botón de reinicio y el selector de persona no existen fuera de ella.

## 5. Orden de construcción

Tus nueve partes, en tu orden, con dos ajustes:
- El historial y la bandeja de prueba de correos entran desde las partes 1 y 2, porque todo lo demás los usa.
- Los datos de muestra crecen en cada parte. La parte 9 agrega el mes completo, el reinicio y el selector.

Cada parte cierra con sus pruebas obligatorias en verde.

## 6. Pendiente, sin suponer

- **Del prototipo:** motivos de Needs review, borradores de textos, cotizaciones, cuota mensual, casos contratados, estados y diseño de pantallas.
- **De tu lista:** pesos de estrellas, OK de Rafi (60 minutos contra 48 horas), drops de firmas, a nombre de quién va el retainer, dominios y correos.
- **Para un abogado, antes de operar con datos reales:** cobrar por caso firmado, firmar antes de que un abogado acepte, los mensajes de texto y el manejo de datos médicos. No soy abogado y las reglas cambian por estado; no afirmo que haya un problema, solo que hay que verificarlo.
