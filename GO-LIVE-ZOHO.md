# Mapa de Zoho para el go live

Definido con Patrick el 25 de diciembre de 2026. **Nada de esto está construido ni cambiado en Zoho.** Se ejecuta en el go live, con su OK. Los campos se leyeron de Zoho ese día, solo la estructura; hay que volver a revisarlos antes de empezar.

## 1. Decisiones

- No se cambia nada en Zoho antes del go live.
- El caso sale del módulo **Files** (`Deals` en la API), no de Leads.
- Se marca con una casilla aparte en el File: **Ready for Case Desk**. No se agrega ni se mueve ninguna etapa.
- **Todo el call center puede marcar la casilla.** Marcarla le arranca el reloj a Rafi si el caso está completo.
- Al entrar a Case Desk, los correos salen solos a quienes les toca el caso: Rafi, su equipo y la firma asignada.

## 2. Qué pasa al marcar la casilla

1. Zoho manda el File a Case Desk.
2. Case Desk revisa que esté completo, convierte la calificación y aplica los bloqueos.
3. **Completo y sin bloqueos:** se ofrece a Rafi en ese momento, sale el correo y empieza su reloj.
4. **Incompleto o bloqueado:** no se ofrece. Queda como borrador para Fernanda, con lo que falta.
5. Marcar la casilla otra vez no crea un caso doble: el File se reconoce por su Record Id.
6. Desmarcarla no retira un caso ya ofrecido. Para eso está "Remove this case".

La demo de hoy funciona distinto: todo caso importado queda como borrador hasta que Fernanda lo envía, y la operadora no puede enviar. El paso 3 es un cambio por construir. Los intakes que se capturan a mano dentro de Case Desk siguen pasando por Fernanda.

## 3. Correos automáticos

| Momento | Quién lo recibe | Correo |
|---|---|---|
| El caso entra y se ofrece | Rafi y su equipo | NEW LEAD OFFERED, con botón para abrirlo |
| Rafi asigna una firma | Solo esa firma | New case for you, con la marca Orange Nebula |
| El caso entra incompleto o bloqueado | Fernanda | Qué falta (correo nuevo, por construir) |

La firma no recibe correo cuando el caso entra, porque todavía no tiene firma: Rafi la asigna después. Los dos primeros correos ya existen en la bandeja de prueba de la demo. Ningún correo lleva nombre ni teléfono de la persona.

## 4. Campos que ya existen en Files

| Case Desk | Campo en Zoho | Nombre en la API | Ajuste |
|---|---|---|---|
| Referencia para no duplicar | Record Id | `id` | |
| Número de caso | File Number | `File_Number` | Decidir si se usa este o el de Case Desk |
| Nombre | First Name, Last Name | `First_Name`, `Last_Name` | Oculto para Rafi hasta que acepte |
| Teléfono | PhoneFile | `PhoneFile` | Igual |
| Estado | State_USA | `State_USA` | Pasar de nombre completo a dos letras |
| Idioma | Preferred Language | `Preferred_Language` | |
| Tipo | Subtype Source | `Subtype_Source` | CAR ACCIDENT, SLIP & FALL y OTHER PI. No hay opción para camión |
| Filtro | Type source | `Type_source` | Solo PI |
| Fecha del accidente | Incident Date | `Incident_Date` | Es texto libre |
| Descripción | Accident Description | `Accident_Description` | |
| Lesiones | Injury Description | `Injury_Description` | |
| Partes del cuerpo | Body Parts | `Body_Parts` | |
| Tratamiento, detalle | Medical Treatment | `Medical_Treatment` | |
| Calificación | Type of case | `Type_of_case` | **Por confirmar** que sea este. 1 es lo mejor: estrellas = 6 menos el valor |
| Firmado | Date Signed | `Date_Signed` | Solo trae la fecha, sin hora |
| Campaña | Campaign, Entry Campaign | `Campaign`, `Entry_Campaign` | Decidir cuál manda |
| Fotos y retainer | Attachments | `Attachments` | **Por confirmar** que ahí se guardan |

## 5. Cambios en Zoho el día del go live

Todos en Files. Las opciones van igual que en Case Desk, para no traducir.

| Campo nuevo | Tipo | Opciones |
|---|---|---|
| Ready for Case Desk | Casilla | |
| Incident Date (fecha) | Fecha | Reemplaza al texto libre en los casos nuevos |
| Treatment status | Lista | In treatment, Treated once, Appointment booked, No treatment yet |
| Time since last treatment | Lista | Under 2 weeks, 2 to 4 weeks, Over 4 weeks, Not treated yet |
| Who was at fault | Lista | Other side, Not clear, Shared, The person |
| Insurance | Lista | Confirmed, Identified, not confirmed, Unknown, None |
| Where it happened | Lista | Road or private property, Public or tribal property |
| Already has an attorney | Lista | No, Yes |
| Evidence | Cuatro casillas | Photos, Police report, Insurance information, Medical records |
| Consent to texts | Casilla y fecha | |

Además:
- Agregar camión a Subtype Source.
- Al convertir un Lead en File, pasar `Has_Attorney`, `Third_Party_Fault`, `Consent_Contact` y `Consent_Timestamp`, que hoy existen en Leads y no en Files.

## 6. Datos obligatorios para ofrecer un caso

Estado, tipo, fecha del accidente, descripción, nombre, teléfono, calificación y los seis datos de la rúbrica: tratamiento, tiempo desde el último, culpa, seguro, lugar y si ya tiene abogado.

## 7. Orden del go live

1. Publicar Case Desk con login y permisos en el servidor.
2. Cargar los correos reales de Rafi, su equipo y las firmas, y verificar el dominio de envío.
3. Crear los campos en Zoho y conectar la casilla.
4. Probar con un File inventado: completo, incompleto, bloqueado, marcado dos veces.
5. Conectar solo casos nuevos. No se importan los viejos.
6. Vigilar los primeros casos reales con Fernanda antes de dejarlo solo.

## 8. Por confirmar

- [ ] Propuesta: que Fernanda reciba un aviso de cada caso que sale solo, para detectar errores a tiempo.
- [ ] Propuesta: que el historial del caso guarde quién marcó la casilla. Solo lo vería Conexión Legal.
- [ ] Que "Type of case" sea la calificación de 1 a 5.
- [ ] Que las fotos y el retainer estén en Attachments.
- [ ] Que el plan de Zoho permita el envío automático. Si no, Case Desk consultaría Zoho cada pocos minutos; también hay que verificarlo.
- [ ] Si el permiso de contacto de Leads cubre mensajes de texto.
- [ ] Correos de cada persona y desde qué dirección salen. Las firmas deben recibirlos con la marca Orange Nebula.
