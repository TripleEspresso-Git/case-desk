# Prompt para Claude Code: Case Desk, versión 2

25 de diciembre de 2026. Reemplaza por completo la versión del 24 de diciembre.

Copia todo este texto en Claude Code. Adjunta también `case-desk-prototipo.html`.

---

Vas a construir **Case Desk**, una aplicación web que controla la relación entre un comprador de casos de lesiones personales (Rafi, de Orange Nebula) y el proveedor que los genera (Conexión Legal). Rafi revende esos casos a firmas de abogados en varios estados, y cada firma también tendrá acceso a lo suyo.

Soy Patrick, dueño de Conexión Legal. No programo: explícame las decisiones en español sencillo y pregúntame solo cuando una respuesta cambie lo que construyes. La interfaz va en inglés. Los mensajes de texto para la persona lesionada van en español.

`case-desk-prototipo.html` es el prototipo vigente. Ábrelo en un navegador: trae un mes de operación de muestra, y el selector "See as" enseña lo que ve cada persona. Úsalo como referencia de pantallas, textos y flujo. No copies su arquitectura: guarda todo en un solo lugar, sus permisos son simulados y el reloj solo avanza con la página abierta. Si el prototipo y este texto se contradicen, manda este texto y avísame.

## Si ya habías empezado con la versión anterior

Antes de seguir, compara lo construido con esta lista y dime qué hay que rehacer:

| Tema | Antes | Ahora |
|---|---|---|
| Calificación | AAA, A+, A, B, C | 1 a 5 estrellas, en medias. 5 es excelente |
| Firma en la primera llamada | AAA y A+ | 4 estrellas o más |
| Needs review | 4 horas, siempre de lunes a viernes | El reloj se detiene cuando la respuesta la debe el proveedor. Corre los 7 días si el caso no está firmado |
| Revisión vencida sin respuesta del proveedor | Quedaba pendiente del proveedor | Ya no puede vencer: el reloj está detenido |
| Cambiar una respuesta | No existía | De declinado a aceptado, y de aceptado a declinado solo dentro del tiempo |
| Comentario al declinar | Siempre obligatorio | Obligatorio solo con el motivo "Other" |
| Meta de 70% | Sin definir | Firmados, más declinados que cumplen los criterios |
| Disputas | No existían | Nueva sección |
| Firmas compradoras | No existían | Nuevo rol, con la marca Orange Nebula |
| Etapas de firma y retainer | No existían | Nuevas |
| Mensajes de texto | No existían | Vista previa por etapa, sin envío |
| Reportes | Uno mensual | Cuatro periodos, más el reporte mensual |
| Demo | No existía | Un mes de datos y un botón para reiniciar |

## Orden de prioridades

1. **Ahora:** controlar la relación entre Conexión Legal y Rafi, y automatizarla.
2. **Paso 2, no lo construyas todavía:** que yo, como CMO del grupo de Rafi, maneje varios proveedores como Conexión Legal desde el mismo sistema.
3. **Quizá después:** marca blanca completa. No le dediques tiempo.

El paso 2 solo afecta el diseño de datos de hoy: cada registro pertenece a una organización y a un programa (el contrato entre un comprador y un proveedor). Las firmas son organizaciones que cuelgan del comprador. Nada debe asumir que existe un solo proveedor. No hagas pantallas para el paso 2.

## Límites de esta etapa

- No contrates ni actives servicios de pago hasta que Rafi dé su OK. Usa planes gratis o un entorno local.
- Solo datos de muestra. Ningún nombre, teléfono ni expediente real.
- No envíes correos ni mensajes de texto reales. Guárdalos en una bandeja de prueba que se pueda ver.
- No conectes Zoho, Meta ni Google. Deja un punto de entrada definido para cada uno y usa datos simulados.
- No publiques nada en internet sin mi OK.

## Tecnología propuesta

Next.js con TypeScript, y Supabase (Postgres, login, archivos privados y permisos por fila). Más adelante, Vercel para publicarlo y Resend para correos. Si ves una opción claramente mejor, dímelo antes de empezar. Revisa la documentación vigente antes de usar una función; no supongas nombres ni sintaxis.

Los vencimientos los aplica el servidor con una tarea programada, sin que nadie tenga abierta la página. Además, cada acción vuelve a revisar el límite en el servidor antes de guardarse, por si la tarea se atrasa.

