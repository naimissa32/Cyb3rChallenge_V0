## Introducción

Las organizaciones necesitan formas más efectivas y dinámicas de entrenar a sus equipos en ciberseguridad. Los métodos tradicionales (presentaciones estáticas o cuestionarios genéricos) suelen ser poco atractivos y no reflejan las amenazas actuales. De hecho, los cuestionarios de seguridad habituales suelen ser **genéricos, desactualizados y no logran involucrar a los empleados ni evaluar conocimientos prácticos reales**. Por otro lado, plataformas como HackTheBox o TryHackMe ofrecen laboratorios prácticos pero requieren levantar infraestructura compleja y no permiten al usuario promedio crear contenido a medida fácilmente.

**Cyb3rChallenge** se propone llenar este vacío con un enfoque innovador: permitir a cualquier usuario generar desafíos de ciberseguridad personalizados mediante IA, adaptados a las necesidades de su equipo y contexto específico. La plataforma combinará **cuestionarios interactivos basados en escenarios reales** con elementos de **gamificación** para maximizar la participación y el aprendizaje. Estudios muestran que *las ciberamenazas evolucionan constantemente*, y la capacitación tradicional a menudo falla en mantener a los empleados preparados o interesados; en cambio, **la gamificación transforma lecciones aburridas en experiencias interactivas y atractivas**, haciendo el aprendizaje más efectivo y ameno. Incorporar **mecánicas de juego** —como puntos, desafíos, recompensas y competencia— puede **aumentar la participación y mejorar la retención** de las buenas prácticas de seguridad.

Además, un valor clave de Cyb3rChallenge será asegurar que el contenido esté **siempre actualizado** con las últimas tendencias de amenazas. Mantenerse al día con las vulnerabilidades recientes y técnicas emergentes es fundamental para cualquier equipo de seguridad. Por ello, el sistema empleará IA con acceso a información vigente para generar desafíos que reflejen **las vulnerabilidades más recientes, escenarios realistas y mejores prácticas actuales**. En resumen, Cyb3rChallenge permitirá crear fácilmente desafíos de ciberseguridad **personalizados, interactivos y actualizados**, ofreciendo una experiencia tipo *Kahoot* o *Mentimeter* pero enfocada en seguridad y potenciando el contenido con inteligencia artificial.

## Objetivos del MVP

El objetivo del producto mínimo viable (MVP) de Cyb3rChallenge es entregar las funcionalidades esenciales que demuestren el valor central de la plataforma. A continuación, se enumeran los objetivos y características principales:

- **Generación de desafíos personalizados por IA:** Permitir que un usuario cree un desafío simplemente proporcionando proporcionando la necesidad de su equipo, que desafio quiere crear en lenguaje natural con un chat LLM. El sistema, mediante IA, generará automáticamente un desafío completo (escenario + preguntas) adaptado a los temas solicitados por el usuario. La IA producirá cuestionarios **a medida de la organización o equipo en base a las indicaciones dados por el usuario**, con escenarios y preguntas relevantes basadas en su dominio de seguridad específico.
- **Escenarios realistas basados en casos actuales:** Cada desafío incluirá una narrativa o escenario que contextualiza las preguntas. Estas preguntas estarán **basadas en escenarios que simulan amenazas del mundo real** para evaluar conocimientos prácticos. Ejemplo: Si el usuario pide un desafío sobre IAM en AWS, la IA creará un escenario relevante (como una empresa ficticia con problemas de configuración AWS) que sirva de hilo conductor. Los Challenges no son preguntas aisladas, daremos un contexto y narrativa a cada desafió.
- **Estructura estándar y explicaciones educativas:** Definiremos un formato estandarizado para los desafíos (detallado más adelante) que incluya no solo preguntas y respuestas correctas, sino también al final de los challenges se daran las **explicaciones justificadas** para cada respuesta. Esto asegura que el usuario creador pueda revisar el contenido y entender el porqué de cada respuesta, convirtiendo al desafío también en una herramienta de aprendizaje. Dar **feedback educativo** es crucial para reforzar buenas prácticas. (Los jugadores verán estas explicaciones al final o tras responder, según el diseño de juego, para aprender de sus aciertos o errores).
- **Diversidad de tipos de preguntas:** En el MVP nos centraremos en preguntas de opción múltiple (Selección simple) y preguntas de respuesta corta libre. Las de opción múltiple ofrecerán varias opciones (por ejemplo 3 a 5) con al menos una correcta. Las preguntas de respuesta libre se usarán especialmente para casos como comandos o pequeñas entradas de texto (ej: “¿Qué comando usarías para X?”), permitiendo evaluar conocimientos prácticos sin levantar un laboratorio real. Esto añade variedad y realismo (por ejemplo, pedir al jugador que escriba un comando AWS CLI apropiado para cierta tarea).
- **Interactividad y gamificación básica:** El desafío no será solo un cuestionario estático, sino un **juego interactivo**. Se implementarán mecánicas como:
    - **Puntuación por respuesta correcta** (y potencialmente bonificación por rapidez) para fomentar la competencia amistosa.
    - **Tablero de clasificación (leaderboard)** que muestre los puntajes de los participantes, promoviendo la competencia entre compañeros.
    - **Modo multijugador en vivo:** similar a Kahoot, donde un creador/anfitrión inicia el juego y varios jugadores pueden unirse remotamente y responder en tiempo real. Esto crea una experiencia compartida, divertida y competitiva. Como referencia, existe software abierto que permite *“crear cuestionarios y jugarlos de forma remota con otras personas”*, pensado para que **los participantes compitan con su conocimiento entre sí**. Cyb3rChallenge buscará ofrecer una experiencia comparable en entornos corporativos.
    - **Temporizador (opcional en MVP):** se podría limitar el tiempo por pregunta para añadir urgencia y emoción, aunque esto podría introducir complejidad; podemos considerar incluirlo si es sencillo de implementar.
- **Flujo fluido de creación y juego:** La plataforma debe ser ágil y fácil de usar. Crear un challenge será cuestión de ingresar texto y obtener un resultado en segundos (reduciendo fricción para el usuario). Del mismo modo, unirse a jugar debe ser simple (por ejemplo, mediante un enlace o código, sin requerir registros complejos). La experiencia de juego será fluida, con transiciones rápidas entre preguntas, de forma que mantenga el dinamismo y atención de los jugadores. Debemos evitar pantallas o procesos engorrosos; la interacción debe sentirse **ágil y fluida** tal como pidió el usuario.
- **Contenido actualizado y relevante:** Es un pilar del producto garantizar que los desafíos reflejen amenazas y vulnerabilidades **recientes**. La IA deberá incorporar en las preguntas conocimiento lo más actualizado posible (p. ej., referencias a vulnerabilidades reportadas el último año, técnicas emergentes, etc.). De esta forma, el juego sirve también para **mantener al equipo al día con las últimas amenazas, vulnerabilidades descubiertas, brechas de datos y tendencias emergentes**.

En resumen, el MVP se enfocará en la capacidad de **generar rápidamente un desafío personalizado de ciberseguridad**, con **contenido de calidad (realista, actualizado, explicado)**, y de brindar una **experiencia de juego multijugador divertida** con elementos básicos de competencia. No se pretende en esta primera versión igualar todas las funcionalidades de plataformas maduras, sino demostrar el núcleo innovador: **la generación automatizada de desafíos a medida y la jugabilidad estilo quiz show**.

## Alcance y Limitaciones del MVP

Para delimitar el trabajo, a continuación aclaramos qué incluye el MVP de Cyb3rChallenge y qué queda fuera (al menos en esta primera versión):

**Características incluidas en MVP:**

