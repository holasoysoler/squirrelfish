# Teoría de diseño de juegos — base factual para loops y mecánicas

> Investigación para las páginas de *gameplay loops* y mecánicas del sitio.
> **Fecha de verificación:** 2026-12-25. Todas las URL de este documento se abrieron y leyeron en esa fecha salvo que se indique lo contrario.
>
> **Convención:** **[HECHO]** = dato o cita literal tomada de la fuente enlazada. **[INTERP.]** = síntesis o clasificación nuestra, no atribuible a una fuente. Las citas en inglés son literales; las traducciones son nuestras.
> **Nota de método:** `boardgamegeek.com/wiki/page/glossary` no devolvió contenido (render JS, solo cabecera); se sustituyó por `boardgamegeek.com/wiki/page/mechanism`, que sí es legible y contiene las definiciones de los mecanismos citados.

---

## 1. Marco MDA (Mechanics, Dynamics, Aesthetics) — [HECHO]

- **Referencia:** Robin Hunicke, Marc LeBlanc y Robert Zubek, *MDA: A Formal Approach to Game Design and Game Research*, 2004 (taller *Game Design and Tuning Workshop*, GDC San José 2001-2004). PDF: <https://users.cs.northwestern.edu/~hunicke/MDA.pdf>
- **Definiciones literales (p. 2):**
  - "Mechanics describes the particular components of the game, at the level of data representation and algorithms."
  - "Dynamics describes the run-time behavior of the mechanics acting on player inputs and each others' outputs over time."
  - "Aesthetics describes the desirable emotional responses evoked in the player, when she interacts with the game system."
- **Las 8 estéticas (taxonomía del paper, p. 2):** 1. Sensation (sense-pleasure), 2. Fantasy (make-believe), 3. Narrative (drama), 4. Challenge (obstacle course), 5. Fellowship (social framework), 6. Discovery (uncharted territory), 7. Expression (self-discovery), 8. Submission (pastime).
- **Matiz importante:** el paper dice "This includes but is not limited **to** the taxonomy listed here": las 8 estéticas son una lista abierta, no una lista cerrada.
- **Perspectivas (p. 2):** el diseñador va de Mechanics → Dynamics → Aesthetics; el jugador, al revés: "aesthetics set the tone, which is born out in observable dynamics and eventually, operable mechanics".
- **Ejemplos del paper:** Charades = Fellowship, Expression, Challenge; Quake = Challenge, Sensation, Competition, Fantasy; The Sims = Discovery, Fantasy, Expression, Narrative; Final Fantasy = Fantasy, Narrative, Expression, Discovery, Challenge, Submission.

---

## 2. Daniel Cook — *The Chemistry of Game Design* (2007) y *Loops and Arcs* (2012) — [HECHO]

- **URLs:** entrada original de Lost Garden (19-jul-2007): <https://lostgarden.com/2007/07/19/the-chemistry-of-game-design/> · versión reeditada y completa (13-mar-2021, la consultada): <https://lostgarden.com/2021/03/13/the-chemistry-of-game-design-2/> · versión en Game Developer (Gamasutra original): <https://www.gamedeveloper.com/design/the-chemistry-of-game-design>
- **Modelo de jugador (literal):** "The player is an entity that is driven, consciously or subconsciously, to learn new skills high in perceived value. They gain pleasure from successfully acquiring skills."
- **Idea central (literal):** "The sensation that gamers term 'fun' is derived from the act of mastering knowledge, skills and tools."
- **Interaction loop (5 pasos):** Decision → Action → Simulation → Feedback → Modeling. El átomo "is often looped through multiple times before the user understands what it teaches"; el ejemplo que usa es aprender a saltar en Mario.
- **Skill chain:** "The skill from one atom feeds into the actions of another atom further down the chain." Los jugadores encadenan átomos movidos por el valor percibido de la siguiente habilidad; no pueden prever el valor de una habilidad a más de "a couple atoms down the chain".
- **Estados:** mastered, partially mastered, unexercised, active ("also known as the Grind") y burned out. El *burnout* temprano bloquea ramas de la cadena; el tardío devalúa habilidades anteriores.
- **Loops and Arcs (30-abr-2012):** <https://lostgarden.com/2012/04/30/loops-and-arcs/>
  - "These loops are fractal and occur at multiple levels and frequencies throughout a game."
  - "Nested, dependent loops yields complex feedback loops and unexpected dynamics."
  - "An arc is a broken loop you exit immediately." Los arcos sirven para información preprocesada (narrativa, niveles); los loops, para *mastery* y valor recurrente.
  - "Loops tend to deliver value through the act of being exercised."