## Roles

El permiso se da por persona, organización y programa. Aplícalo en la base de datos, no solo en la pantalla.

| Rol | Quién | Puede | No puede |
|---|---|---|---|
| Dirección | Patrick | Todo lo del proveedor; ver las alertas de costo contra cotización; enviar invoices y el reporte mensual; aprobar cambios de reglas y retiros; abrir y contestar disputas; dar de alta firmas | Aceptar o declinar casos |
| Operación | Alex | Ver casos, campañas, gasto e invoices; aprobar retiros y cambios de reglas; abrir y contestar disputas | Aceptar o declinar; enviar invoices; ver las alertas de costo |
| Administración | Fernanda | Enviar casos; contestar preguntas; mover etapas de firma; subir fotos y retainer; trabajar drops; pedir el retiro de un caso aceptado | Retirarlo sin aprobación; ver gasto, invoices o disputas |
| Agente | Operadoras | Capturar el intake y subir evidencia | Enviar el caso; ver dinero |
| Comprador | Rafi | Aceptar, pedir revisión, declinar, usar extensiones, reportar drops; aprobar o cuestionar invoices; ver gasto total y reportes enviados; abrir y contestar disputas; dar de alta firmas y asignarles casos | Ver notas internas, solicitudes de retiro o que un caso se ofreció a otro abogado |
| Equipo del comprador | Gente de Rafi | Lo mismo con los casos; asignarlos a firmas | Ver invoices, gasto o disputas; dar de alta firmas |
| Firma | Abogados que le compran a Rafi | Ver **solo sus casos** y su detalle, fotos y retainer; mandar mensajes a Rafi; droppear un caso firmado | Aceptar o declinar; ver dinero, estrellas, disputas, historial interno, casos de otra firma o el nombre Conexión Legal |
| Robot | Integraciones | Cargar casos y gasto | Decidir, facturar o cambiar reglas |

Login con correo y contraseña, por invitación. Sin registro abierto. Ofrece verificación en dos pasos para Dirección y Operación.

**Marca.** Rafi y su equipo ven Conexión Legal. Las firmas ven Orange Nebula en pantalla, título de la página, correos, archivos y dirección web. Por eso las firmas no pueden entrar por un dominio de Conexión Legal. Haz que la marca y el dominio dependan de la organización.

## Reglas del negocio

Todos los números son valores editables por programa, con fecha de vigencia. Un caso conserva las reglas que estaban vigentes cuando se ofreció. "Hora de Chicago" significa la zona horaria `America/Chicago`, con cambio de horario. Muestra siempre la zona junto a cada límite.

### Oferta y respuesta

1. **Oferta.** Al enviar el intake sale el correo "NEW LEAD OFFERED" con un solo botón que abre el intake. El botón nunca acepta por sí solo.
2. **Tiempo para contestar.** Si el caso se ofrece de 9:00 a 19:00, hora de Chicago, el comprador tiene 60 minutos. Si se ofrece fuera de ese horario, tiene hasta las siguientes 11:00 de la mañana. Aplica los 7 días.
3. **Quién decide.** Solo Rafi y su equipo aceptan o declinan.
4. **Sin respuesta.** El caso pasa solo a aceptado, y el historial dice que fue automático.
5. **Aceptar.** La confirmación dice únicamente "Accept S-1027?". No menciones dinero ni bonos.
6. **Declinar.** Exige motivo de una lista. El comentario solo es obligatorio con "Other". Se puede declinar un caso ya firmado. Motivos: Treatment missing or stopped; Evidence missing; Person at fault or no negligence; Public or tribal property; No insurance or unknown responsible party; Injuries too minor; Already has an attorney; Incident too old; Outside my coverage area; Duplicate; Other.
7. **Cambiar la respuesta.**
   - De declinado a aceptado: en cualquier momento, si el caso sigue disponible.
   - De aceptado a declinado: solo antes de que venza el tiempo original y si no se ha facturado. Un caso aceptado automáticamente no se puede declinar.
8. **Firmado y luego declinado.** Le aparece a Conexión Legal para ofrecerlo a otro abogado. Al marcarlo como ofrecido, Rafi ya no puede recuperarlo y solo ve "This case is no longer available". Ni él, ni su equipo, ni las firmas ven que se ofreció a alguien más.