- **Creación de desafío vía prompt de usuario:** Esto será una vista de la pagina donde el usuario el usuario ya desde la home tendrá un chat disponible, donde podra ingresar su challenge, cuando le de “generate challenge” será redireccionado a la pagina dodne será el chat y el proceso de review del challenge, podrá ingresar una descripción en texto libre indicando el tema del desafío que desea (por ejemplo, “Necesito crear un challenge sobre las últimas vulnerabilidades IAM en Okta y AWS para mi equipo de Observability”). La aplicación generará un desafío completo a partir de ello. Este proceso debe ser una interacción del usuario con un chat que tendrá un agente IA LLM, donde el agente le irá preguntando la información para crear el challenge (similar a chatGpt) debe ser un agente que acompañe al usuario en el proceso de creación del challenge, por ejemplo, cuanto debe durar, que enfoque le quiere dar, cuantas preguntas quiere que tenga el challenge, si quiere probar alguna habilidad o servicio en particular, estás perguntas serán necesarios para luego realizar la busqueda de la información de forma acertiva y precisa,
- **Estructura básica de un desafío:** Cada desafío contendrá un título, una descripción de escenario, y un conjunto fijo de preguntas inicialmente podríamos apuntar a ~5 preguntas mínimo por desafío, queremos el challenge sea una “experiencia” que tenga una narrativa y que el usuario vaya avanzando y aprendiendo, no queremos que sea un “multiple choice” . Del lado izquierdo de la pantalla debe haber una card que simularará un chat con el “lider” del usuario este card será la encargada de ir generando la narrativa del cahllenge, el lider, se encargará de pedirle cosas al usuario de forma calma pero generando un poco de presión lo más parecido a la realidad, esta card debe dar la sensación de un chat de slack, del lado derecho tendremos otra card con las preguntas y opciones de respuestas.
- **Preguntas de opción múltiple y de respuesta corta:** Implementaremos al menos estos dos tipos de preguntas. Las de opción múltiple presentarán varias respuestas posibles (con diseño tipo radio buttons o botones en la UI). Las de respuesta corta permitirán al jugador escribir texto libre (por ejemplo, un comando o una palabra clave). (REVISAR)
- **Validación de respuestas:** Para preguntas de opción múltiple, el sistema almacenará cuál opción es correcta y validará automáticamente la selección del jugador. Para preguntas de texto libre, utilizaremos una comparación con la solución esperada definida (podemos emplear coincidencia exacta o expresiones regulares para aceptar variaciones comunes). Por ejemplo, si la respuesta esperada es un comando específico, aceptaremos la sintaxis correcta incluso si hay pequeñas variaciones de formato, mientras contenga los parámetros clave.
- **Generación de explicaciones:** Al final del challenge, se mostraran las respuestas del usuario Junto con cada respuesta , la IA proporcionará una breve explicación justificando por qué esa es la respuesta correcta (y/o por qué las otras opciones no lo son, en caso de elección múltiple). Estas explicaciones se almacenarán y luego se mostrarán al creador para revisión, y a los jugadores tras responder (para aprendizaje), se debe adjuntar los links de donde se obtuvo esta información para complementar la respuestas y hacer un resumen  de lo aprendido.
- **Interfaz de revisión para el creador:** Después de generarse el desafío, el usuario que lo creó podrá ver una vista previa con todos los detalles: escenario, preguntas, opciones, respuesta correcta y explicación. Podrá editar el contenido si algo no le convence (ej. corregir una opción, ajustar una formulación) antes de finalizar el desafío. La edición debe poder hacerse por un chat de IA, donde el usuario le pida modificar o cambiar algo y la IA lo haga.
- **Interfaz de creación del challenge:Una vez revisado el challenge y aprobado su creación, el proceos de creación del challenge se deberá sentir como un proceso de “loading” donde el usuario vera varios steps que se van cumpliendo por ejemplo “Recopilando información en los sitios Owast Top Ten, CISO, etc, mostrarle de donde se obtiene la info” dsp generando escenarios, revisando, proceso completo… esto genera satisfacciónen el usuario.**
- **Interfaz de colección de Challenge:** El usuario creador debe poder guardar el challenge en caso de querer, para poder usarlo nuevamente cuando quiera, también debe poder editarlo. En este punto puede haber un limite de challenge para guardar y adicionar más puede ser una funcionalidad premium, esto dependerá del model de suscripción.
- **Invitar jugadores y compartir desafío:** Una vez satisfecho, el creador podrá iniciar el desafío y **compartir una invitación** con los participantes. En MVP, optaremos por la vía más simple: generación de un **enlace único** que se pueda copiar y enviar a los jugadores (por email, chat, etc.). Al abrir ese link, los jugadores accederán a la “sala” del desafío. *(Opcionalmente*, podríamos también generar un código numérico estilo Kahoot que los jugadores ingresen en la web, pero un link directo es más sencillo de implementar inicialmente.)
- **Modo de juego anfitrión-jugadores en tiempo real:** El MVP permitirá que múltiples jugadores participen simultáneamente de forma individual d un desafío dirigido por un anfitrión (creador). Cuando el anfitrión “Inicia” el quiz, todos los dispositivos de jugadores recibirán la primera pregunta al mismo tiempo. Implementaremos la lógica para sincronizar preguntas y temporización básica a todos los clientes. Los jugadores seleccionan su respuesta (o escriben su comando) y envían. Tras cada pregunta, el sistema evaluará quién acertó y asignará puntos. Se mostrará la respuesta correcta con su explicación para que todos aprendan al instante. Luego el juego procede a la siguiente pregunta. Al finalizar todas las preguntas, se presenta un **ranking** de puntuaciones para anunciar al ganador. Esta funcionalidad multijugador requerirá manejo en tiempo real, explicado más adelante.
- **Puntuación y ranking:** Cada pregunta sumará puntos a los jugadores que acierten. En MVP, podemos asignar, por ejemplo, 100 puntos por acierto, igual para todas las preguntas (o ponderar si alguna es más difícil, aunque inicialmente todas por igual). Si implementamos temporizador, podríamos añadir un componente de puntos por rapidez (al estilo Kahoot, donde contestar rápido otorga más puntos), pero esto puede aplazarse si complejiza mucho el cálculo. Al terminar el juego, se mostrará la clasificación final de jugadores por puntaje. Esta **tabla de clasificación** es importante para fomentar la competencia saludable.
- **Diseño simple pero atractivo:** La interfaz de usuario se diseñará sencilla y clara, usando elementos visuales lúdicos para hacerlo atractivo (por ejemplo, colores vivos, barra de progreso de preguntas, etc.). Aunque el MVP no se centrará en branding avanzado, sí debe sentirse como un juego, debe ser una experiencia gameficada lo más parecida a la realidad. Podríamos incorporar iconos o pequeñas animaciones de correct/incorrect para dar feedback inmediato al jugador. En los casos de las preguntas que tengan comandos, en caso de que el usuario no este ingresando el comando correcto, puede pedir una pista, los challenges podría tener la posibilidad de pedir una pista, pero estás son limitadas. Lo importante es que **“aprender jugando”** sea una experiencia amena, no una prueba aburrida.
- **Sin dependencias a infraestructura específica:** La solución será agnóstica al entorno de despliegue. No estamos construyendo sobre ningún servicio propietario de AWS u otro proveedor específico, más allá de usar servicios comunes (por ejemplo, puede usarse una base de datos PostgreSQL, un servidor Node o Python, etc., que pueden desplegarse on-premise o en cualquier nube). Esto asegura que no haya limitaciones tecnológicas para adoptar el producto en distintos entornos.
- https://thebigiamchallenge.com/challenge/1

**Fuera de alcance (no incluido en MVP):**

- **Laboratorios interactivos o máquinas virtuales:** No se lanzarán entornos reales para que el jugador “ataque” o investigue. A diferencia de plataformas tipo HackTheBox, no montaremos infraestructura de laboratorio. Todo el desafío se basa en conocimiento conceptual, preguntas teóricas o de configuración, **sin ejecutar exploits reales**. Esto reduce enormemente la complejidad y costo, a costa de no ofrecer práctica directa en sistemas reales (lo cual es un trade-off deliberado del producto).
- **Evaluación de código o ejecución real de comandos:** Si bien algunas preguntas pedirán ingresar comandos, la plataforma **no ejecutará** esos comandos en ninguna consola real. La validación será puramente sintáctica o mediante coincidencia con la respuesta esperada. No habrá máquinas donde probar los comandos ni comprobar efectos. (Por ejemplo, si la pregunta es “¿Qué comando listarías los usuarios IAM en AWS?”, el jugador escribe un comando AWS CLI y nosotros validamos si ese texto corresponde al comando correcto, pero no conectamos a AWS de verdad).
    
    En este aspecto me gustaría trabajar las preguntas que tengan la respuesta por consola similar a como lo maneja esta pagina que brinda un sistema de captura la “bandera” el usuario debe ingresar los comando por una consola cli que se le disponibiliza y una vez que ingresa los comandos esperados, le da el “flag” y puede seguir avanzando!  
    
    Para hacer esta funcionalidad quiero que tomemos de ejemplo esta pagina:
    
    https://thebigiamchallenge.com/challenge/1
    
    Te comparto la imagen de como se ve
    