---

## 3. Sid Meier — "a series of interesting decisions" — [HECHO + cautela de origen]

- **Cita canónica (tal como la reporta la cobertura de su charla):** "Games are a series of interesting decisions," says Firaxis' Sid Meier. Fuente: Leigh Alexander, *GDC 2012: Sid Meier on how to see games as sets of interesting decisions*, Game Developer, 7-mar-2012: <https://www.gamedeveloper.com/design/gdc-2012-sid-meier-on-how-to-see-games-as-sets-of-interesting-decisions>
- **Qué hace interesante una decisión (según la charla):** que no sea aleatoria ni obvia; que implique un *tradeoff* (ejemplo: espada cara vs. manejo); que sea situacional; que sea persistente; que el jugador tenga información suficiente; y que existan decisiones de corto vs. largo plazo. Meier también cita el escenario "risk-versus-reward" y el error de "just move on" sin feedback.
- **Origen exacto:** no está documentado con precisión. The Strategy Bridge (reseña de la memoria, 11-ene-2022) escribe: "While the origins of the quote are a bit mystifying even to Meier, he decided to embrace the idea over a series of talks and an entire chapter in his autobiography dives into the issue." <https://thestrategybridge.org/the-bridge/2021/1/11/reviewing-sid-meiers-lessons-in-game-design-civilization-and-wargames>
- **Memoria:** Sid Meier, *Sid Meier's Memoir!: A Life in Computer Games*, W. W. Norton, 2020. La ficha del editor lo presenta como "philosophy that a video game should be 'a series of interesting decisions'": <https://wwnorton.com/books/9781324005872>
- **[INTERP.]** En el sitio: atribuir la frase a Meier y a su charla de GDC 2012, sin afirmar que fue la primera vez que la dijo ni una fecha anterior concreta.

---

## 4. Jesse Schell — *The Art of Game Design: A Book of Lenses* — [HECHO]

- **Ediciones (datos bibliográficos):** 1.ª ed. 2008; 2.ª ed. 2014 (A K Peters/CRC Press, Taylor & Francis); 3.ª ed. 2019, ©2020, 652 pp. (Routledge/A K Peters; Google Books registra 31-jul-2019). Fichas: <https://www.routledge.com/The-Art-of-Game-Design-A-Book-of-Lenses-Third-Edition/Schell/p/book/9781138632059> · <https://www.taylorfrancis.com/books/mono/10.1201/b17723/art-game-design-jesse-schell>
- **Idea de "lens" (definición de la web oficial de Schell Games):** "A Lens is a cognitive framework—essentially a specific perspective or a mental checklist." La misma página describe la metodología como "over 100 distinct perspective filters (such as the Lens of Community, the Lens of Challenge, or the Lens of Economy)". <https://schellgames.com/art-of-game-design>
- **Formato:** el libro se organiza en capítulos sobre el proceso de diseño con "lentes" (preguntas) intercaladas; existe un *Deck of Lenses* físico y una app complementaria (misma página).
- **Cautela:** no hemos verificado número exacto de lentes de una edición concreta ni el texto de una lente específica; la web oficial solo dice "over 100". No citar páginas del libro sin la edición delante.
- **Loop/experience en Schell:** no lo hemos verificado en el texto del libro, así que **no** atribuirle una definición de "core loop". Para loops, usar las fuentes de §6.

---

## 5. Raph Koster — *A Theory of Fun for Game Design* — [HECHO]

- **Ediciones:** 1.ª ed. Paraglyph Press, 2004; 2.ª ed. revisada del 10.º aniversario, O'Reilly Media, noviembre de 2013 (≈300 pp., a color, prólogo de Will Wright). Web del libro: <https://www.theoryoffun.com/> · ficha O'Reilly: <https://www.oreilly.com/library/view/theory-of-fun/9781449363208/>
- **Tesis central:** el "fun" va ligado al aprendizaje y al reconocimiento de patrones; los juegos son sistemas que nos enseñan patrones. Frase célebre: "Fun is just another word for learning." Se cita como p. 46 de la 1.ª ed. (Paraglyph, 2004), según <https://quote.org/quote/fun-is-just-another-word-for-learning-1047300>; aparece también en la portada de su charla/repaso *Theory of Fun: 10 Years Later* (PDF): <https://www.raphkoster.com/wp-content/uploads/2026/07/Theory-of-Fun-10-Years-Later.pdf>
- **Matiz de la formulación:** en ese mismo PDF Koster repasa que su frase inicial fue "fun is the emotional response to learning" y que la versión breve quedó como "Fun is just another word for learning." (la extracción de texto del PDF es ambigua sobre quién dice cada línea; tratarlo como paráfrasis del propio Koster, no como cita de una tercera persona).
- **Otra cita del PDF (p. 13):** "Fun in games arises out of mastery. It arises out of comprehension. It is the act of solving puzzles that makes games fun. With games, learning is the drug."