### Needs review y extensiones

9. **Needs review.** Una vez por caso, con motivo y nota. Da 4 horas que corren de 8:00 a 19:00, hora de Chicago: de lunes a viernes si el caso ya está firmado, los 7 días si no lo está.
10. **La pelota.** Funciona como un reloj de ajedrez:
    - Si el comprador espera una respuesta del proveedor, su reloj se detiene y al proveedor se le muestra cuánto lleva debiéndola.
    - Cuando el proveedor contesta, el reloj sigue desde donde iba.
    - Si el comprador vuelve a preguntar durante la revisión, se detiene otra vez.
    - Con los motivos "Checking with the buying firm" y "Checking with my attorney", la pelota es del comprador y el reloj corre desde el principio.
    - Si el reloj del comprador se acaba, el caso pasa a aceptado.
11. **Extensiones.** Cada mes hay créditos iguales al 10% de los casos contratados. Cada uno suma 4 horas y se pueden usar varios en un caso. En revisión, esas horas también son hábiles. Si el nuevo límite de respuesta cae fuera de 9:00 a 19:00, pasa a las siguientes 11:00. No se acumulan entre meses.

### Firma

12. **Cuándo se firma.** Con 4 estrellas o más, en la primera llamada, sin esperar al comprador. Con menos, después de que acepta.
13. **Etapas antes de firmar:** Ready to sign; Pending locate; Waiting on client information (pide escribir qué falta, en español); Scheduled to sign (pide fecha y hora). Cada caso muestra su avance: Offered, Accepted, Signed, Final.
14. **Retainer.** Botón "Upload signed retainer", en PDF o foto. Al subirlo en un caso aceptado, o de 4 estrellas o más, el caso queda firmado. Un caso firmado sin retainer aparece como pendiente de Fernanda.
15. **No se pudo firmar.** Se cierra como "Not signed" y no se cobra. Los aceptados sin firmar van arriba en la lista del proveedor, con el tiempo que llevan.

### Drops, retiros y firmas

16. **Drop del comprador.** Solo desde el sistema y dentro de 240 horas corridas desde la primera oferta. Después el botón se bloquea y el caso es final. Administración intenta recuperarlo; si no lo logra, pide el crédito y lo aprueba Dirección u Operación.
17. **Drop de una firma.** Solo de un caso firmado y dentro de las mismas 240 horas. El caso **regresa a Rafi**, no a Conexión Legal, y el plazo no se reinicia. Rafi lo asigna a otra firma o reporta el drop. Fernanda y Alex no ven este paso. Una firma nunca declina.
18. **Asignar a una firma.** Rafi o su equipo asignan casos aceptados. La firma los ve al momento. Los mensajes entre la firma y Rafi solo los ven ellos. Al cambiar de firma, la nueva no ve los mensajes anteriores.
19. **Retiro de un caso aceptado.** Lo pide Administración con motivo y lo aprueba Dirección u Operación. El comprador no ve la solicitud, solo el resultado.

### Dinero

20. **Bono.** $250 por caso aceptado y firmado que cumple los criterios y que no se declina ni se cae dentro de las 240 horas. Se factura al firmarse y aceptarse. Un drop confirmado, un retiro o una disputa ganada que ya se cobró genera un crédito en el siguiente invoice.
21. **Publicidad.** No se reembolsa. Solo el bono se puede acreditar.
22. **Invoices.** Numeración CL-AAMMDD más el consecutivo del día. Hay dos tipos: cuota mensual y bonos. El sistema prepara borradores y Dirección los envía. Ningún caso se cobra ni se acredita dos veces.
23. **Costo contra cotización.** La alerta por estado es solo de Dirección: aparece cuando el costo por firmado pasa 15% de lo cotizado. El comprador ve el gasto total todos los días y el costo por estado en el reporte mensual, que Dirección prepara y envía. Los datos del reporte no se editan a mano.
24. **Meta de 70%.** Cuentan los casos firmados y los declinados que cumplen los criterios. No cuentan los retirados, los drops acreditados ni los que una disputa excluyó. Se compara contra el plan proporcional a los días transcurridos.

### Disputas