![Captura de pantalla 2026-02-11 a la(s) 8.15.09 a. m..png](attachment:793af891-de0a-4c10-a71a-06c49a943a7d:Captura_de_pantalla_2026-02-11_a_la(s)_8.15.09_a._m..png)

- **Contenido 100% libre de error garantizado:** Dado que el contenido es generado por IA, existe la posibilidad de inexactitudes o preguntas mal calibradas. En el MVP dependeremos de la revisión humana, dandole la posibilidad al creador del challenge de editar algo si no le gusta o no lo ve bien. (el creador debe verificar el desafío antes de usarlo). No implementaremos en esta fase un sistema de verificación automática profunda de la veracidad técnica de las preguntas generadas. (A futuro podríamos integrar filtros o validaciones adicionales, pero no es parte del MVP).
- **Funciones avanzadas de gamificación:** Elementos como insignias, recompensas persistentes, niveles de dificultad adaptativos, modos de juego colaborativo entre equipos, etc., quedan fuera del primer alcance. Nos ceñiremos a puntos y leaderboard básico.
- **Analíticas detalladas o integraciones empresariales:** Si bien el producto puede en el futuro ofrecer dashboards de métricas (qué temas son más fallados, progreso por departamento, etc.), en el MVP solo se mostrará el resultado inmediato de cada juego. No habrá de momento integraciones con LDAP/SSO, ni exportación de resultados a otras herramientas. Eso se considera en fases posteriores.
- **Personalización avanzada de la interfaz:** Se ofrecerá un diseño estándar para todos los usuarios en MVP. No incluiremos capacidad de branding personalizado, temas, logos de la empresa, etc., aunque es una buena idea para el futuro (de hecho, otras herramientas permiten personalizar colores y logos, lo consideraremos después).

Resumiendo el alcance: entregaremos un sistema funcional para generar y jugar desafíos de ciberseguridad a medida, con las características esenciales de creación por IA, preguntas interactivas y juego compartido. Evitamos por ahora cualquier característica que distraiga del núcleo (por ejemplo, laboratorios reales, integraciones complejas, etc.), enfocándonos en validar que la generación AI + formato quiz gamificado aportan valor.

## Estructura Estándar de un Desafío

Para que la IA pueda generar contenidos consistentes, y para que la plataforma presente los desafíos correctamente, definiremos un **formato estandarizado** para los desafíos. Este estándar sirve tanto como guía para los *prompts* de generación como para el almacenamiento de los datos en el sistema. A continuación describimos la estructura propuesta de un challenge:

- **Título del Desafío:** Una frase corta que resuma el tema principal. Ejemplo: *“Desafío IAM y Okta en AWS”*. Esto ayuda a identificar el quiz en listados y comunica de qué se trata.
    - **Descripción del Escenario:** Uno o dos párrafos narrativos que plantean la situación ficticia o contexto. Debe ser relevante al tema pedido. En la pantalla del usuario del lado izquierdo se verá un “chat” similar a un slack con su “lider” que le está reportando el contexto de la situación Por ejemplo, podría describir a un hallazgo de un acceso no identificado en su su infraestructura donde utilizan AWS y OKTA como OIDC , y un incidente o situación (un posible fallo de configuración, una brecha, etc.) que da pie a las preguntas. EL Lider  **debe ir contextualizar el escenario y** los retos a resolver, haciendo las preguntas más significativas y cercanas a un caso real, a medida que el usuario va respondiendo las preguntas el lider le va dando indicaciones o mensajes de apoyo y motivación en caso de resolverlas bien.
- **Listado de Preguntas:** Una lista numerada de **N preguntas** (N ~ 5 en MVP). Cada pregunta seguirá una estructura interna según su tipo:
    - *Preguntas de Opción Múltiple:* incluirán:
        - **Enunciado:** Formulación de la pregunta en sí. Debe ser clara y preferentemente derivada del escenario (ej.: “¿Cuál es la vulnerabilidad **más probable** que estén explotando en este caso, dado el uso de Okta?”).
        - **Opciones de respuesta:** una lista con varias opciones (idealmente 3 a 5 opciones). Deben abarcar una variedad de posibles respuestas, con una sola correcta. Las **distractores** (opciones incorrectas) deben ser creíbles para obligar a pensar, pero claramente distinguibles al conocer la materia.
        - **Respuesta Correcta:** Indicación de cuál opción es la correcta. En la base de datos se puede almacenar como el índice de la opción correcta o una etiqueta (“c. XSS en portal de Okta”). Esta información se usará para validar la elección del jugador y mostrarle si acertó.
        - **Explicación:** Una breve justificación que explique por qué la opción correcta es la adecuada y, de ser útil, por qué las otras no. Por ejemplo: “La opción B es correcta porque **Okta fue vulnerable a un ataque de reactivación de sesiones conocido en 2023**, mientras que las otras opciones o no aplican a Okta o no coinciden con la descripción del escenario.” Estas explicaciones serán generadas por la IA junto con la pregunta, y son cruciales para el aprendizaje post-quiz. (En el juego, probablemente mostremos solo la explicación de la respuesta correcta una vez contestada la pregunta). Al final del Challenge, se dará u nresumen de la explicación de cada respuesta correcta y se adjuntará links a las fuentes para que los usuarios puedan seguir aprendiendo.
    - *Preguntas de Respuesta Libre (comando/texto corto):* incluirán:
        - **Enunciado:** La pregunta o consigna, igualmente contextualizada. Ej: “El log muestra actividad sospechosa en AWS. ¿Qué comando AWS CLI usarías para listar las últimas 5 autenticaciones fallidas en IAM?”
        - **Campo de respuesta:** (En la estructura de datos no es una lista de opciones sino un espacio donde el jugador ingresará texto libre). Para propósitos de la generación/almacenamiento, definiremos una **Respuesta esperada** o solución de referencia. Ej: *“aws cloudtrail lookup-events --lookup-attributes AttributeKey=EventName,AttributeValue=ConsoleLogin --max-results 5”*. La IA proporcionará este comando esperado o una descripción textual de la solución.
        - **Criterio de validación:** Para cada pregunta abierta, almacenaremos también un criterio para marcarla como correcta. Podrá ser una expresión regular o una lista de palabras clave obligatorias. Siguiendo el ejemplo, podríamos requerir que la respuesta contenga las palabras clave `aws` + `cloudtrail` + `lookup-events` para considerarla correcta (admitiendo variaciones en orden de parámetros). Este criterio podría derivarse automáticamente de la respuesta esperada o definirse manualmente al revisar. Es importante que en estas preguntas el usuario puedan interactuar con una consola CLI para hacerlo más real posible o todo caso similar una.
        - **Explicación:** Al igual que en las de opción múltiple, una explicación justificando la solución. Ej: “El comando mostrado consulta los eventos de CloudTrail filtrando inicios de sesión de consola, lo que permite ver intentos fallidos recientes. Es la mejor aproximación dado que AWS IAM por sí solo no registra intentos fallidos, pero CloudTrail sí.” Esta explicación ayuda a entender el procedimiento o concepto subyacente.
        
- **Metadatos adicionales (MVP mínimos):** Cada pregunta podría tener metadatos como *categoría* (ej. “IAM”, “Network”, “Phishing”) o *dificultad* estimada, pero esto no es estrictamente necesario para el MVP. Podríamos simplemente inferir la categoría del tema principal del desafío. La dificultad podría asumirse media para MVP, o dejar que el usuario elija un nivel general al generar (no planificado inicialmente).