---

## 6. Game loops: core loop, loops anidados, game loop vs. engine loop

| Término | Qué es | Fuente verificada |
|---|---|---|
| **Game loop / engine loop** (programación) | Bucle de código que corre continuamente: procesa input sin bloquear, actualiza estado y renderiza, controlando el ritmo con el tiempo. **[HECHO]** | Robert Nystrom, *Game Programming Patterns*, cap. "Game Loop": <https://gameprogrammingpatterns.com/game-loop.html> — "A game loop runs continuously during gameplay. Each turn of the loop, it processes user input without blocking, updates the game state, and renders the game. It tracks the passage of time to control the rate of gameplay." |
| **Engine vs. library** | "With libraries, you own the main game loop and call into the library. An engine owns the loop and calls into your code." **[HECHO]** | Misma página de *Game Programming Patterns*. |
| **Core loop** (diseño) | Ciclo corto y repetible de acciones significativas que domina el momento a momento. **[HECHO]** | GameDesign.gg, "Core Loop": <https://gamedesign.gg/glossary/core-loop/> — "The core loop is the smallest repeated cycle of meaningful actions in a game". |
| **Core gameplay loop** (diseño) | "The core gameplay loop is the primary system or set of mechanics that someone is going to spend doing in your game." Se mide en minutos, no en horas. **[HECHO]** | Josh Bycer, *The Importance of a Well Defined Core Gameplay Loop*, Game Developer, 6-mar-2020: <https://www.gamedeveloper.com/design/the-importance-of-a-well-defined-core-gameplay-loop> |
| **Loops anidados / fractales** | Los loops existen a varios niveles y frecuencias; anidar loops dependientes produce dinámicas complejas. **[HECHO]** | Lost Garden, *Loops and Arcs* (2012), ver §2. |
| **Meta loop** | Capa de progresión/colección/objetivos que envuelve al core loop y da dirección a largo plazo ("why come back tomorrow?"). **[HECHO]** | GameDesign.gg, "Meta Loop": <https://gamedesign.gg/glossary/meta-loop/> |
| **Feedback loop** | Regla por la que la salida de un sistema cambia su propia entrada; positiva amplifica ventaja, negativa la frena. **[HECHO]** | Machinations, *Selected feedback loop models*: <https://machinations.io/selected-models/feedback-loops> |
| **Core loop ≠ feedback loop** | "A core game loop is the cycle of actions a player repeats, such as play, earn and upgrade. A feedback loop describes how the outputs of a cycle change its own inputs." **[HECHO]** | Machinations, FAQ de la misma página. |

- **[INTERP.]** Para el sitio: llamar **engine loop** al bucle de código del motor (input/update/render) y **core loop** al bucle de diseño (acción → feedback → recompensa/cambio de estado → repetición). Son capas distintas que suelen confundirse por compartir la palabra "loop".
- **[INTERP.]** Un juego idle/incremental encaja en esta estructura como core loop muy corto (comprar/mejorar) + meta loop de progresión larga; los loops de producción se anidan dentro del loop de economía (ver §7).

---

## 7. Taxonomía de bloques de mecánicas

> La agrupación en "bloques" es **[INTERP.]**; cada término y definición van con fuente. Sirve para etiquetar juegos, no como canon académico.