25. **Reglas estrictas, con una salida.** Las reglas se aplican tal cual. La excepción se pide con una disputa, y todas viven en su propia pestaña.
26. **Quién.** Las abren Rafi, Alex o Patrick, y contesta el otro lado: si la abre Rafi, contesta Alex o Patrick; si la abre Alex o Patrick, contesta Rafi. Quien la abrió la puede retirar. Solo una abierta por caso. Se pueden abrir aunque el plazo de drop ya haya vencido.
27. **Resultado.** Con explicación obligatoria: no cobrar o acreditar el bono; no contar el caso para la meta ni cobrarlo; o la regla se queda como está. Mientras está abierta, ese bono no se factura.

### Calificación con estrellas

28. **Escala.** De 1 a 5 estrellas, en incrementos de .5, dibujadas en la lista y en el caso. **En Zoho es al revés: 1 es lo mejor y 5 lo peor.** Al importar, convierte con 6 menos el valor de Zoho y prueba esa conversión.
29. **Sugerencia automática.** El sistema calcula las estrellas a partir de los datos y explica qué las baja. Propuesta inicial, editable:
    - Empieza en 5.
    - Tratamiento: una sola visita o cita agendada, resta .5; sin tratamiento, resta 1.5.
    - Pausa en el tratamiento: de 2 a 4 semanas, resta .5; más de 4 semanas, resta 1.5.
    - Culpa: no está clara, resta 1; compartida, resta 1.5.
    - Seguro: identificado sin confirmar, resta .5; desconocido, resta 1.5.
    - Sin reporte, resta .5. Sin fotos, resta .5.
    - Mínimo 1.5, salvo los casos que no se ofrecen.
30. **No se ofrecen (1 estrella):** la persona tuvo la culpa, no hay seguro, propiedad pública o tribal, ya tiene abogado, o pasó más de un año. El sistema bloquea el envío. Tampoco se ofrecen casos con menos de 2 estrellas.
31. **Cambiar la sugerencia.** Se puede bajar libremente. Para subirla hay que escribir la razón, que queda en el historial.

### Lo demás

32. **Campañas.** Nombre: `CL-Nebula-PI-TX-Meta-Form` (estado; Meta o Google; Form, DM o Call). El sistema lee estado y plataforma del nombre y avisa si no cumple el formato.
33. **Filtros.** Si un motivo de rechazo se repite 3 veces, el sistema sugiere un cambio. Nada cambia sin la aprobación de Dirección u Operación.
34. **Historial.** Cada acción guarda quién, cuándo y qué cambió. Nadie lo puede editar ni borrar. Separa lo interno de lo que ve el comprador.
35. **Archivos.** Fotos y retainer se suben también desde el celular. Quita de las fotos los metadatos de ubicación, limita tamaño y tipo, y guárdalos en almacenamiento privado con enlaces que caducan. Solo los abre quien puede ver el caso.
36. **Nombre y teléfono.** Solo después de aceptar el caso.

## Mensajes de texto para la persona lesionada

Objetivo: que quien espera sepa cuándo tendrá respuesta. En esta etapa solo se muestra la vista previa y se puede copiar.

- Hay un texto para cada etapa: en espera de respuesta, en revisión, falta información, listo para firmar, no localizado, firma programada, firmado y no aceptado. Los borradores están en el prototipo, en Terms and access.
- La hora prometida sale del límite real del caso y se muestra en el horario del estado de la persona.
- Si el reloj está detenido porque el proveedor debe una respuesta, el texto no promete una hora.
- Si falta información, el texto dice exactamente qué y permite responder con una foto.
- Diseña los datos para guardar consentimiento, baja y respuestas. Antes de enviar mensajes reales, dime qué exige la ley de Estados Unidos y qué debo confirmar con un abogado.

## Pantallas

- **Today:** lo que cada persona tiene pendiente, resuelto en menos de 5 minutos. Es la más importante para Rafi. Agrupa los pendientes repetidos en una sola línea.
- **Intake:** resumen de 30 segundos, estrellas y qué las baja, avance del caso, accidente, lesión, tratamiento, seguro, evidencia, retainer, fotos, texto para la persona e historial.
- **All cases:** búsqueda y filtros.
- **Firms:** firmas, estados y casos asignados.
- **Disputes, Ad spend, Invoices, Terms and access.**
- **Reports:** cuatro vistas, que son histórico, mes calendario, últimos 30 días y semana. Mes y semana se pueden recorrer hacia atrás. Debajo van los reportes mensuales enviados.
- **Vista de la firma:** solo "Your cases" y el detalle de cada caso, con la marca Orange Nebula.