**Formato de almacenamiento:** Internamente, esta estructura se puede serializar en JSON o almacenarse en tablas relacionales. Un modelo relacional posible:

- Tabla `Challenge` con campos: `id`, `title`, `scenario_text`, `creator_user`, `created_date`, etc.
- Tabla `Question` con: `id`, `challenge_id` (FK), `question_text`, `question_type` (MCQ o OPEN), `correct_answer` (para MCQ puede ser índice, para OPEN puede ser un texto esperado o patrón), `explanation`.
- Tabla `Option` (para opciones de MCQ): `id`, `question_id` (FK), `option_text`, `is_correct`. (Aunque `is_correct` duplicaría info de `Question.correct_answer`, podríamos marcar directamente cuál es correcta aquí).
- Tabla `GameSession` y `Responses` para manejar instancias de juego y respuestas de jugadores, de lo cual hablamos más adelante.

Este formato estandarizado facilitará que la IA sepa exactamente qué debe generar y en qué estructura. Por ejemplo, podemos indicarle que produzca la salida en un formato tipo Markdown o JSON respetando campos como "Titulo:", "Escenario:", "Preguntas: ..." con sus opciones. Tener un esquema claro permitirá luego parsear la respuesta de la IA y almacenarla con fidelidad.

**Ejemplo esquemático (en pseudo-Markdown):**

```
Título: Desafío IAMy Okta en AWS

Escenario: |
  Acme Corp utiliza Okta como SSO para acceso a sus cuentas de AWS. Recientemente se
  descubrieron accesos irregulares en el entorno de producción de AWS a través de
  credenciales federadas. Tu equipo de seguridad sospecha que podría tratarse de una
  configuración débil en la integración Okta-AWS que esté siendo explotada...

Preguntas:1. ¿Qué tipo de vulnerabilidad en Okta podría permitir a un atacante acceder indebidamente a AWS
   con credenciales federadas?
   a. Phishing de credenciales mediante página falsa de Okta
   b. Reutilización de tokens de sesión (session replay) en Okta **(Correcta)**
   c. Inyección SQL en la base de datos de usuarios de Okta
   d. Desbordamiento de búfer en el agente de Okta

   Explicación: La reutilización de tokens de sesión es la más relevante; hubo un caso reportado
   donde tokens JWT de Oktano expirados se reutilizaron para acceder a AWS. Las otras opciones
   ono guardan relación (p.ej., la inyección SQLno aplicaría en este vector) o son ataques
   posibles perono explican accesos federados indebidos.2. La actividad sospechosa ocurre a altas horas de la noche desde direcciones IPno reconocidas.
   ¿Qué comando de AWS CLI usarías para obtener eventos de inicio de sesión en AWS que puedan
   correlacionarse con esos accesos?
   *Respuesta libre esperada:* un comando usando`aws cloudtrail lookup-events` filtrando eventos
   de consola/STS. *(El jugador deberá escribir el comando completo.)*

   Solución de referencia: `aws cloudtrail lookup-events --lookup-attributes AttributeKey=EventName,\
    AttributeValue=ConsoleLogin --start-time <fecha> --end-time <fecha>`
   Criterio de validación: debe contener`aws cloudtrail lookup-events`y`ConsoleLogin`.
   Explicación: CloudTrail registra los eventos de inicio de sesión en AWS. Usando el comando
   indicado, se pueden filtrar los eventos de inicio de sesión (ConsoleLogin) en el rango de
   tiempo deseado para identificar intentos sospechosos.
...
```

*(Nota: El ejemplo anterior es ilustrativo; la IA generaría algo similar automáticamente a partir del prompt del usuario.)*

Como se ve, el desafío tiene un **formato claro y repetible**, que es crucial para que: 1) la IA sepa cómo estructurar su respuesta, 2) podamos renderizarlo en la interfaz consistentemente, y 3) verificar respuestas de manera automática. Esta estandarización habilita la potente funcionalidad de “crear tu propio challenge” simplemente cambiando el prompt: el esqueleto siempre será el mismo, solo que el contenido (escenario, preguntas, etc.) se ajusta al tema pedido.

## Experiencia de Usuario y Flujo de la Aplicación

A continuación describimos cómo será el flujo de uso de Cyb3rChallenge tanto para el creador del desafío (generalmente un miembro del equipo de seguridad o capacitador) como para los jugadores invitados. Mantendremos interfaces simples y pasos claros para que la experiencia sea fluida.

### 1. Creación de un Desafío

**Paso 1: Inicio de creación.** El usuario autenticado (p. ej. un administrador de seguridad) ya verá en la pagina principal de  Cyb3rChallenge  un chatLLM para poder ingresar el challenge . Se le presenta un chat de texto (tipo textarea grande) con un agente de  LLM similar a como se vería con chatGPT con indicaciones: *"Describe el desafío que quieres crear. Ejemplos: 'Challenge sobre IAM en Okta y AWS', 'Quiz general de concientización para todo el personal', 'Desafío de últimas vulnerabilidades en web apps'..."*. el agente del chat pregunta la cantidad de preguntas, mencionando que los challenges cuentan con 5 por default, en caso de querer más debe suscribirse al esquema premium.

**Paso 2: Ingreso del prompt.** El usuario escribe la descripción/prompt de su desafío personalizado. Por ejemplo, copia tal cual su idea: *"Quiero armar un challenge para poner a prueba a mi equipo sobre vulnerabilidades típicas en Okta gestionando accesos a AWS. Enfocado en IAM y casos recientes."* Luego hace clic en **"Generate challenge"**. 

**Paso 3: Generación (feedback de carga).** Al enviar, el sistema hace algunas preguntas para calibrar mejor el challenge, por ejemplo “te interesa algún servicio en particular de AWS, hay alguna vulnerabilidad en particular, que aspectos de tu equipo te gustaría challengear por ejemplo la parte técnica o que sea más enfocado en TroubleShotting, el usuario responde y una vez que finaliza. El sistema procesa todo y muestra algún indicador de procesamiento (p. ej. un spinner con mensaje "*Generando tu desafío...*"). Mientras se recopila la info ingresamos un gráfico animado alusivo con los steps que se tán ejecutando por ejemplo “Recopilando información para el challenge” → “Revisando las fuentes” → “Diseñanando el escenario” etc (haciendo la espera parte de la experiencia pero sin ser aburrida).

**Paso 4: Vista previa del desafío generado.** Una vez la IA responde y el backend arma la estructura, el usuario ve en pantalla su desafío completo en modo **edición/vista previa**. Aquí se mostrará:

- **El título** (editable tal vez como un campo de texto por si quiere renombrarlo).
- **El escenario** (en un cuadro de texto o similar, editable también).
- **La lista de preguntas** numeradas. Para cada pregunta:
    - Se muestra el enunciado. Posiblemente con un indicador del tipo (MCQ o abierto). Podríamos usar un ícono para distinguir (por ej. un icono de lista para MCQ, un icono de teclado para texto libre).
    - Si es MCQ: se listan las opciones con alguna marca en la correcta. En esta vista previa, podríamos resaltar la opción correcta en verde o con la etiqueta "(Correcta)" para que el creador la identifique fácilmente. (Esta marca no aparecerá luego a los jugadores).
    - La explicación de la respuesta, quizás plegada debajo de la pregunta en texto más pequeño o en un tooltip. Queremos que el creador la revise, pero sin sobrecargar la vista. Se podría mostrar automáticamente debajo en fuente itálica más pequeña.
    - Cada texto (pregunta, opciones, explicación) podría ser editable en línea o via un botón "editar". En MVP, edición simple de texto ya sería útil. Por ejemplo, si la IA escribió "Okta" mal, el usuario lo corrige.
    - Posiblemente botones para eliminar una pregunta o agregar otra si no le gustó alguna. (Agregar manualmente una pregunta extra en MVP quizá sea mucho pedir, podemos omitirlo inicialmente).
- Un botón **"Regenerar" con un chat para que el usuairo especifique que quiere modificar del challenge,** en caso que el usuario esté insatisfecho con todo el challenge. Al pulsarlo, se reharía el proceso (quizá convenga que pregunte "¿Seguro? Esto descartará el desafío generado actual y creará uno nuevo"). Esto le da otra oportunidad si la IA no atinó en la primera.