| Bloque | Definición / término | Fuente y ejemplo |
|---|---|---|
| **Recursos y economía** | "taps" (fuentes que dan recursos) y "sinks" (sumideros donde se gastan); la economía es el sistema de distribución, adquisición y gasto de recursos. **[HECHO]** | Machinations, *What is game economy design*: <https://machinations.io/articles/what-is-game-economy-design> · ejemplos: monedas, XP, materiales; loops positivos/negativos en <https://machinations.io/selected-models/feedback-loops> |
| **Progresión** | Crecimiento persistente que trasciende la sesión: niveles, mejoras, colecciones, ligas. **[HECHO]** | GameDesign.gg, "Meta Loop" (arriba); Bycer pregunta por "what kind of permanent progress has been achieved?" |
| **Riesgo-recompensa** | "The design pattern of offering greater payoffs for accepting greater danger, making caution versus greed a continuous player decision." **[HECHO]** | GameDesign.gg, "Risk/Reward": <https://gamedesign.gg/glossary/risk-reward/> · Meier lo llama "risk-versus-reward scenario" (GDC 2012) |
| **Cooldowns / timers** | Una habilidad queda no disponible un intervalo fijo tras usarse; se raciona por tiempo, no por gasto de recurso. **[HECHO]** | Game Mechanic Compendium, "Cooldowns" (entrada marcada *Unverified* por el propio sitio): <https://compendium.tallmove.com/mechanics/cooldowns> · GameDesign.gg "Active Skill" menciona cooldown: <https://gamedesign.gg/glossary/active-skill/> · ejemplos: WoW, Magic (tap), LoL |
| **Combos** | "A small set of cards (usually two, sometimes three) whose interaction is particularly strong, especially if the cards are individually weak but together can become a game-winning strategy." **[HECHO]** | Dominion Strategy Glossary: <https://dominionstrategy.com/glossary/> · en videojuegos, secuencias de acciones que se encadenan; usar como ejemplo de sinergia, no como definición universal |
| **RNG / pity** | Pity: "A guarantee that caps bad luck in random reward systems: after enough failed attempts, the rare outcome becomes certain or dramatically more likely." **[HECHO]** | GameDesign.gg, "Pity System": <https://gamedesign.gg/glossary/pity-system/> · "Variable Ratio Schedule": <https://gamedesign.gg/glossary/variable-ratio-schedule/> · modelos de gacha/pity: <https://machinations.io/selected-models/reward-systems> |
| **Draft / set collection** | Drafting: "Players select cards from a subset of the available cards to form a deck or hand or to select the next card to play." Set collection: "Players seek prescribed combinations of items, such as three-of-a-kind. Turning in sets typically yields rewards or fulfills a victory condition." **[HECHO]** | BoardGameGeek, "mechanism": <https://boardgamegeek.com/wiki/page/mechanism> · ejemplos: 7 Wonders, Mage Knight; Gin Rummy, Lords of Waterdeep |
| **Engine-building** | "Players assemble interlocking capabilities over the course of play so that each unit of input yields increasing output, converting early investment into late-game acceleration." **[HECHO]** | Game Mechanic Compendium, "Engine Building" (*Verified* en el sitio): <https://compendium.tallmove.com/mechanics/engine-building> · BGG "Deck/Pool Building" describe construir un "engine" |
| **Push-your-luck** | "Games where you repeat an action (or part of an action) until you decide to stop due to increased (or not) risk of losing points or your turn." **[HECHO]** | BoardGameGeek, "mechanism" (Press your Luck) · ejemplos: Incan Gold, Ra; también "Can't Stop, Blackjack" en GameDesign.gg Risk/Reward |

- **Nota sobre el compendio:** `compendium.tallmove.com` es un catálogo terciario con estado de verificación por entrada; la de *Cooldowns* figura como *Unverified* y la de *Engine Building* como *Verified*. Citarlo con esa cautela o preferir BGG/GameDesign.gg cuando exista.
- **RNG:** no hemos leído una entrada dedicada de un diccionario de diseño; describirlo como aleatoriedad de entrada (dados/barajas) vs. de salida (tiradas de daño/drop) es **[INTERP.]** salvo donde la fuente hable de "variable ratio" o "odds".
- **Límite:** esta taxonomía no es exhaustiva ni excluyente; un mismo juego suele combinar varios bloques (p. ej. idle = engine-building + economía + progresión + timers).

---

## 8. Fuentes clave (todas abiertas el 2026-12-25)