Todo debe funcionar bien en celular.

## Modo demo

Le llamo "presumir documento". Es un entorno separado, con sus propios datos, que nunca toca los reales.

- Carga un mes de operación creíble: casos en todos los estados y etapas, gasto por día, campañas, invoices, disputas, firmas y pendientes para cada persona.
- Un botón "Reset the demo", solo para Dirección, regresa todo a ese punto y pone las fechas al día.
- Un aviso visible dice que los datos son de muestra.
- Permite cambiar de persona sin cerrar sesión. Ese selector no existe en el entorno real.

## Lo que sigue abierto: no lo supongas

Deja estos puntos configurables o márcalos como pendientes:

1. **Los pesos de las estrellas.** Fernanda está contestando un cuestionario que los va a definir. Después los revisa Rafi.
2. **El OK de Rafi a las reglas.** Lo que ya leyó dice 48 horas para contestar, no 60 minutos.
3. **Drops de las firmas.** Falta confirmar con Rafi que pueden droppear y no declinar.
4. **A nombre de quién se firma el retainer.** Importa cuando Rafi pasa el caso a otra firma. Guarda qué documento se firmó y con quién. Permite más de un retainer por caso, con historial.
5. **Dirección web.** Para Conexión Legal y Rafi, la propuesta es `cases.conexionlegal.com`. Las firmas necesitan otra, de Orange Nebula.
6. **Correos** de Rafi, su equipo, Fernanda, Alex y las firmas.

## Cómo quiero que trabajes

1. Primero enséñame el plan y el modelo de datos en una página, con las contradicciones o huecos que encuentres. Espera mi OK.
2. Construye por partes, cada una funcionando:
   1. login, roles y organizaciones
   2. casos, estrellas y relojes
   3. etapas de firma, retainer y fotos
   4. firmas compradoras
   5. drops, retiros y disputas
   6. invoices y créditos
   7. campañas y reportes
   8. vista previa de textos y correos
   9. modo demo
3. Escribe pruebas automáticas antes de dar por terminada cada parte. Son obligatorias:
   - Cada rol contra cada acción y cada tabla, también llamando directo a la base de datos y a los archivos.
   - Una firma no puede leer casos, fotos, retainers ni mensajes de otra, tampoco cambiando la dirección o el número de caso. No recibe dinero, estrellas, disputas, historial interno ni el nombre Conexión Legal, ni siquiera en los datos que llegan al navegador.
   - Rafi y su equipo no pueden leer alertas de costo, notas internas, solicitudes de retiro ni si un caso se ofreció a otro abogado.
   - Relojes: ofrecido a las 8:59, 9:00, 18:59 y 19:00; fin de semana; cambio de horario; vencimiento exacto; varias extensiones.
   - El límite se aplica con todas las páginas cerradas.
   - La pelota: pausa, reanuda desde donde iba, varias preguntas y revisión en sábado con y sin firma.
   - Cambio de respuesta: permitido un segundo antes del límite y bloqueado un segundo después.
   - El drop se bloquea en la hora 240, para Rafi y para la firma. Pasar el caso a otra firma no reinicia el plazo.
   - Un caso no se cobra dos veces y cada crédito se aplica una sola vez, aunque coincidan drop, retiro y disputa.
   - Nadie contesta su propia disputa.
   - La meta de 70% cuenta exactamente lo que dice la regla 24.
   - La conversión de Zoho a estrellas no se invierte.
   - Reiniciar la demo no puede tocar datos reales.
   - Un segundo proveedor de prueba no ve nada del primero.
4. Guarda el avance en Git con mensajes claros.
5. Al cerrar cada parte dime en pocas líneas: qué funciona, qué probaste, qué falta y qué necesitas de mí.

## Terminado significa

Puedo entrar con un usuario de cada rol, llevar un caso de la oferta a la firma y a una firma compradora, resolver un drop y una disputa, generar un invoice con su crédito, reiniciar la demo y ver todas las pruebas en verde, sin haber gastado en servicios nuevos.

Empieza por el punto 1: el plan y el modelo de datos.