**Paso 5: Confirmar y guardar.** Tras revisar y hacer ajustes menores, el usuario hace clic en **"Confirmar Challenge"**. En ese momento se guarda definitivamente en la base de datos como un nuevo desafío disponible para jugar. El usuario podría darle en ese punto la opción de jugar inmediatamente o hacerlo después.

### 2. Invitación y Unión de Jugadores (Seguir)

Una vez creado el desafío, el siguiente paso es conseguir participantes para jugarlo.

**Paso 6: Invitación a jugadores.** El creador pasa a una pantalla de **Invitar Jugadores**. Dos métodos principales para MVP:

- **Obtener enlace directo:** Se muestra un URL único que apunta a la sala de juego de ese desafío. Ejemplo: `https://cyb3rchallenge.app/juego/ABCD123`. El usuario puede copiar ese link y distribuirlo a quien quiera que participe (email, Slack, etc.). Cualquiera que reciba el link podrá unirse. *Seguridad:* Si nos preocupa que solo ciertos correos entren, podríamos en MVP simplemente confiar en que el link no se divulgará públicamente (es seguridad por obscuridad pero suficiente en un entorno cerrado). Más adelante podríamos restringir por dominio de email o requerir que los invitados se identifiquen.
- **Invitar por correo (opcional):** Si se dispone de un servicio de email integrado, el creador podría introducir direcciones de correo y el sistema envía automáticamente una invitación con el link. Esto es útil pero no esencial para el MVP (podemos dejarlo para después debido al overhead de integrar SMTP/etc.).

Adicionalmente, inspirados en Kahoot, podríamos mostrar un código de juego (por ej. *PIN: 123456*) que los jugadores puedan introducir en la página principal de Cyb3rChallenge para unirse. Esto es más útil en entornos donde los jugadores están presentes y el anfitrión proyecta el código en pantalla (ej: una charla o taller). Dado que nuestro uso puede ser remoto, el link cumple la misma función. Podemos anotar esto como mejora futura.

**Paso 7: Los jugadores se unen.** Cada jugador que accede al enlace de invitación llegará a una pantalla de **"Lobby"** del juego. Ahí:

- Se le pedirá ingresar un nombre o alias para jugar (a menos que ya esté autenticado y use su nombre real automáticamente; sin embargo, para bajar barreras es mejor no forzar registro de jugadores en MVP, así también se puede invitar a externos fácilmente).
- Una vez ingresado el nombre, el jugador entra al lobby. Verá el título del desafío y un mensaje "Esperando a que el anfitrión inicie el juego...".
- El sistema en tiempo real añade al jugador a la lista de participantes. El anfitrión (creador) en su vista de control puede ver quiénes se han unido (lista de nombres). Esto puede dar la opción de iniciar cuando ya estén todos.
- Podríamos implementar un límite de jugadores si necesario (Kahoot gratuito por ejemplo tiene límites). Pero preferimos permitir cualquier cantidad razonable; técnicamente las pruebas open-source han mostrado que cientos de jugadores son posibles con buen backend. En corporativo típico quizás sean docenas a lo sumo. *Podemos pensar esto en el modelo de suscripción, analizar como nos conviene, si agregar limite de jugadores por nivel de suscripción*

*(Nota técnico:* Para manejar este lobby en tiempo real, utilizaremos un canal en WebSocket: cada jugador al unirse se suscribe, y el servidor notifica al anfitrión y a todos los presentes la lista actualizada de participantes).

### 3. Desarrollo del Juego (Quiz)

Cuando el anfitrión considera que están los jugadores listos, inicia la sesión de preguntas.

**Paso 8: Iniciar juego.** El anfitrión pulsa **"Iniciar desafío"**. Esto desencadena una notificación en tiempo real a todos los jugadores para comenzar. La pantalla del anfitrión puede cambiar a un modo de control donde él también ve las preguntas y las mismas van avanzando con un temporizador, cada pregunta tiene un limite de tiempo. El mismo va a depender de la complejidad de la pregunta. Si el anfitrión también quiere jugar, podemos permitir que él mismo responda desde esa misma interfaz (aunque en Kahoot el host típicamente no juega; en nuestro caso podría o podría ser un observador).

**Paso 9: Presentación de cada pregunta:**

En Cyb3rChallenge, cada “pregunta” no se presenta como un ítem aislado tipo quiz. Se presenta como un **momento dentro de un incidente real**, donde el jugador avanza a través de una secuencia de decisiones encadenadas hasta resolver el caso.

### **Layout general (siempre igual)**

La pantalla del jugador está dividida en 2 zonas principales:

**(A) Panel izquierdo — Chat de Incidente (simulación tipo Slack)**

- Un chat persistente donde aparecen mensajes del *Security Lead / Incident Commander* (ej. “Ryan Chen”), y eventualmente otros roles (IAM Cloud, Observabilidad, Infra, Legal).
- El chat marca el ritmo del escenario: notificaciones, urgencias, contexto, logs cortos, enlaces simulados (“Ver alerta en SIEM”), y *cambios de situación* (“Acaba de escalar a otra cuenta”).
- El jugador siente que está “en guardia” porque el chat **empuja el relato** como ocurriría en la vida real.
- Puede incluir:
    - *Alertas* (con icono ⚠️)
    - *Updates* (“nuevo evento detectado”)
    - *Pistas* (“revisá CloudTrail primero”)
    - *Presión operativa* (“tenemos 5 min antes que negocio escale”)

**(B) Panel derecho — Consola de Decisión (escenario + acciones)**

- Aquí se muestra el “momento actual” del incidente:
    - Título del escenario (ej. “AWS Account Compromise Response”)
    - Breve resumen de estado (qué se sabe / qué está en duda)
    - **Decisión activa**: la pregunta se presenta como “¿Qué harías ahora?”
    
    - Opciones de acción (botones A/B/C…) con estilo “operativo”, no escolar.
- Importante: las opciones se redactan como **acciones reales** (ej. “Deshabilitar access key”, “Abrir CloudTrail”, “Escalar al equipo IAM”) y no como “respuestas”.

### **Cómo avanza cada decisión**

Cada decisión es un “turno” del incidente:

1. **Se actualiza el chat** (izquierda)
    - Llega una alerta nueva o un mensaje del líder contextualizando el momento.
    - Puede incluir un snippet de log, un horario, una región, un recurso, un usuario sospechoso, etc.
2. **Se desbloquea la acción del jugador** (derecha)
    - Aparece la decisión actual con 2–4 opciones claras.
    - (Opcional en algunas preguntas) aparece un bloque de “artefactos” debajo: mini log, evento, JSON recortado, screenshot, etc.
3. **El jugador responde y el sistema reacciona**
    - La UI muestra feedback inmediato:
        - ✅ “Buena decisión: contuviste el impacto”
        - ⚠️ “Decisión riesgosa: podrías perder evidencia”
    - **No es binario correcto/incorrecto siempre**: algunas acciones pueden ser “parcialmente correctas” y afectar el puntaje, el tiempo o el estado del incidente.
4. **El escenario cambia en función de la decisión**
    - Se actualiza el “estado del incidente” (derecha) y entra un nuevo mensaje al chat (izquierda).
    - Se pasa al siguiente momento, manteniendo continuidad narrativa.

### **Indicadores de juego en pantalla (HUD)**

En la parte superior, de forma minimalista:

- **Scenario** (nombre del incidente / fase)
- **Time** (contador general o por decisión)
- **Score** (puntaje acumulado)

Esto refuerza la presión realista: “estás en un incidente, el tiempo corre”.

### **Notas clave del diseño**

- La experiencia se siente como **responder en una guardia real**, no como rendir un examen.
- El chat es el motor narrativo y emocional: genera urgencia, contexto y realismo.
- Las decisiones son parte de un flujo: “identificar → contener → erradicar → recuperar → lecciones aprendidas”.
- **Los jugadores responden:** Cada jugador selecciona su opción o escribe su respuesta y confirma (botón "Enviar"). El sistema registra su respuesta y tiempo. Si un jugador no responde antes de que el tiempo termine (en caso de haber límite), se marca como no respondido.
- **Cierre de la pregunta:** Una vez todos han respondido o el tiempo se agota, se termina la fase de respuesta. El servidor entonces evalúa las respuestas:
    - Para MCQ, compara con la opción correcta.
    - Para abiertas, aplica el criterio de validación para marcar correcto/incorrecto.