1. Hunicke, LeBlanc, Zubek — *MDA* (2004): <https://users.cs.northwestern.edu/~hunicke/MDA.pdf>
2. Cook — *The Chemistry of Game Design* (2007/2021): <https://lostgarden.com/2021/03/13/the-chemistry-of-game-design-2/>
3. Cook — *Loops and Arcs* (2012): <https://lostgarden.com/2012/04/30/loops-and-arcs/>
4. Alexander — *Sid Meier on interesting decisions* (GDC 2012): <https://www.gamedeveloper.com/design/gdc-2012-sid-meier-on-how-to-see-games-as-sets-of-interesting-decisions>
5. Schell Games — *The Art of Game Design* (web oficial): <https://schellgames.com/art-of-game-design>
6. Koster — web oficial y *10 Years Later*: <https://www.theoryoffun.com/> · <https://www.raphkoster.com/wp-content/uploads/2026/07/Theory-of-Fun-10-Years-Later.pdf>
7. Nystrom — *Game Programming Patterns*, "Game Loop": <https://gameprogrammingpatterns.com/game-loop.html>
8. Bycer — *Core Gameplay Loop* (Game Developer, 2020): <https://www.gamedeveloper.com/design/the-importance-of-a-well-defined-core-gameplay-loop>
9. GameDesign.gg — glosario (Core Loop, Meta Loop, Risk/Reward, Pity, Variable Ratio): <https://gamedesign.gg/glossary/>
10. BoardGameGeek — *mechanism*: <https://boardgamegeek.com/wiki/page/mechanism>
11. Machinations — economía, feedback loops y reward systems: <https://machinations.io/articles/what-is-game-economy-design> · <https://machinations.io/selected-models/feedback-loops> · <https://machinations.io/selected-models/reward-systems>
12. GDC Vault — *The "Turducken" Method... Compulsion Loops*: <https://www.gdcvault.com/play/1014958/The-Turducken-Method-of-Game> (solo resumen indexado; no transcrito aquí)

---

## 9. Citas seguras para usar en el sitio

1. "Mechanics describes the particular components of the game, at the level of data representation and algorithms." — Hunicke, LeBlanc & Zubek, *MDA* (2004), p. 2.
2. "Aesthetics describes the desirable emotional responses evoked in the player, when she interacts with the game system." — *MDA* (2004), p. 2.
3. "The player is an entity that is driven, consciously or subconsciously, to learn new skills high in perceived value." — Daniel Cook, *The Chemistry of Game Design* (2007).
4. "These loops are fractal and occur at multiple levels and frequencies throughout a game." — Daniel Cook, *Loops and Arcs* (2012).
5. "An arc is a broken loop you exit immediately." — Daniel Cook, *Loops and Arcs* (2012).
6. "Fun is just another word for learning." — Raph Koster, *A Theory of Fun for Game Design* (2004).
7. "Games are a series of interesting decisions." — Sid Meier, charla GDC 2012 (reportada por Leigh Alexander, Game Developer; atribución amplia, primer origen no documentado).
8. "A Lens is a cognitive framework—essentially a specific perspective or a mental checklist." — Schell Games, web oficial de *The Art of Game Design*.
9. "A game loop runs continuously during gameplay. Each turn of the loop, it processes user input without blocking, updates the game state, and renders the game." — Robert Nystrom, *Game Programming Patterns*, "Game Loop".
10. "A core game loop is the cycle of actions a player repeats, such as play, earn and upgrade. A feedback loop describes how the outputs of a cycle change its own inputs." — Machinations, *Selected feedback loop models* (FAQ).
**Traducciones breves (opcionales, no literales):** (2) "La estética describe las respuestas emocionales deseables que evoca el juego en quien juega"; (3) "El jugador es una entidad impulsada a aprender nuevas habilidades de alto valor percibido"; (4) "Estos loops son fractales y aparecen en múltiples niveles y frecuencias"; (9) "Un game loop corre continuamente: procesa input sin bloquear, actualiza el estado y renderiza"; (10) "El core loop es el ciclo de acciones que el jugador repite (jugar, ganar, mejorar); el feedback loop describe cómo la salida de un ciclo modifica su propia entrada".

---

## 10. Cautelas y afirmaciones que evitar

- **No** decir que las 8 estéticas de MDA son la lista completa: el paper las presenta como taxonomía abierta ("includes but is not limited to").
- **No** dar una fecha/lugar de nacimiento de la frase de Meier; solo la atribución y su uso en GDC 2012 y en la memoria de 2020.
- **No** atribuir a Schell una definición textual de "core loop" sin verificar la edición; su aportación segura es el método de lentes ("over 100").
- **No** presentar "fun is just another word for learning" como la única formulación de Koster: él mismo la trata como versión breve de "fun is the emotional response to learning".
- **No** citar `boardgamegeek.com/wiki/page/glossary` como leída: no renderizó; las definiciones de BGG vienen de `.../page/mechanism`.
- **No** tratar `compendium.tallmove.com` como fuente primaria (catálogo abierto con estados *Verified/Unverified*), ni usar el PDF de *10 Years Later* para la paginación de la 1.ª edición: la p. 46 procede de quote.org (secundaria).