- **Mostrar resultado de la pregunta:** Ahora en las pantallas de todos se revela la respuesta correcta. Podemos resaltar la opción correcta (p.ej. en verde) y quizá marcar cuántos eligieron cada opción (esto es interesante para feedback grupal: “X personas eligieron A, Y eligieron B…”). Asimismo, **mostramos la explicación** de la respuesta correcta para que todos la lean. Esto refuerza el aprendizaje en el acto.
- **Asignación de puntos:** El sistema asigna puntos a quienes acertaron. Por ejemplo, 100 puntos por acierto. Si hay sistema de tiempo, podría ser entre 50-100 según rapidez. Para MVP, quizás dejemos una puntuación fija por acierto para simplicidad.
- **Actualización de leaderboard:** Después de cada pregunta, se puede mostrar un **miniranking** parcial. Ejemplo: “1º Juan (100 pts), 2º Ana (100 pts, más lenta), 3º Pedro (0 pts)...”. Kahoot muestra top 5 y mensajes motivadores; nosotros podemos mostrar top 3 o top 5 jugadores tras cada ronda, lo cual **fomenta la competencia amistosa**. Esto se realiza enviando a cada cliente los datos de ranking calculados.
- **Continuar a la siguiente pregunta:** El anfitrión hace clic en "Siguiente" (o si lo automatizamos, tras X segundos de mostrar resultados pasa solo). Entonces se repite el ciclo para la pregunta 2, 3, etc., hasta agotar todas.

Este bucle Q&A en tiempo real es el núcleo de la experiencia de juego. Utilizaremos comunicaciones en vivo para sincronizarlo (más detalles técnicos de esto en la siguiente sección).

### 4. Finalización y Resultados

**Paso 10: Resultado final.** Al terminar la última pregunta, el sistema calcula los puntajes totales acumulados. Se muestra entonces la **pantalla final** a todos los participantes con el podio de ganadores:

- El jugador con mayor puntuación es el ganador (lo podemos resaltar con un trofeo 🏆).
- Si hay empates en puntos, podríamos desempatarlos por quien tuvo menos tiempo total de respuesta, aunque no es crítico mencionarlo ahora.
- Mostrar los 3 primeros lugares y quizás cada jugador ve su posición/puntos personales.
- Debemos tener un boton "Revisar respuestas" donde cada quien pueda ver en detalle qué respondió y cuál era la correcta junto con explicaciones, fomentando el aprendizaje individual tras el juego.

**Paso 11: Cierre de la sesión.** El anfitrión puede cerrar la sesión, tras lo cual ya ese código/link no aceptará más respuestas (o en caso asincrónico, se marca como finalizado). Los datos del juego (resultados) se pueden guardar para consulta posterior básica, aunque en MVP con mostrarlo al final es suficiente.

**Paso 12: (Opcional) Feedback y continuación.** Podríamos ofrecer al creador la opción de descargar los resultados (ej. en CSV, con quién respondió qué, para análisis interno). Esto es útil para ver brechas de conocimiento. Dado que MVP no incluye un módulo analítico completo, al menos conservaremos los datos en DB para a futuro permitir ver estadísticas, pero no enfocaremos en UI para esto ahora.

## Generación de Contenido mediante IA

El corazón de Cyb3rChallenge es el módulo de generación de desafíos por Inteligencia Artificial. Aquí describimos cómo funcionará este componente desde el punto de vista técnico y de diseño de prompts:

**1. Interpretación del prompt del usuario:** Cuando el usuario ingresa la descripción de lo que quiere (por ejemplo: *“Quiero un desafío sobre las vulnerabilidades más típicas en la gestión de accesos con Okta en entornos AWS”*), el sistema debe analizar ese texto para entender la intención y alcances. Podremos pasar el prompt directamente a la IA, pero es útil extraer primero algunos **parámetros clave**: en el ejemplo, el dominio principal es *IAM*, la tecnología específica es *Okta* integrada con *AWS*, y se menciona *vulnerabilidades típicas* (quizá apuntando a debilidades conocidas). Esta extracción se puede hacer mediante palabras clave o simplemente confiar en la comprensión del lenguaje natural de la IA. Para MVP, asumiremos que el prompt es suficientemente descriptivo y la IA (un modelo de lenguaje grande) lo entenderá sin necesidad de preprocesamiento complejo.

**2. Llamada al modelo de lenguaje (LLM):** Utilizaremos un modelo de IA de última generación (por ejemplo, GPT-4 o similar) accesible vía API. Dado que necesitamos información actualizada, es importante que el modelo tenga **conocimiento reciente**. Existen varias estrategias:

- Usar un modelo que pueda realizar *browsing* o búsqueda en internet en tiempo real, incorporando datos actuales sobre vulnerabilidades (por ejemplo, utilizando un agente que consulte fuentes públicas).
- O proporcionarle al modelo un *contexto* con datos actualizados. Por ejemplo, podríamos mantener una base de conocimiento de vulnerabilidades recientes (feed de CVEs, noticias de ciberseguridad) e inyectar en el prompt algunos de esos datos relevantes.
    
    Para el MVP, podríamos apoyarnos en la API de OpenAI con acceso a plugins/web o en un modelo entrenado recientemente. Si esto no es viable, nos arriesgamos a que el modelo hable de vulnerabilidades conocidas hasta 2021-2022 solamente. Dado que uno de los pilares es estar al día, preferiremos alguna forma de recuperación de información.
    

Una posible arquitectura es implementar un **paso intermedio de búsqueda**:

- El sistema toma el prompt del usuario y formula una o dos consultas de búsqueda (por ejemplo, busca “Okta AWS recent vulnerabilities” en fuentes públicas).
- Extrae algunos resultados (artículos, CVEs) y selecciona fragmentos relevantes.
- Alimenta esos fragmentos como parte del contexto al modelo junto con una instrucción del tipo: *"Con base en la siguiente información, genera un desafío..."*.
    
    Esto se alinea con la idea de **Retrieval-Augmented Generation (RAG)**. Así nos aseguramos de que la IA tenga datos correctos para basar las preguntas. Por ejemplo, si en la búsqueda aparece una vulnerabilidad Okta reciente, la IA podría incorporarla en el escenario o en una pregunta.
    

**3. Prompt de generación estructurado:** Diseñaremos un prompt claro para indicarle al modelo qué formato de salida queremos. Por ejemplo, en pseudo-instrucciones (a ser adaptadas a inglés para el modelo si es necesario):

```
"Eres un asistente que genera desafíos de ciberseguridad.
El usuario ha pedido: <<PROMPTDELUSUARIO>>.
Utiliza información actual y conocimiento experto en seguridad para crear un challenge.
El formato debe ser:
Título: ...
Escenario: ...
Preguntas:1. ... (opciones a, b, c, d, indicando cuál es correcta) ... Explicación: ...2. ... etc.
Incluye de 3 a 5 preguntas, mezcla opción múltiple y alguna de respuesta libre si aplica.
Provee explicaciones breves tras cada respuesta correcta.
Asegúrate de que el contenido sea preciso y relevante al pedido."
```

Ese es solo un ejemplo simplificado. Habría que ajustar detalles, como el idioma de salida (debe coincidir con el del usuario; si el prompt viene en español, pediremos a la IA responder en español). También incluiríamos en el prompt cualquier contexto de búsqueda recuperado, por ejemplo: "*Datos útiles:* (1) Vulnerabilidad X en Okta reportada en 2023 - descripción..., (2) Incidente AWS IAM 2024 - descripción...".

**4. Post-procesamiento de la respuesta:** Una vez la IA devuelve el desafío en formato texto estructurado, el backend lo parseará. Posiblemente la IA entregue el contenido en Markdown (con números, listas, etc., como se le pidió). Tendremos que separar el título, escenario, cada pregunta, opciones, etc., y guardarlos en la base de datos siguiendo el esquema definido. También es un punto de control de calidad: en caso de que la IA no siga perfectamente el formato (lo cual puede ocurrir), aplicaremos correcciones. Por ejemplo, si las enumeraciones no se detectan bien, podríamos reintentar con ajustes al prompt o hacer parsing tolerante a errores.

**5. Revisión y edición humana:** Como última fase, la plataforma muestra el resultado al usuario creador. Este paso es vital porque, al ser contenido generado automáticamente, queremos involucrar al humano para validar. El usuario puede **editar el escenario o preguntas** si nota algo incorrecto o desea ajustarlo a su gusto. Por ejemplo, podría cambiar la formulación de una pregunta, eliminar una opción que le parezca confusa, o agregar algún detalle al escenario. Cualquier cambio se guarda en la base de datos. Si la IA omitió algo importante del prompt original, el usuario podría reformular su pedido y regenerar por completo. Para MVP, soportaremos la regeneración manual (p.ej., un botón “Volver a generar” que simplemente llama de nuevo a la IA con el mismo prompt, esperando un resultado alternativo).

**Precauciones con la IA:**

- Nos aseguraremos de acotar el prompt para que la IA no produzca contenido inapropiado o fuera de contexto. Dado que puede buscar vulnerabilidades reales, podríamos filtrar lenguaje o descripciones muy técnicas que no aporten (queremos un nivel adecuado al equipo objetivo, no un volcado de CVE IDs sin explicación).
- También cuidaremos que no revele directamente la respuesta dentro de la pregunta. Por ejemplo, a veces las IA pueden “filtrar” la respuesta correcta marcándola con algún símbolo. En nuestros tests ajustaremos para que marque claramente cuál es la correcta solo en la estructura interna, no en el texto visible a jugadores. (En el formato de ejemplo arriba, marcamos con **(Correcta)** para propósitos internos, pero en la versión para jugadores esa marca no se mostrará; solo la usaremos en la vista de creador).
- Mantendremos un límite de longitud razonable para que los desafíos no sean novelescos. Un escenario de ~2-3 párrafos y preguntas de 1-3 oraciones está bien. Si la IA genera demasiado texto, podríamos indicarle que recorte.
- Idioma: la IA responderá en el mismo idioma del prompt por defecto. Debemos soportar tanto español como inglés (ya que en seguridad muchos términos son en inglés, quizás algunos prompts estén en inglés). El MVP se enfocará en español y en inglés dado nuestro contexto, pero es bueno tener en mente la multilanguaje a futuro.

En esencia, este módulo de generación permitirá que **cada usuario tenga un challenge único** a la medida de su necesidad, algo imposible de lograr manualmente a escala. Como destaca una herramienta similar, la IA puede *“crear cuestionarios de seguridad específicos para tu organización con escenarios y preguntas basadas en tu industria, amenazas y políticas”* – exactamente el valor que buscamos brindar. Al estructurar bien el prompt y aprovechar información fresca, garantizamos que los desafíos sean **relevantes, realistas y actuales**.

### 5. Haciendo el juego divertido e interactivo

Tener en cuenta que cyb3rChallenge debe lograr lo siguiente:

- “No es un quiz. Es un experiencia **de simulación** de respuesta ante incidentes o vulnerabilidades gamificada para generar aprendizaje y estar preparado”
- “UI principal: **chat lateral (líder + equipos)** + **panel de decisión** (acciones reales).”
- “Cada challenge es un **incidente encadenado**: detectar → contener → erradicar → recuperar.”
- “Debe ser **competitivo**, rápido, social (modo kahoot), pero inmersivo.”
- “Objetivo: que un equipo diga ‘una más’ y que seguridad deje de ser aburrida.”

Además de la secuencia funcional, queremos remarcar algunos detalles de diseño UX/UI para maximizar la diversión:

- **Experiencia “War Room” (diferencial clave):** La pantalla del jugador debe sentirse como una guardia real. A la izquierda se mantiene un **chat tipo Slack** con el líder y equipos (IAM, Observabilidad, Infra) enviando alertas, contexto, updates y snippets de logs. A la derecha se muestra la **consola del incidente** con el estado actual del escenario y la decisión a tomar. Esto reemplaza el formato “pregunta aislada” por una experiencia narrativa encadenada, similar a cómo se trabaja en incident response.
- **Elementos visuales de gamificación (premium, no infantil):** Feedback inmediato al responder, pero no solo ✅/❌: el resultado debe reflejar **impacto real** (“contenés el incidente”, “perdés evidencia”, “el atacante pivotea”). Transiciones sutiles (glow mínimo, animación suave al llegar un nuevo mensaje en el chat, pulso de alerta), una barra/timeline de progreso por etapas (Detect → Contain → Recover), y un cierre con podio/celebración al final (sin abusar de confeti en cada paso).
- **Narrativa continua (escenario encadenado):** Cada challenge es un **caso completo** que evoluciona con cada decisión. El juego comienza con un “brief” corto del incidente (qué se detectó, qué está en riesgo, objetivo), y cada turno agrega nueva información mediante el chat y los artefactos del caso. Esto aumenta la inmersión y hace que el aprendizaje se sienta aplicado y real, no memorístico.
- **Artefactos realistas (sin laboratorios):** Para que sea técnico y práctico sin levantar infraestructura, cada turno puede incluir “evidencia” contextual: snippets de CloudTrail, IAM policies recortadas, timeline de eventos, JSON reducido, screenshots, etc. El jugador decide en base a evidencia, como en la vida real, manteniendo el juego ágil.
- **Competencia amistosa y visible:** Mostrar codenames/avatares, ranking parcial entre etapas (no solo al final) y una puntuación que combine **precisión + velocidad + seguridad de la decisión** (premiar contención efectiva y penalizar acciones riesgosas o destructivas). Esto refuerza que el juego sea desafiante y competitivo, especialmente en sesiones de equipo.
- **Simplicidad ante todo:** No saturar con texto. Las preguntas deben ser concisas. La interfaz debe ser intuitiva incluso para alguien que nunca la usó (si conocen Kahoot, deberán encontrarla familiar). Unirse con un nombre debe ser inmediato, sin registro largo.

---

## 🏗️ Arquitectura de Agentes

### Estructura de Agentes

```
PROJECT MANAGER (Development Orchestrator) ⭐ DIRECTOR
    │
    ├── Reads BACKEND_DEVELOPMENT_GUIDE.md
    ├── Executes plan step by step
    ├── Validates skills before delegating (NEW)
    ├── Coordinates all agents
    ├── Validates progress
    └── Reports to user
    │
    ├── FRONTEND TEAM
    │   ├── frontend-architect (Frontend Lead)
    │   │   ├── @frontend-architecture skill
    │   │   └── Coordinates frontend team
    │   │
    │   ├── ui-designer
    │   │   └── @ui-design skill
    │   │
    │   ├── gamification-specialist
    │   │   └── @gamification skill
    │   │
    │   └── view-builder
    │       └── @component-patterns skill
    │
    ├── BACKEND TEAM
        ├── backend-architect (Backend Lead)
        │   ├── @api-design skill
        │   └── Coordinates all backend agents
        │
        ├── chat-orchestrator ⭐ CRITICAL
        │   ├── @conversational-ui skill
        │   └── Guides user through challenge creation
        │
        ├── research-agent ⭐ CRITICAL
        │   ├── @vulnerability-research skill
        │   └── Fetches current CVEs, incidents, techniques
        │
        ├── ai-llm-specialist ⭐ CRITICAL
        │   ├── @challenge-generation skill
        │   ├── @prompt-engineering skill
        │   ├── @rag-patterns skill
        │   └── Generates challenges using LLMs + research data
        │
        ├── database-specialist
        │   ├── @database-schema skill
        │   ├── @query-optimization skill
        │   └── Prisma + Supabase PostgreSQL
        │
        ├── websocket-specialist
        │   ├── @realtime-communication skill
        │   └── Supabase Realtime (primary)
        │
        ├── integration-specialist
        │   └── @api-integration skill
        │
        ├── cybersecurity-engineer ⭐ NEW
        │   ├── @security-review skill
        │   └── Reviews all code for security
        │
        ├── code-reviewer ⭐ NEW
        │   ├── @code-review skill
        │   ├── @best-practices skill
        │   ├── @consistency-check skill
        │   ├── @code-optimization skill
        │   └── Reviews code quality after phases
        │
        └── git-manager
            └── @git-workflow skill
        │
    └── BUSINESS / STRATEGY
        └── business-strategy-specialist
            └── @business-strategy skill
```

### Skills Registry

All available skills are documented in **formato oficial de Cursor** en `.cursor/skills/{skill-name}/SKILL.md`.

**Referencia rápida**: `.cursor/shared/skills-registry.md`

**Formato**: Cada skill sigue el estándar oficial de Cursor con YAML frontmatter y estructura `SKILL.md`.

**Invocación**: Skills pueden invocarse con `/skill-name` en Cursor chat o ser detectadas automáticamente por el agente.

Before delegating, project-manager verifies agent has required skill by checking `.cursor/skills/` directory.

### Agentes Disponibles

#### Project Manager (Director)

0. **Project Manager** (`project-manager`) ⭐ NEW - DIRECTOR
   - **Role**: Executes development plan, coordinates all agents, tracks progress
   - **Responsibilities**: Plan execution, agent coordination, quality control, progress reporting
   - **Rules**: `.cursor/rules/project-manager.md`
   - **Prompt**: `.cursor/agents/project-manager/prompt.md`
   - **Usage**: `@project-manager start development` or `@project-manager execute plan`
   - **Documentation**: `Documentación/PROJECT_MANAGER_USAGE.md`

#### Frontend Team

1. **Frontend Architect** (`frontend-architect`)
   - **Role**: Coordinates frontend development, ensures consistency
   - **Rules**: `.cursor/rules/frontend-architect.md`
   - **Prompt**: `.cursor/agents/frontend-architect/prompt.md`

2. **UI Designer** (`ui-designer`)
   - **Role**: Designs UI/UX following Jony Ive minimalist style
   - **Rules**: `.cursor/rules/ui-designer.md`
   - **Prompt**: `.cursor/agents/ui-designer/prompt.md`

3. **Gamification Specialist** (`gamification-specialist`)
   - **Role**: Implements gamification elements (points, leaderboards)
   - **Rules**: `.cursor/rules/gamification-specialist.md`
   - **Prompt**: `.cursor/agents/gamification-specialist/prompt.md`

4. **View Builder** (`view-builder`)
   - **Role**: Builds React components and pages
   - **Rules**: `.cursor/rules/view-builder.md`
   - **Prompt**: `.cursor/agents/view-builder/prompt.md`

#### Backend Team

5. **Backend Architect** (`backend-architect`)
   - **Role**: Coordinates backend development, designs APIs
   - **Rules**: `.cursor/rules/backend-architect.md`
   - **Prompt**: `.cursor/agents/backend-architect/prompt.md`

6. **Chat Orchestrator** (`chat-orchestrator`) ⭐ NEW
   - **Role**: Guides users through conversational challenge creation
   - **Rules**: `.cursor/rules/chat-orchestrator.md`
   - **Prompt**: `.cursor/agents/chat-orchestrator/prompt.md`

7. **Research Agent** (`research-agent`) ⭐ CRITICAL
   - **Role**: Gathers current cybersecurity intelligence
   - **Rules**: `.cursor/rules/research-agent.md`
   - **Prompt**: `.cursor/agents/research-agent/prompt.md`

8. **AI/LLM Specialist** (`ai-llm-specialist`) ⭐ CRITICAL
   - **Role**: Generates challenges using LLMs with RAG
   - **Rules**: `.cursor/rules/ai-llm-specialist.md`
   - **Prompt**: `.cursor/agents/ai-llm-specialist/prompt.md`

9. **Database Specialist** (`database-specialist`)
   - **Role**: Manages database schema, migrations, queries
   - **Rules**: `.cursor/rules/database-specialist.md`
   - **Prompt**: `.cursor/agents/database-specialist/prompt.md`

10. **WebSocket Specialist** (`websocket-specialist`)
    - **Role**: Implements real-time communication (Supabase Realtime)
    - **Rules**: `.cursor/rules/websocket-specialist.md`
    - **Prompt**: `.cursor/agents/websocket-specialist/prompt.md`

11. **Integration Specialist** (`integration-specialist`)
    - **Role**: Handles API integrations
    - **Rules**: `.cursor/rules/integration-specialist.md`
    - **Prompt**: `.cursor/agents/integration-specialist/prompt.md`

12. **Cybersecurity Engineer** (`cybersecurity-engineer`)
    - **Role**: Reviews code and architecture for security vulnerabilities
    - **Rules**: `.cursor/rules/cybersecurity-engineer.md`
    - **Prompt**: `.cursor/agents/cybersecurity-engineer/prompt.md`

13. **Code Reviewer** (`code-reviewer`) ⭐
    - **Role**: Reviews code quality, best practices, consistency, and optimization after phases
    - **Rules**: `.cursor/rules/code-reviewer.md`
    - **Prompt**: `.cursor/agents/code-reviewer/prompt.md`
    - **Skills**: @code-review, @best-practices, @consistency-check, @code-optimization, @security-review (collaborative)

14. **Git Manager** (`git-manager`)
    - **Role**: Manages Git workflow, PRs, branches
    - **Rules**: `.cursor/rules/git-manager.md`
    - **Prompt**: `.cursor/agents/git-manager/prompt.md`

#### Business / Strategy

15. **Business Strategy Specialist** (`business-strategy-specialist`)
    - **Role**: Business plan, token/API billing, monetization, profit model
    - **Rules**: `.cursor/rules/business-strategy-specialist.md`
    - **Prompt**: `.cursor/agents/business-strategy-specialist/prompt.md`

### Cómo Usar los Agentes

#### Invocar Agentes

**IMPORTANTE**: Usa los templates de invocación de `.cursor/shared/invocation-templates.md` para invocaciones precisas.

```bash
# Frontend
"@frontend-architect diseña el layout War Room"
"@gamification-specialist implementa sistema de puntos"
"@ui-designer revisa el diseño de la landing page"

# Project Manager (Director)
"@project-manager start development"
"@project-manager execute plan from BACKEND_DEVELOPMENT_GUIDE.md"
"@project-manager status"
"@project-manager continue"

# Backend
"@chat-orchestrator diseña flujo conversacional de creación"
"@research-agent busca CVEs recientes sobre AWS IAM"
"@ai-llm-specialist genera challenge con datos de research"
"@database-specialist crea schema de challenges"
"@websocket-specialist implementa eventos de War Room"
"@cybersecurity-engineer revisa seguridad del código"
"@code-reviewer revisa todos los cambios de la Fase X"

# Business / Strategy
"@business-strategy-specialist crea el plan de negocio con billing de tokens"
```

#### Coordinación entre Agentes

```bash
# Coordinar múltiples agentes
"@backend-architect coordina el flujo completo de generación
involucrando chat, research, y ai-llm"

# Delegar tareas
"@frontend-architect delega a @view-builder la creación de
la página de resultados"
```

#### Verificar Skills Antes de Invocar

El project-manager ahora verifica skills automáticamente. Para invocaciones manuales:

1. Revisa `.cursor/shared/skills-registry.md`
2. Verifica que el agente tiene la skill necesaria
3. Usa templates de `.cursor/shared/invocation-templates.md`

Para workflows detallados y ejemplos de delegación, ver `Documentación/AGENTS_WORKFLOWS.md`.
Para templates de invocación, ver `.cursor/shared/invocation-templates.md`.
Para protocolo de coordinación, ver `.cursor/shared/agent-coordination-protocol.md`.

### Configuración Cursor

La estructura del proyecto sigue las prácticas sugeridas por Cursor: **Rules** (`.cursor/rules/` con frontmatter `description` y `alwaysApply`), **Skills** (`.cursor/skills/<nombre>/SKILL.md`) y este **AGENTS.md**. Detalle en `.cursor/ESTRUCTURA_CURSOR.md`.

---

Tenemos que lograr que los usuarios después de cada challenge se sientan más preparados para cualquier tipo de incidente que pueda surgir.