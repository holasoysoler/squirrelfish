# Informe de validación independiente — PICO-8, Godot 4 y zine de MBoffin

**Fecha:** 2026-12-25
**Alcance:** `src/content/pico8.html`, `src/content/godot.html`, `src/content/zine.html`.
**Fuentes de contraste:**
- `research/pico8.md` (digest del manual PICO-8 v0.2.7) y el manual oficial v0.2.7 en línea (`https://www.lexaloffle.com/dl/docs/pico-8_manual.html`), más `pico8wiki.com` y el hilo de Lexaloffle `?pid=43440` para semántica concreta de Lua/booleanos.
- `research/godot.md` (digest de `godot-docs` rama `master`, consulta 2026-12-25) y `docs.godotengine.org/en/stable` para comprobaciones puntuales.
- `research/zine.md`, el PDF `research/zine/Gamedev_with_PICO-8_1.pdf` (texto extraído) y los 25 carts `research/zine/samples/zine01/*.p8.png` + su Lua en `research/zine/code/`. Los `.p8.png` se decodificaron con un script propio (PIL) para comprobar el `__gfx__` cuando fue necesario.

**Método:** lectura completa de las tres páginas; contraste afirmación por afirmación contra los digests y las fuentes primarias; análisis estático de todos los fragmentos Lua/GDScript/GLSL; decodificación de carts del zine para verificar afirmaciones sobre su contenido. No se ejecutó PICO-8 ni Godot (ver §4).

---

## 1. Resumen ejecutivo

**Estado global: NO APTA en el estado actual.** El contenido es mayoritariamente fiel y está bien trazado (más de 20 comprobaciones que pasan por página, §3), pero hay **4 hallazgos CRÍTICO** que rompen código descargable o prometen comportamiento falso, y **5 MAYOR** de atribución/omisión. Son corregibles de forma localizada; tras aplicar los cambios obligatorios del §5 el veredicto puede pasar a **APTA CON CORRECCIONES**.

| Página | CRÍTICO | MAYOR | MENOR | OK-NOTA |
|---|---:|---:|---:|---:|
| `src/content/pico8.html` | 3 | 3 | 6 | 7 |
| `src/content/zine.html` | 1 | 2 | 4 | 4 |
| `src/content/godot.html` | 0 | 0 | 2 | 2 |
| **Total** | **4** | **5** | **12** | **13** |

**Lo que bloquea la aprobación (resumen):**
1. `btn(1)-btn(0)` en seis recetas PICO-8 descargables: en PICO-8 los booleanos no se convierten a número; el cart falla en ejecución.
2. Las tablas de `pal(tabla,1)` (`dia`, `tarde`, `noche`) están escritas 0-based; PICO-8 exige el color 0 al final. Todos los colores se desplazan un índice.
3. El halo con `fillp(p25) circfill(...,0)` no usa el bit de transparencia y dibuja discos negros sólidos; además la densidad acumulada no es 97 % sino ~91 %.
4. El cart de corrutinas del zine llama a `cocreate(move)` antes de definir `move`; el cart falla al arrancar.
5. Atribuciones incorrectas al zine (sonidos de victoria/derrota intercambiados, motor con `sfx(3,2)` en vez de `sfx(0)`), y el cart `gameloop.p8.png` sí incluye el sprite 1 aunque la página diga lo contrario.

---

## 2. Hallazgos por página

> Severidades: **CRÍTICO** = error factual/API que induce a error; **MAYOR** = afirmación sin respaldo o atribución incorrecta; **MENOR** = precisión/ambigüedad; **OK-NOTA** = verificado con matiz (no bloquea).

### 2.1 `src/content/pico8.html`

| severidad | archivo:línea aprox. | afirmación | problema | evidencia/fuente | corrección propuesta |
|---|---|---|---|---|---|
| **CRÍTICO** | `pico8.html:264-265, 362, 509-510, 612-613, 705-706, 801-802` | `local dx=btn(1)-btn(0)` y `dy=btn(3)-btn(2)` (y `mx=(btn(1)-btn(0))*1.6`) en p8-move, p8-jump, p8-tiles, p8-camera, p8-anim y p8-shoot; los seis tienen botón «Descargar .p8». | En PICO-8 `btn()` devuelve `true`/`false`; restar booleanos **no** da 0/1, lanza error de ejecución. Los seis carts generados por `runtime.js` fallan en el primer `_update`. | Manual v0.2.7 §4: «Types in Lua are numbers, strings, booleans and tables»; «When used as part of an arithmetic expression, string values are converted to numbers» (solo strings). PICO-8 se compila con Lua 5.2 (`pico-8_manual.html`, cabecera). pico8wiki Lua: «Arithmetic operators take numbers as arguments». Hilo Lexaloffle `?pid=43440`: error real «attempt to perform arithmetic on a boolean value». pancelor, *sizecoding PICO-8 movement*: usa `tonum()` para «do math on the bools directly». | `local dx=(btn(1) and 1 or 0)-(btn(0) and 1 or 0)` (o `tonum(btn(1))-tonum(btn(0))`) y análogo para `dy`/`mx`. |
| **CRÍTICO** | `pico8.html:94-95, 899-901, 943` | `noche={0,1,2,1,4,5,5,6,2,10,7,3,1,2,8,13}` (y `dia`, `tarde`); comentarios «cielo 12->1, sol 10->7, hierba 11->3...» y «el cielo azul (12) se ve como azul oscuro (1) de noche, el sol amarillo (10) como blanco (7) y la ventana naranja (9) como amarillo brillante (10)». | Las tres tablas están escritas como `{c0,c1,…,c15}` (0-based). `PAL(TBL,1)` interpreta `tbl[1]` como destino del color 1 y `tbl[16]` como color 0; por tanto todo se desplaza un índice: `dia` identidad mapea 1→0, 12→11…; `noche` mapea 0→13 (negro a índigo), 12→3 (no 1), 10→10 (no 7), 9→2 (no 10). Contradice la propia línea 84. | Manual v0.2.7 §6.2 Graphics → PAL: «Because table indexes start at 1, colour 0 is given at the end in this case»; ejemplo `PAL({1,1,5,5,5,6,7,13,6,7,7,6,13,6,7,1}, 1)`. La línea 84 de la página dice correctamente «el índice 0 va al final». | Girar cada tabla a la convención PICO-8: `dia={1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,0}`, `tarde={1,2,2,4,5,6,15,8,10,9,3,13,2,8,14,0}`, `noche={1,2,1,4,5,5,6,2,10,7,3,1,2,8,13,0}`. Corregir los comentarios de línea 95 y 943 si se mantienen. |
| **CRÍTICO** | `pico8.html:986-991, 1005` | «Halo de luz por capas… Donde la trama es 0 NO se pinta»; `fillp(p25) circfill(64,64,34,0)` (y p50/p75 con color 0); «4 bandas de densidad: 25% → 62% → 97% → sólido». | Sin el bit de transparencia (`0b0.1` = +0.5) y con `col=0`, tanto el color principal como el segundo son 0 (negro): se pintan discos negros sólidos, no capas transparentes. Aun con transparencia, 25 % + 50 % del resto + 75 % del resto = 25 % → 62,5 % → **90,6 %**, no 97 %. | Manual v0.2.7 §6.2 FILLP: «To specify a second colour… use the high bits of any colour parameter» (`0x4E` = brown and pink); «0b0.100 Transparency: When this bit is set, the second colour is not drawn»; ejemplo `FILLP(0b0011001111001100.1)`. pico8wiki Fillp: los 4 bits bajos del color son el color «off» (0 = negro). | Usar el bit de transparencia y un color visible: `fillp(p25+0.5) circfill(64,64,34,10)` (y `p50+0.5`, `p75+0.5` con el mismo color, o 7); núcleo `fillp(0) circfill(64,64,12,10)`. Cambiar «97%» por «~91%». |
| **MAYOR** | `pico8.html:366-370, 433` (y referencia en `pico8.html:219`) | «Saltar con `btnp` + estado, no con `btn`: `btnp` repite a los 15 frames; como el salto solo se acepta con suelo/coyote, la repetición no dispara saltos fantasma. El estado `pressed` evita además gastar el buffer dos veces.» p8-input: «usa un `btnp()` con estado (como en la receta de salto)». | El código usa `local pressed=btnp(4)`, que **sí** incluye la auto-repetición. Al mantener Z, la repetición (frame 15 y luego cada 4) recarga `p.buf=BUFFER` en el aire; al aterrizar (`p.coyote>0` y `p.buf>0`) se dispara otro salto automáticamente. Además `pressed` no es un estado de flanco, por lo que la receta no implementa lo que p8-input recomienda. | Manual v0.2.7 §6.4 BTNP: «It also repeats after 15 frames, returning true every 4 frames after that». La propia página lo advierte en `pico8.html:219`: «si mantienes Z, ¡saltaría otra vez al aterrizar!». Trayectoria del salto: `JUMP=-4.6`, `G=0.32` → ~29 frames de vuelo, suficiente para que la repetición de frame 27 recargue el buffer antes de aterrizar. | Detectar flanco con estado persistente: `local down=btn(4); local pressed=down and not p.jump_held; p.jump_held=down` y usar `pressed` solo para recargar `p.buf`/saltar con suelo; o `poke(0x5f5c,255)` si se acepta desactivar la repetición global. Ajustar la frase de p8-input a la receta real. |
| **MAYOR** | `pico8.html:1039-1041` | Comentario en `audio_sistema.lua`: «El zine: sfx(0) al saltar, sfx(1) al chocar, sfx(2) al ganar, sfx(1) al perder.» | En el zine, el Lander usa `sfx(1)` al ganar y `sfx(2)` al perder; los sonidos de victoria/derrota están intercambiados. Cave Diver sí usa `sfx(0)` al saltar y `sfx(1)` al chocar. | PDF zine p.44: `if (win) then sfx(1) else sfx(2) end`; `research/zine/code/lander/lander9.lua` y `lander11.lua`; PDF zine p.31 y `research/zine/code/cavediver/cave7.lua` para Cave Diver. | Cambiar el comentario a «sfx(0) al saltar, sfx(1) al chocar, sfx(1) al ganar, sfx(2) al perder». |
| **MAYOR** | `pico8.html:1046-1049, 1068` | Código y texto atribuyen al zine el motor con `if btn(2) then sfx(3, 2) end`: «el efecto de motor del zine se llama cada frame mientras empujas (`if btn(2) then sfx(3,2) end`)». | El zine (Lander, p.36) usa `sfx(0)` para el motor; `sfx(3,2)` no aparece en el zine. El comentario de línea 1047 sí describe bien el diseño del sonido (instrumento penúltimo, nota grave, velocidad 06). | PDF zine p.36: `if (btn(0) or btn(1) or btn(2)) sfx(0)`; `research/zine/code/lander/lander3.lua` y `lander9.lua`/`lander11.lua`. | Atribuir `sfx(0)` al zine y presentar `sfx(3,2)` como ejemplo propio de canal fijo (o cambiar el ejemplo a `sfx(0)`). |
| **MENOR** | `pico8.html:1030` | «`stat(46..56)` — qué SFX suena en cada canal, nota, patrón actual, si suena música…» | El booleano «música sonando» es `stat(57)`; 46..56 termina en «ticks del patrón actual». | Manual v0.2.7 §6.1 STAT: 46..49 SFX por canal, 50..53 nota, 54 patrón actual, 55 total de patrones, 56 ticks, 57 TRUE si suena música. | Usar `stat(46..57)` o separar «46..56…; `stat(57)` si suena música». |
| **MENOR** | `pico8.html:811, 872` | «btnp = una vez por pulsación (+ cooldown)»; «`btnp` da un disparo por pulsación… Si quieres disparo continuo manteniendo pulsado, cambia a `btn(4)` con el mismo cooldown». | `btnp(4)` se repite a los 15 frames y luego cada 4; con `cooldown=7`, mantener Z dispara cada ~8 frames (frames 15, 23, 31…). No es «un disparo por pulsación» ni hace falta cambiar a `btn(4)` para fuego continuo. | Manual v0.2.7 §6.4 BTNP (repetición 15/4); código `pico8.html:813-818`; la propia página lo explica en `pico8.html:219`. | O bien usar flanco con estado (`down and not prev`) para un disparo por pulsación, o bien describir que `btnp` ya auto-repite y que el cooldown fija la cadencia. |
| **MENOR** | `pico8.html:57` | «nada de `math.floor` ni `print` de Lua; usa `flr()`, `print()`, `min()`, `mid()`, `rnd()`…» | Frase contradictoria: PICO-8 sí ofrece `print()` (propio, no el de la librería estándar); lo que no hay es la librería estándar `math.*` de Lua. | Manual v0.2.7 §4: «PICO-8 programs are written using Lua syntax, but do not use the standard Lua library»; `PRINT` está en §6.2. | Reformular: «No hay librería estándar de Lua (`math.floor`, etc.); usa las funciones de PICO-8: `flr()`, `print()`, `min()`, `mid()`, `rnd()`…». |
| **MENOR** | `pico8.html:120, 124, 883` | «La paleta de pantalla es un post-proceso gratuito», «Coste cero de CPU», «a coste cero de CPU». | Afirmación de rendimiento no respaldada por el manual v0.2.7: documenta que el remapeo se aplica al mostrar el frame, no que su coste sea cero. | Manual v0.2.7 §6.2 PAL: «…re-maps the entire screen as it is displayed at the end of each frame»; §5 CPU habla de 8 MHz y ~2 ciclos/instrucción, sin coste cero. | Decir «muy barato» o «sin coste por píxel dibujado» en lugar de «cero»; o eliminar la cuantificación absoluta. |
| **MENOR** | `pico8.html:220, 1096` | «`poke(0x5f5c, delay_inicial)` y `poke(0x5f5d, repeticion)`; `255` desactiva la repetición» / «`poke(0x5f5c/0x5f5d, n)`; 255 = sin repetición». | El manual solo asocia `255` al retardo inicial (`0x5F5C`: «255 MEANS NEVER REPEAT»); `0x5F5D` es el retardo entre repeticiones y no se documenta `255` para él. La redacción sugiere que 255 funciona en ambos. | Manual v0.2.7 §6.4 BTNP: `POKE(0X5F5C, DELAY) -- SET THE INITIAL DELAY BEFORE REPEATING. 255 MEANS NEVER REPEAT.` / `POKE(0X5F5D, DELAY) -- SET THE REPEATING DELAY.` / ambos `0` = valores por defecto (15 y 4). | Aclarar: «`poke(0x5f5c, 255)` desactiva la repetición; `poke(0x5f5d, n)` fija el retardo entre repeticiones». |
| **MENOR** | `pico8.html:1069` | «El zine pone sonido… porque es la mitad del "game feel" y cuesta un token». | Según las reglas de conteo de tokens del manual, `sfx(0)` son 3 tokens (la palabra `sfx`, el par de paréntesis y el número 0), no 1. | Manual v0.2.7 §2.1 Code Limits: «Each token is a word… or operator. Pairs of brackets, and strings each count as 1 token»; `PRINT(FOO[2]) -- 22` example. | «cuesta muy pocos tokens» o «3 tokens» si se quiere ser exacto. |
| OK-NOTA | `pico8.html:7` | «256 sprites 8×8» (cabecera). | El manual especifica «Single bank of 128 8x8 sprites (+128 shared)»: son 256 en total, pero 128 comparten memoria con la mitad inferior del mapa. La página lo explica en `p8-anim`; no es error. | Manual v0.2.7 Specifications y §6.2 introducción; `research/pico8.md` §1.1. | Sin cambio; matiz ya explicado en la página. |
| OK-NOTA | `pico8.html:80, 122` | «La de pantalla es `pal(tabla, 1)`». | El manual también admite la forma de 3 argumentos `pal(c0, c1, 1)`; la página solo muestra la forma con tabla en ese punto. No es falso, pero es incompleto. | Manual v0.2.7 §6.2 PAL: `PAL(C0, C1, [P])` y `PAL(TBL, [P])`. | Opcional: mencionar «`pal(tabla, 1)` o `pal(c0, c1, 1)`». |
| OK-NOTA | `pico8.html:209` | «`(stat(34)&1)==1` — bit 0 = botón izquierdo». | El manual v0.2.7 solo dice «Mouse buttons (bitfield)», sin desglosar bits; el bit 0 = izquierdo es la convención habitual de SDL/PICO-8, pero no está documentado en el manual. | Manual v0.2.7 §6.13 STAT(34): «Mouse buttons (bitfield)». | Sin cambio si se acepta como convención; si se quiere rigor, añadir «(no documentado en el manual v0.2.7)». |
| OK-NOTA | `pico8.html:1004, 1109` | «La trama está anclada a la pantalla, no a la forma» / «La trama de `fillp` está anclada a la pantalla». | El manual v0.2.7 describe un patrón tileado 4×4 pero no explicita la alineación a coordenadas de pantalla; plausible y coherente con el patrón tileado, no verificado ejecutando PICO-8. | Manual v0.2.7 §6.2 FILLP (no menciona alineación); pico8wiki Fillp (tampoco la explicita). | Sin cambio; si se quiere trazar, citar fuente de comunidad o probar en PICO-8. |
| OK-NOTA | `pico8.html:1130` | «El editor solo muestra mayúsculas; el código Lua es insensible a mayúsculas/minúsculas». | El manual v0.2.7 solo dice que PICO-8 muestra mayúsculas; el digest §10.1 y el funcionamiento real (los carts del zine cargan con minúsculas) confirman que el código es insensible a mayúsculas. | Manual v0.2.7 §1.1/§2.1 «PICO-8 only displays upper-case characters»; `research/pico8.md` §10.1; carts del zine con Lua en minúsculas. | Sin cambio. |
| OK-NOTA | `pico8.html:1133` | «Las dos primeras líneas `--` del código son el título y el autor del cart». | El manual v0.2.7 dice «The first two lines of the program starting with '--' are also drawn to the cart's label»; el ejemplo muestra título y autor. La redacción es fiel a la convención. | Manual v0.2.7 §1.5 «Saving .p8.png carts with a text label»: ejemplo `-- OCEAN DIVER LEGENDS` / `-- BY LOOPY`. | Sin cambio. |
| OK-NOTA | `pico8.html:1099, 1138` | «El manual no documenta `mouse()` ni `_btn`» y la lista de no documentados (`0x5f00..0x5f3d`, `_G`, `ipairs`, multitáctil, funciones de colisión). | Verificado: el manual v0.2.7 no contiene esas APIs; el ratón/teclado se documenta solo vía `POKE(0x5F2D, …)` + `STAT(30..39)`; el digest §13 coincide. | Manual v0.2.7 §6.13; `research/pico8.md` §13. | Sin cambio. |

### 2.2 `src/content/zine.html`

| severidad | archivo:línea aprox. | afirmación | problema | evidencia/fuente | corrección propuesta |
|---|---|---|---|---|---|
| **CRÍTICO** | `zine.html:566` (y `577`) | `corrutinas.lua` (cart «Descargar .p8» `p8-corrutina`) empieza con `c_move=cocreate(move)` y define `function move()` más abajo (línea 577). | El chunk principal de PICO-8 (Lua 5.2) se ejecuta de arriba abajo: al llegar a `cocreate(move)`, `move` aún es `nil`; el cart falla al arrancar. El zine original hace esta inicialización dentro de `function _init()` precisamente porque `move` ya está definida cuando PICO-8 llama a `_init`. | `research/zine/code/coroutines.lua` (p. 56-57): `function _init() c_move=cocreate(move) end`; PDF zine p.57; Lua 5.2 ejecuta `function move()` como asignación en orden. | Envolver en `_init`: `function _init() c_move=cocreate(move) end`, o mover `c_move=cocreate(move)` después de la definición de `move`. |
| **MAYOR** | `zine.html:87` | «Este ejemplo dibuja el sprite 1: en el cart descargable no viene la hoja. Dibuja un cuadrado de 8×8 en el editor de sprites (F2) o cámbialo por `circfill(px+4,py+4,4,7)`». | El cart `gameloop.p8.png` **sí** trae arte: el `__gfx__` decodificado contiene sprite 1 no vacío (48 píxeles no nulos) y sprite 0 (16 píxeles). El PDF p.21 pide «don't forget to make sprite #1!» para quien teclea el código a mano, pero no porque el cart descargable carezca de hoja. | Decodificación de `research/zine/samples/zine01/gameloop.p8.png` (bits bajos por canal; filas del sprite 1: `00733300`, `34070703`, `73333333`, `73444433`, `73074433`, `34333303`, `00433000`, `34433003`); PDF zine p.21. | Cambiar a: «El cart descargable incluye el sprite 1; si tecleas el ejemplo desde el PDF, dibuja el sprite 1 (F2)». |
| **MAYOR** | `zine.html:148-183, 218-229, 240` | `cave_fisica.lua`/`cave_mundo.lua` (sección Cave Diver) muestran `_update` con `if btnp(5) then _init() end` y un `_draw` que siempre imprime `score:`; el texto de línea 240 dice que al morir «se muestra el sprite de choque y el mensaje». | No se define `_init` en ninguno de los dos paneles: al pulsar X tras un game over, `_init()` es `nil` y el código falla. Tampoco se muestran los mensajes finales del zine (`"game over!"`, `"your score:"`, `"press × to play again!"`, p. 30-32), por lo que el `_draw` mostrado no coincide con el texto ni con el cart `cave7`. | `research/zine/code/cavediver/cave7.lua`: `_init()` fija `game_over=false`, llama a `make_cave()` y `make_player()`; `_draw()` imprime los tres mensajes en game over; PDF zine p.25, p.27, p.30-32. | Añadir `function _init() game_over=false make_cave() make_player() end` y el bloque `if game_over then print("game over!",44,44,7) print("your score:"..player.score,34,54,7) print("press × to play again!",18,72,6) else print("score:"..player.score,2,2,7) end` (o indicar que los listados son parciales). |
| **MENOR** | `zine.html:283-286` | `lander_fisica.lua` muestra `function _init() g=0.025 make_player() end`. | El `_init` del zine (p. 39/42; `lander11.lua`) también fija `game_over=false`, `win=false` y llama a `make_ground()`; sin esa llamada no se genera el terreno (y `make_ground` sí aparece en el otro panel). El listado no es ejecutable tal cual y no se indica que sea un recorte. | `research/zine/code/lander/lander11.lua`: `function _init() game_over=false win=false g=0.025 make_player() make_ground() end`; PDF zine p.39 y p.42. | Incluir `game_over=false`, `win=false` y `make_ground()` en el `_init` mostrado (o marcar los paneles como extractos). |
| **MENOR** | `zine.html:540` | `estados.lua`: `function game_update() if btnp(5) then gameover_init() end -- X: game over`. | El zine usa el botón 🅾️ (índice 4) en las tres transiciones de estado; la página usa 4, 5 y 4. No es un error de API, pero es una alteración no señalada del código del zine. | PDF zine p.55: «notice the way we move from one state to another if the player hits 🅾️»; `research/zine/code/gamestates.lua`: `btnp(🅾️)` en menu_update, game_update y gameover_update. | Cambiar `btnp(5)` por `btnp(4)` y el comentario a `-- O: game over` (o indicar la variación). |
| **MENOR** | `zine.html:7` | Pill de cabecera: «16 recetas». | Ni el zine ni la página contienen esa cifra: el PDF tiene 2 tutoriales y secciones (p. 3), y la página tiene 6 `<article class="recipe zine">` (líneas 17, 70, 133, 252, 393, 504). El «16» solo aparece como conteo interno del digest `research/zine.md` §7, no como afirmación del zine. | PDF zine índice p.3; `research/zine.md` §7 («Recetas atribuibles al zine…» lista 16); HTML `zine.html` con 6 artículos `recipe zine`. | Quitar la cifra o cambiarla por un dato verificable (p. ej. «6 recetas» o «2 tutoriales + 4 técnicas»). |
| **MENOR** | `zine.html:498` | «Presupuesto de partículas: 50 por ráfaga son 50 tablas; a 60 partículas se nota en CPU». | El zine no da esa cifra ni el manual v0.2.7 cuantifica el coste de 60 partículas; es una afirmación de rendimiento no respaldada. | PDF zine p.52-53 (habla de «enough variables…», `burst=50`, sin umbral de CPU); manual v0.2.7 §5 CPU (4M insts/s, ~2 ciclos/inst) no menciona un límite de 60. | Sustituir por «mide con `stat(1)` (manual §6.1) antes de optimizar»; mantener «50 por ráfaga son 50 tablas» que sí es del zine. |
| OK-NOTA | `zine.html:5` | «…con un «SAVE & RUN IT!» al final de cada uno». | En el PDF «SAVE & RUN IT!» cierra cada paso; el último paso de cada tutorial (Cave p.32, Lander p.46) termina con él. Las páginas de cierre «etc» (p.33 y p.47) no lo traen. | PDF zine p.24-32 y p.34-46; p.33/p.47 «~ etc». | Sin cambio (o precisar «al final de cada paso»). |
| OK-NOTA | `zine.html:606` | «Juega, pulsa **Ctrl-7** (o F7 en versiones antiguas) para capturar la pantalla como etiqueta». | El zine (2017, p.58) dice literalmente «hit F7»; el manual actual v0.2.7 documenta `CTRL-7` para la etiqueta y no menciona F7. La página moderniza correctamente para v0.2.7, aunque la sección se presente como «Publicar sin fricción (p. 58-63)». | PDF zine p.58: «hit F7»; manual v0.2.7 §1.5: «press CTRL-7 to grab whatever is on the screen». | Sin cambio; si se quiere trazabilidad total, citar «F7 en el zine (2017), CTRL-7 en v0.2.7». |
| OK-NOTA | `zine.html:606` | «Las dos primeras líneas de código con `--` son el título y el autor». | El zine p.58 solo dice que las dos líneas `--` se añaden como título; la asignación título/autor es la convención del manual actual (dos líneas dibujadas en la etiqueta). No es falso. | PDF zine p.58; manual v0.2.7 §1.5 ejemplo `-- OCEAN DIVER LEGENDS` / `-- BY LOOPY`. | Sin cambio. |
| OK-NOTA | `zine.html:518-560, 566-587` | Código de estados y corrutinas (clases `cls`, colores, texto omitido; `btnp()>0`). | Son versiones limpias del código del zine (lógica equivalente); la variante `btnp()` sin argumentos no aparece en la firma del manual v0.2.7 (`BTNP(B,[PL])`), pero sí en el zine p.57 y en su cart original. El único cambio funcional es `btnp(5)` de la fila anterior. | PDF zine p.54-57; `research/zine/code/gamestates.lua` y `coroutines.lua`; manual v0.2.7 §6.4 BTNP. | Sin cambio (salvo la fila `btnp(5)`). |

### 2.3 `src/content/godot.html`

| severidad | archivo:línea aprox. | afirmación | problema | evidencia/fuente | corrección propuesta |
|---|---|---|---|---|---|
| **MENOR** | `godot.html:539` vs `592` | Demo: «pulsa **¡Golpe!** (lo anima de 1 a 0 en 0,28 s, como el `Tween` del código)»; el GDScript muestra `@export var flash_duration: float = 0.15`. | El `Tween` del código dura 0,15 s; la simulación JS usa 0,28 s (`src/demos-godot.js:488`). La frase «como el Tween del código» es incorrecta. | `godot.html:592`; `src/demos-godot.js:488` (`st.anim - dt / 0.28`); `research/godot.md` §6.4 no fija duración. | Unificar: «en 0,28 s (en el ejemplo, 0,15 s por defecto)» o cambiar el texto a «0,15 s» y la demo a 0,15 s. |
| **MENOR** | `godot.html:415` | «La luz 2D de Godot es un post-proceso aditivo sobre el lienzo: primero oscureces todo con `CanvasModulate`…». | godot-docs describe la iluminación 2D como parte del pase de dibujo normal, no como un post-proceso: «Se calculan en el pase de dibujo normal; Godot 4 no redibuja cada objeto por luz». La propia página lo aclara después («Al ser iluminación real, respeta los normal/specular maps»). | `research/godot.md` §5.1 («Por qué funciona así: ambiente + luces…») y §5.3 («Al ser iluminación real…»); `tutorials/2d/2d_lights_and_shadows.rst` (vía digest). | Reformular «es un post-proceso aditivo» como «añade una capa/pase de iluminación aditiva sobre el lienzo» para no sugerir un efecto de pantalla completa. |
| OK-NOTA | `godot.html:462` | «`PointLight2D` dibuja esa textura centrada en el nodo». | El digest no explicita «centrada» (sí `offset` y `texture_scale`); es el comportamiento estándar de `PointLight2D`, verificado por conocimiento de la API pero no por una cita literal del digest. | `research/godot.md` §5.2 (`PointLight2D`: `texture`, `texture_scale`, `offset`); no se incluye la palabra «centrada». | Sin cambio; [INFERENCE] aceptada. |
| OK-NOTA | `godot.html:186-187, 219` | «`get_gravity()`… heredado de `PhysicsBody2D`… por defecto `(0, 980)`». | Coincide con `research/godot.md` §2.1/§2.3; `docs.godotengine.org/en/stable/classes/class_physicsbody2d.html` lista el método. El digest avisa de que `master` puede incluir APIs posteriores a 4.0; conviene indicar la versión mínima de Godot si se publica el código. | `research/godot.md` §2.1 y §2.3; `docs.godotengine.org/en/stable` (PhysicsBody2D). | Sin cambio; opcionalmente indicar «Godot 4.3+/master» para APIs recientes. |

---

## 3. Comprobaciones que pasaron

### 3.1 `src/content/pico8.html` (afirmación — dónde se verificó)

1. 128×128, 16 colores, 6 botones, 8192 tokens, 4M VM insts/s, 64 SFX y 4 canales — manual v0.2.7 *Specifications*; `research/pico8.md` §1.1.
2. Callbacks `_init`/`_update`/`_draw`; caída a 15 fps con dos `_update()` si `_draw` no llega — manual §5; digest §1.2.
3. `_update60()` a 60 fps y mitad de CPU por frame; hosts lentos pueden forzar 30/15 fps — manual §5; digest §1.2.
4. Números 16:16, rango ~±32768, paso ~0.00002, overflow ~18 min; `t()/time()` en updates — manual §4/§5; digest §5.1/§1.3.
5. `cls()` limpia pantalla y clip pero no cámara/paleta/fillp; `reset()` reinicia `0x5f00..0x5f7f` — manual §6.2 CLS y §6.1 RESET; digest §2.2/§4.1.
6. `pal(c0,c1)` es paleta de dibujo; `pal(tbl,1)` de pantalla; `pal(tbl,2)` secundaria; `pal()` resetea las tres y la transparencia; `pal(p)` resetea una — manual §6.2 PAL; digest §2.3.
7. La declaración «el índice 0 va al final» y `PALT(0b1100000000000000)` (colores 0 y 1 transparentes) — manual §6.2 PAL/PALT; digest §2.3-2.4 (el código de las tablas se corrige aparte).
8. `palt(8,true)` y transparencia observada solo por `spr/sspr/map/tline`; color 0 transparente por defecto — manual §6.2 PALT.
9. Botones 0..5, teclas P1 (`Z,C,N` para O; `X,V,M` para X) y `btn()` sin argumentos con P0 en bits 0..5 y P1 en bits 8..13 — manual §6.4 BTN.
10. `btnp()`: repetición a los 15 frames y luego cada 4; estado reiniciado al inicio de `_update`/`_update60`; `poke(0x5f5c/0x5f5d)` con 0 → 15/4 — manual §6.4 BTNP.
11. Modo devkit `poke(0x5f2d, flags)` (0x1 activar, 0x2 botones ratón→btn(4..6), 0x4 pointer lock), `stat(30..39)`, experimental y aviso en BBS — manual §6.13; digest §3.3.
12. Teclado/ratón opcional y desactivado por defecto en la BBS; no hay `mouse()` ni `_btn` en v0.2.7 — manual §6.13; digest §13.
13. Hoja de 256 sprites (128 propios + 128 compartidos), sprites 0..127 propios y 128..255 compartidos con la mitad inferior del mapa — manual Specifications/§6.2; digest §1.1/§4.1.
14. `spr(n,x,y,w,h,flip_x,flip_y)` con `w,h` por defecto 1×1 y flip booleano — manual §6.2 SPR; digest §4.2.
15. `map()` con `layers` como máscara de flags; sprite 0 vacío salvo `poke(0x5f36,0x8)`; `mget/pget/sget` devuelven 0 fuera de límites — manual §6.6 MAP/MGET; digest §7.1.
16. `fillp` es patrón 4×4 de 2 colores; funciones que lo observan; bit `0b0.010` para sprites + paleta secundaria (`pal(12,0x87,2)`); bit `0b0.100` transparencia — manual §6.2 FILLP; digest §4.4.
17. `sfx(n,channel,offset,length)` con canal -1 automático y -2 «stop on any channel»; `sfx(-1,...)`, `sfx(-2,...)`; `music(n,fade,mask)` y máscara 7 para canales 0-2; canales reservados siguen aceptando `sfx` explícito — manual §6.5 SFX/MUSIC; digest §8.2-8.3.
18. `stat(0)` memoria, `stat(1)` CPU desde el último flip, `stat(7)` framerate; `printh` a consola del host; `assert` detiene con mensaje — manual §6.1 STAT/PRINTH/ASSERT.
19. `#`, `all`, `foreach`, `add`, `del` solo para arrays 1-based sin huecos; `del` por valor y `deli` por índice — manual §6.3; digest §6.1.
20. `\` división entera (`9\2=4`); `sgn(0)=1`; `sin/cos` con vuelta 0..1 y `sin` invertido; `atan2` devuelve 0..1 — manual §6.8 y §5 Quirks.
21. Límite de 8192 tokens y de 15360 bytes comprimidos para `.p8.png`/`.p8.rom`; `info()` muestra tokens y tamaño comprimido — manual §2.1/§1.5 y §6.1 INFO.
22. `pal(8,1)` NO es la paleta de pantalla (es `pal(c0=8,c1=1)` de dibujo); la de pantalla persiste hasta `pal(1)`, `pal()` o `reset()` — manual §6.2 PAL; digest §2.3.
23. `print` sin x,y añade salto de línea, scroll bajo la línea 122 salvo `poke(0x5f36,0x40)`; `sub(s,i,j)` y no `s[i]` — manual §6.2 PRINT y §6.10 SUB.
24. `cls` y `reset`; `the manual` no tiene `ipairs`; `_G` no documentado; colisiones se construyen con `mget/fget/flr/mid` — manual §6.3/§6.14; digest §13.
25. `p8-gotchas` «manual no documenta matriz de teclado `0x5f00..0x5f3d`» — manual v0.2.7 §6.13; digest §13 (verificado por búsqueda en el HTML del manual).

### 3.2 `src/content/zine.html`

1. Título, autor, año 2017, 72 páginas, 25 carts, 2 tutoriales — PDF p.3-4; `research/zine.md` §0-1; ZIP con 25 `.p8.png`.
2. Estructura y rangos de páginas (Using PICO-8 8-21, Cave Diver 24-33, Lander 34-47, game devs 48-57, publicar 58-63, referencias 64-70) — PDF índice p.3 y cabeceras.
3. Origen en taller de PIGSquad (Portland) e inspiración en Arnaud De Bock — PDF p.4.
4. «Las restricciones son una ventaja» (128×128, paleta, 8192 tokens) — PDF p.5-6.
5. Bucle `_init/_update/_draw` delegando en `make_player/move_player/draw_player`; `gameloop.p8.png` coincide — PDF p.20-21; `research/zine/code/gameloop.lua`.
6. Separador `-->8` y una pestaña por estado (`menu`, `game`, `gameover`, utilidades) — PDF p.54; `gamestates.lua`.
7. Cave Diver: jugador fijo en `x=24`, solo `y/dy`; gravedad 0.2 y salto `dy-=5` — PDF p.25-27; `cave7.lua`; `cave_fisica.lua` de la página coincide.
8. Cueva como lista 1-indexada `{top,btm}` por columna de píxel, `#cave=128`, `del(cave,cave[1])`, paseo ±3 con `mid(3,...,top)`/`mid(btm,...,124)` — PDF p.27-28; `cave7.lua`; coincide.
9. Colisión de Cave: 8 columnas, `cave[i+1]`, `top>player.y` o `btm<player.y+7`, `game_over=true`, `sfx(1)` — PDF p.29-31; `cave7.lua`; coincide.
10. Reinicio de Cave con `btnp(5)` → `_init()` y textos `game over!`, `your score:`, `press × to play again!` — PDF p.30-32; `cave7.lua` (la página omite el `_init`/textos: hallazgo Z-M2).
11. Lander: gravedad `g=0.025`, empuje `p.thrust=0.075` sumado a velocidad, `sfx(0)` de motor — PDF p.35-36; `lander2/3.lua`.
12. Límites de pantalla `p.x<0`, `p.x>119`, `p.y<0`, con anulación de velocidad; explicación 127−8=119 — PDF p.37; `lander4.lua`.
13. Estrellas: `rndb`, `srand(1)`/`srand(time())`, 50 `pset` con colores 5..7 — PDF p.38; `lander5.lua`.
14. Terreno: 128 alturas, plataforma `pad.width=15` plana, paseo ±3 a ambos lados con `mid(96..120)` — PDF p.39-41; `lander6.lua`.
15. Aterrizaje: `over_pad`, `on_pad=b_y>=pad.y-1`, `slow=p.dy<1`, `end_game(won)`; victoria `sfx(1)` y derrota `sfx(2)` — PDF p.42-44; `lander8/9.lua`.
16. Visuales y mensajes de Lander (bandera sprite 4, explosión sprite 5, `you win!`, `too bad!`, reinicio con `btnp(5)`) — PDF p.45-46; `lander10/11.lua`.
17. Tablas de tablas: `enemies`, `make_enemy`, `update_enemy`, `draw_enemy`, `foreach`, `add/del`, `local e`; tres formas de bucle (`foreach`, `for i=1,#`, `for e in all`) — PDF p.49-51; `tables.lua`.
18. Partículas: `ps`, `g=0.1`, `max_vel=2`, `min_time=2`, `max_time=5`, `min_life=90`, `max_life=120`, `cols={1,1,1,13,13,12,12,7}`, `burst=50`, rebote `dy*=-0.8`, color por `life/life_start` — PDF p.52-53; `particles.lua` (la página inlinea constantes pero conserva la lógica).
19. Estados: reasignar `_update=_update_estado`/`_draw=_draw_estado`; `_init()` llama a `menu_init()`; cada estado en su pestaña — PDF p.54-55; `gamestates.lua`.
20. Corrutinas: `cocreate`, `coresume`, `costatus` (`running`/`suspended`/`dead`), `yield`; círculo 1 px/frame y reinicio con `btnp()>0` — PDF p.56-57; `coroutines.lua`.
21. Publicación: dos comentarios `--` para la etiqueta, guardar `yourgame.png`/`.p8.png`, BBS `lexaloffle.com/pico-8.php?page=submit`, `export yourgame.html` (HTML+JS), `export index.html` + ZIP + «This file will be played in the browser» + 640×640 + F6 — PDF p.58-63.
22. «SAVE & RUN IT!» al final de cada paso y código nuevo en negro/viejo en gris — PDF p.23 y pasos 24-46.
23. Recomendaciones de game feel dispersas (p.23 gravedad/colores, p.33 probar pronto, p.36 motor, p.43-45 final dramático) — PDF p.23, 33, 36, 43-45.
24. El zine NO enseña tilemaps como tutorial, ni cámara, ni depuración, ni disparos, ni animación por temporizador — PDF índice p.3 y contenido; `research/zine.md` §4.16-4.19, §7.
25. Referencia de `sfx(n,[c],[o],[l])` y `music(n,[fade],[chan])`; 64 sonidos, 32 notas; music editor con start/loop/stop — PDF p.12-13, p.66.
26. Coordenadas 128×128, origen arriba-izquierda, +y hacia abajo — PDF p.14; `coordinates.lua`.
27. Botones 0..5 con diagrama `2 0 1 4 5`; `btnp()>0` para cualquier botón (p.57) — PDF p.26, p.57.
28. Mapa: 16×16 tiles llenan la pantalla; máximo 128×64 compartido; sprite 0 es borrador — PDF p.11.

### 3.3 `src/content/godot.html`

1. Escena = `PackedScene`/`.tscn` con nodo raíz e hijos; el raíz entra en el `SceneTree` — `research/godot.md` §1.1 (`scene_tree.rst`, `nodes_and_scene_instances.rst`).
2. `_ready()` una vez y post-order (hijos→padre); `_process` cada frame; `_physics_process` paso fijo 60 Hz; `_unhandled_input` tras la GUI — godot.md §1.2, §2.6, §3.2.
3. `physics/common/physics_ticks_per_second` = 60 y gravedad por defecto `(0, 980)` — godot.md §1.2, §2.1.
4. `$Hijo` = `get_node()`; `@onready` cachea referencias; evitar `get_node()` en bucles — godot.md §1.3, §8.2.
5. Señales `.connect()`/`.emit()`; `add_to_group()`/`is_in_group()`; `queue_free()` al final del frame — godot.md §1.4-1.5, §9 gotcha 26.
6. `@export` aparece en el Inspector y permite tuning — godot.md §1.7.
7. `Input.get_vector()` limita la longitud a 1 y aplica deadzone circular — godot.md §2.2, §3.3.
8. `velocity` en px/s; `move_and_slide()` sin argumentos usa velocity y el delta físico; `position+=` ignora colisiones; `move_and_collide(velocity*delta)` devuelve `KinematicCollision2D` — godot.md §2.1, §4.3, §9 gotchas 3-8.
9. `motion_mode = MOTION_MODE_FLOATING` para top-down; `GROUNDED` por defecto; `up_direction=(0,-1)`; requisitos de `is_on_floor()`; `floor_snap_length=1.0` — godot.md §2.3-2.4, §4.4.
10. `get_gravity()` devuelve `Vector2` e incluye overrides de `Area2D`; Y crece hacia abajo; salto negativo — godot.md §2.1, §2.3.
11. `InputMap.add_action(action, 0.2)`, `action_erase_events()`, `action_add_event()`, `physical_keycode` para independencia de distribución — godot.md §3.4.
12. Orden de propagación `_input()` → GUI → `_shortcut_input()` → `_unhandled_key_input()` → `_unhandled_input()` y `set_input_as_handled()` — godot.md §3.2.
13. `is_action_just_pressed()` puede ser true si la acción se pulsó y soltó entre consultas; usar `event.is_action_pressed()` en `_input`/`_unhandled_input` — godot.md §3.3, §9 gotcha 12.
14. Cambios de `InputMap` en runtime no se guardan en `project.godot`; guardar con `ConfigFile`; `InputEventScreenTouch`/`InputEventScreenDrag` con `index`/`position`; `TouchScreenButton`/`Control` — godot.md §3.4-3.5.
15. `Area2D` no bloquea; señales `body_entered`/`area_entered`; `monitoring`/`monitorable`; `queue_free()` en la señal — godot.md §4.7.
16. `collision_layer` vs `collision_mask` (32 capas, `set_collision_layer_value`, bit n-1) — godot.md §4.8.
17. `RayCast2D`: `target_position` local, `force_raycast_update()`, `is_colliding()`, `get_collider()`; `intersect_ray(PhysicsRayQueryParameters2D.create(desde, hasta, máscara, [rid]))` — godot.md §4.5-4.6.
18. `one_way_collision = true` en el `CollisionShape2D`; `TileMapLayer` + `TileSet` Physics Layer y `collision_enabled` — godot.md §4.9.
19. `Light2D` solo tiene `BLEND_MODE_ADD (0)`, `SUB (1)` y `MIX (2)`; no existe `BLEND_MODE_MULTIPLY`; `CanvasModulate` es el ambiente; el fondo del viewport no se ilumina; `CanvasLayer` para UI — godot.md §5.1, §9 gotchas 19-20.
20. Luces/sombras a resolución de viewport; shader de snap de `LIGHT_VERTEX`/`SHADOW_VERTEX`; `SHADOW_FILTER_NONE` rápido, PCF5/PCF13 suaves y caros; `LightOccluder2D` + `OccluderPolygon2D`; `shadow_enabled` — godot.md §5.1-5.5, §9 gotchas 18, 21.
21. `GradientTexture2D` radial (`FILL_RADIAL`, `fill_from`, `fill_to`), `PointLight2D.texture/texture_scale/energy/color`, `shadow_enabled = true` — godot.md §5.2, §5.4.
22. Shader `canvas_item`: `vertex()`/`fragment()`, `COLOR` en vertex incluye modulate/self_modulate, varyings, `TEXTURE_PIXEL_SIZE`, `hint_range`/`source_color`, `set_shader_parameter()` sensible a mayúsculas, `resource.duplicate()`/`instance uniform` — godot.md §6.1-6.4.
23. `Tween`: `create_tween()`/`get_tree().create_tween()`, `Tween.new()` inválido; secuencial por defecto; `set_parallel/chain`; `set_trans/set_ease` afectan a los tweeners siguientes; `TRANS_*`/`EASE_*`; `tween_method`/`tween_callback`/`kill`/`is_valid`; no reutilizar — godot.md §7.1, §9 gotcha 24.
24. `Camera2D`: `position_smoothing_enabled`, `position_smoothing_speed` (5.0), `limit_*`, `process_callback` (`CAMERA2D_PROCESS_PHYSICS`), `make_current()`, `reset_smoothing()`, `drag_*` — godot.md §2.5.
25. `weight = 1.0 - exp(-k * delta)` es independiente del framerate; `lerp(a,b,delta*k)` no lo es en `_process` — godot.md §2.6, §9 gotcha 10.
26. No escalar formas de colisión; usar `set_deferred("monitoring", false)` dentro de callbacks de física; `queue_free()` es seguro llamarlo varias veces — godot.md §4.2, §9 gotchas 14, 26-27.
27. `_ready()` post-order y `_process()` pre-order (top-down) — godot.md §1.2, §9 gotchas 1-2.
28. `AnimationPlayer` hereda de `Node`, no de `Node2D` — godot.md §7.3, §9 gotcha 25.
29. `get_slide_collision_count()` solo cuenta colisiones que cambiaron la dirección — godot.md §4.3.
30. `Input.get_axis()` devuelve un float en `[-1, 1]` — godot.md §3.3.
31. `Tween` en bucle con `set_loops()` y `tween_callback` en `pulido.gd`; `tween_property(sprite, "position:x", …)` y `"modulate:a"` son rutas de propiedad válidas — godot.md §7.1 (clases `Tween`/`PropertyTweener`; ejemplo oficial con `$Sprite.queue_free`).
32. Código GDScript revisado línea a línea contra las firmas del digest: `InputMap`, `CharacterBody2D`, `RayCast2D`, `Area2D`, `GradientTexture2D`, `ShaderMaterial`, `Tween`, `Camera2D`; sin APIs inexistentes ni errores de sintaxis GDScript 4 detectados. El GLSL `flash.gdshader` usa uniforms/hints, `vertex()`/`fragment()`, `TEXTURE`, `UV`, `TEXTURE_PIXEL_SIZE`, `COLOR` y varying correctamente (godot.md §6.2-6.4).

---

## 4. Limitaciones del propio revisor

- **No ejecuté PICO-8 ni Godot.** Los errores de ejecución (aritmética de booleanos, `cocreate(move)` antes de definir `move`) se deducen de la semántica de Lua 5.2, del manual v0.2.7, de pico8wiki, del hilo de Lexaloffle `?pid=43440` y de la nota de pancelor sobre `tonum()`; no son salidas de consola propias. El resto de la validación de código es análisis estático.
- **No ejecuté las demos JS de canvas** (no es el objeto de la validación), aunque revisé `src/demos-pico.js` y `src/demos-godot.js` para explicar dos hallazgos: las demos PICO-8 convierten los booleanos con `?1:0` (por eso no fallan igual que el Lua) y la demo de flash usa 0,28 s frente a los 0,15 s del GDScript.
- **Godot:** contrasté contra `research/godot.md` (godot-docs `master`, consulta 2026-12-25) y `docs.godotengine.org/en/stable` para `PhysicsBody2D.get_gravity`; no compilé los scripts con Godot. El propio digest advierte de que `master` puede incluir APIs posteriores a Godot 4.0; si la guía apunta a una versión concreta anterior (4.0-4.2), conviene revisar `get_gravity()` y otras APIs recientes.
- **Zine:** leí el PDF por su capa de texto (no verifiqué visualmente los sprites del PDF ni la tipografía/maquetación) y decodifiqué los `.p8.png` con script propio para el `__gfx__` (sprite 1 de `gameloop`). No abrí PICO-8 para cargar los carts; las conclusiones de `cocreate` y de los sonidos se basan en el código Lua extraído y en el PDF.
- **No verifiqué en ejecución** afirmaciones no explícitas en el manual v0.2.7 como «la trama de `fillp` está anclada a la pantalla», el bit 0 = botón izquierdo de `stat(34)`, ni la alineación exacta de `PointLight2D`; se listan como OK-NOTA, no como errores.
- **Enlaces internos:** comprobé los citados desde estas páginas (`chuleta.html#fuentes`, `chuleta.html#cheat-cross`, `pico8.html#p8-move`, `p8-camera`, `p8-tiles`, `p8-shoot`): existen en el HTML generado (`cheatsheet.html` se publica como `chuleta.html`). No hice un rastreo exhaustivo de todos los enlaces/anclas del sitio.
- No revisé el contenido de las demás páginas (`home`, `fisica`, `luz`, etc.) ni de `src/content/validacion.html`.

---

## 5. Veredicto final

**NO APTA en el estado actual.** La página es sólida en cobertura y en la mayoría de afirmaciones comprobadas (≥ 20 comprobaciones pasadas por página), pero los 4 CRÍTICO afectan a código que el sitio ofrece como descargable o a la receta de color/luz, y los 5 MAYOR son atribuciones que la propia fuente desmiente. Son correcciones concretas y localizadas; tras aplicarlas y revalidar, el veredicto puede pasar a **APTA CON CORRECCIONES**.

### Cambios obligatorios (bloquean la aprobación)

**PICO-8 (`src/content/pico8.html`)**
1. Sustituir la resta de booleanos en los seis snippets descargables (líneas 264-265, 362, 509-510, 612-613, 705-706, 801-802) por `(btn(1) and 1 or 0)-(btn(0) and 1 or 0)` o `tonum(btn(1))-tonum(btn(0))` (y análogo `dy`/`mx`).
2. Corregir las tablas `dia`, `tarde`, `noche` (líneas 94 y 899-901) girándolas a `{c1,…,c15,c0}`: `dia={1,2,…,15,0}`, `tarde={1,2,2,4,5,6,15,8,10,9,3,13,2,8,14,0}`, `noche={1,2,1,4,5,5,6,2,10,7,3,1,2,8,13,0}`; ajustar comentarios de 95 y 943.
3. Corregir el halo de `p8-fillp` (líneas 986-991): activar transparencia (`p25+0.5` o `0b0.1`), usar un color visible (10 o 7) y cambiar «97 %» por «~91 %» en línea 1005.
4. Corregir `p8-jump` (líneas 366-370 y afirmación 433): detectar flanco con estado persistente en vez de `btnp(4)` (o desactivar la repetición); actualizar la referencia de `p8-input` línea 219.
5. Corregir las atribuciones al zine en `p8-audio` (líneas 1039-1041 y 1046-1049/1068): `sfx(1)` al ganar y `sfx(2)` al perder; motor del zine con `sfx(0)`, no `sfx(3,2)`.

**Zine (`src/content/zine.html`)**
6. En `corrutinas.lua` (línea 566), mover `c_move=cocreate(move)` a `function _init()` (o después de `function move()`), como en el cart original.
7. En la sección Cave Diver, añadir `function _init() game_over=false make_cave() make_player() end` y los textos de game over del `cave7` (o declarar los paneles como extractos parciales); alinear `_draw` con el texto de línea 240.
8. En `zine-bucle` línea 87, corregir la afirmación sobre el cart: `gameloop.p8.png` sí contiene el sprite 1; el «dibuja un sprite» aplica a quien teclea el código desde el PDF.
9. En `lander_fisica.lua` (líneas 283-286), añadir `game_over=false`, `win=false` y `make_ground()` al `_init` mostrado (o marcar como extracto).
10. En `estados.lua` línea 540, cambiar `btnp(5)`/«X» por `btnp(4)`/«O» (como en `gamestates.lua` del zine).

**Godot (`src/content/godot.html`)**
11. Unificar la duración del flash (línea 539 «0,28 s, como el Tween del código» frente a `flash_duration = 0.15` en línea 592) y reformular «post-proceso aditivo» (línea 415) como «capa/pase de iluminación aditiva».

### Cambios recomendados (MENOR, no bloquean por sí solos)
- `stat(46..56)` → `stat(46..57)` (línea 1030).
- Aclarar `btnp` en `p8-shoot` (líneas 811, 872), la frase `math.floor`/`print` (línea 57), «coste cero de CPU» (líneas 120, 124, 883), el alcance de `255` en `poke(0x5f5c/0x5f5d)` (líneas 220, 1096) y «cuesta un token» (línea 1069).
- Revisar «16 recetas» (zine línea 7) y «a 60 partículas se nota en CPU» (zine línea 498).

---

*Informe generado por el validador independiente; no se modificó ningún archivo de `src/content/`, `src/*.js`, `src/*.css`, `index.html` ni `tests/`.*

---

## 6. Revalidación tras correcciones

**Fecha de revalidación:** 2026-12-25
**Alcance:** solo los 21 hallazgos de §2 sobre la versión corregida de `src/content/pico8.html`, `src/content/zine.html` y `src/content/godot.html` (y la comprobación puntual de `src/demos-godot.js` y `src/content/luz.html` anunciada por el autor). §1–§5 describen la revisión previa; esta sección actualiza el estado y el veredicto. No se modificó ningún archivo salvo este informe.

### 6.1 Estado de los 21 hallazgos

| # | Hallazgo original | Estado | Evidencia en la versión corregida |
|---:|---|---|---|
| 1 | PICO-8: resta de booleanos `btn(1)-btn(0)` en 6 carts (C1) | **CORREGIDO** | `pico8.html:264-265, 362, 513-514, 616-617, 709-710, 805-806` usan `(btn(1) and 1 or 0)-(btn(0) and 1 or 0)` / `(btn(3) and 1 or 0)-(btn(2) and 1 or 0)` (y `mx` análogo). `grep` ya no encuentra `btn(1)-btn(0)` ni `btn(3)-btn(2)` en el HTML. |
| 2 | PICO-8: tablas de paleta 0-based (C2) | **CORREGIDO** | `pico8.html:94` y `903-905`: `noche={1,2,1,4,5,5,6,2,10,7,3,1,2,8,13,0}`, `tarde={1,2,2,4,5,6,15,8,10,9,3,13,2,8,14,0}`, `dia={1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,0}`. Los comentarios de `94-95` y `947` (cielo 12→1, sol 10→7, hierba 11→3, ventana 9→10) coinciden ahora con el mapeo real. |
| 3 | PICO-8: halo `fillp` sin transparencia y 97 % (C3) | **CORREGIDO** | `pico8.html:992-996`: `fillp(p25+0.5) circfill(64,64,34,10)` (y `p50+0.5`, `p75+0.5`), núcleo `fillp(0) circfill(64,64,12,10)`; `pico8.html:1009` dice «25% → ~62% → ~91% → sólido». El ejemplo de pseudo-transparencia con `0b0011001111001100.1` sigue correcto. |
| 4 | PICO-8: `p8-jump` usaba `btnp(4)` y prometía no re-saltar (M3) | **CORREGIDO** | `pico8.html:344` añade `prev_down=false`; `366-370` usa `down=btn(4); pressed=down and not p.prev_down; p.prev_down=down`; `437` explica el flanco; `219` (p8-input) actualiza la referencia a «flanco de subida con estado (`down and not prev_down`, como en la receta de salto)». |
| 5 | PICO-8: sonidos del zine victoria/derrota intercambiados (M1) | **CORREGIDO** | `pico8.html:1043-1044`: `-- El zine: sfx(0) al saltar, sfx(1) al chocar,` / `-- sfx(1) al ganar, sfx(2) al perder.` Coincide con `lander9.lua`/`lander11.lua` y PDF p.44. |
| 6 | PICO-8: motor del zine atribuido a `sfx(3,2)` (M2) | **CORREGIDO** | `pico8.html:1053`: `if btn(2) then sfx(0) end`; `1073`: «…(`if btn(2) then sfx(0) end`)…». El ejemplo de canal fijo ya es `sfx(0, 2)` en `pico8.html:1051` y `1073`. El zine usa `sfx(0)` (PDF p.36). |
| 7 | PICO-8: `stat(46..56)` incluía «si suena música» | **CORREGIDO** | `pico8.html:1034`: `stat(46..57)` con desglose 46..49, 50..53, 54, 55, 56 y `stat(57)` para «si suena música». |
| 8 | PICO-8: `p8-shoot` afirmaba un disparo por pulsación con `btnp` | **CORREGIDO** | `pico8.html:815-817` comenta que `btnp` auto-repite (15/4) y que el cooldown fija la cadencia; `876` explica que mantener Z dispara cada ~8 frames y cuándo usar flanco con estado. |
| 9 | PICO-8: frase «nada de `print` de Lua» | **CORREGIDO** | `pico8.html:57`: «El manual no usa la librería estándar de Lua: nada de `math.floor` ni de la librería estándar; usa las funciones propias de PICO-8: `flr()`, `print()`, `min()`, `mid()`, `rnd()`…». |
| 10 | PICO-8: «coste cero de CPU» / «post-proceso gratuito» | **CORREGIDO** | `pico8.html:120` «recoloreado de salida muy barato»; `124` «Coste muy bajo… (el manual no promete coste cero)»; `887` «a coste mínimo». |
| 11 | PICO-8: `255` en `poke(0x5f5c/0x5f5d)` ambiguo | **CORREGIDO** | `pico8.html:220`: `poke(0x5f5c, delay_inicial)` fija retardo inicial (`255` = sin repetición) y `poke(0x5f5d, repeticion)` el retardo entre repeticiones; `1101` repite la aclaración. |
| 12 | PICO-8: «cuesta un token» | **CORREGIDO** | `pico8.html:1074`: «…cuesta muy pocos tokens (3 en `sfx(0)`)». |
| 13 | Zine: `corrutinas.lua` con `cocreate(move)` antes de definir `move` (C1) | **CORREGIDO** | `zine.html:582-584`: `function _init() c_move=cocreate(move) -- move ya está definida cuando PICO-8 llama a _init end`; `move` se define en `595`. El cart `p8-corrutina` ya no llama a `cocreate` durante el chunk principal. |
| 14 | Zine: «en el cart descargable no viene la hoja» (sprite 1) (M1) | **CORREGIDO** | `zine.html:87`: «el cart original `gameloop.p8.png` ya lo incluye. Si tecleas el código desde el PDF, dibuja un cuadrado de 8×8…». Coincide con el `__gfx__` decodificado (sprite 1 con 48 px no nulos). |
| 15 | Zine: Cave Diver sin `_init` ni mensajes de game over (M2) | **CORREGIDO** | `zine.html:146` avisa de que son extractos de `cave7`; `149-153` añade `_init` (`game_over=false`, `make_cave()`, `make_player()`); `237-239` añade `game over!`, `your score:` y `press× to play again!` (ya con `×`, como `cave7`/PDF p.32); `_draw` tiene rama `else` para `score:`. |
| 16 | Zine: `lander_fisica.lua` `_init` omitía `make_ground()` | **CORREGIDO** | `zine.html:296-301`: `function _init() game_over=false win=false g=0.025 make_player() make_ground() end`. |
| 17 | Zine: `estados.lua` `game_update` usaba `btnp(5)`/X | **CORREGIDO** | `zine.html:556`: `if btnp(4) then gameover_init() end -- O: game over`; las otras dos transiciones también son `btnp(4)` (`542`, `570`). |
| 18 | Zine: pill «16 recetas» | **CORREGIDO** | `zine.html:7`: `<span><b>6</b> recetas</span>`, coherente con las 6 `<article class="recipe zine">`. |
| 19 | Zine: «a 60 partículas se nota en CPU» | **CORREGIDO** | `zine.html:514`: «50 por ráfaga son 50 tablas; mide con `stat(1)` antes de optimizar»; ya no aparece la cifra de 60 partículas. |
| 20 | Godot: demo 0,28 s frente a `flash_duration = 0.15` | **CORREGIDO** | `godot.html:539` dice «0,15 s, como el `Tween` del código»; `godot.html:592` mantiene `flash_duration = 0.15`; `src/demos-godot.js:488` usa `/ 0.15`. |
| 21 | Godot: «post-proceso aditivo sobre el lienzo» | **CORREGIDO** | `godot.html:415`: «La luz 2D de Godot añade iluminación aditiva sobre el lienzo…»; ya no dice «post-proceso aditivo». |

**Recuento de la revalidación:** **21 CORREGIDO · 0 PARCIAL · 0 PENDIENTE**; las 2 observaciones menores de §6.2 también quedaron **CORREGIDAS**.

### 6.2 Observaciones menores: cerradas en la segunda revalidación

1. **`pico8.html:1051` y `1073` — ejemplo de canal fijo para el motor: CORREGIDO.** Ahora ambos dicen `sfx(0, 2)` (`-- Para forzarlo a un canal fijo sería sfx(0, 2)` y «Si lo fijas a un canal (p. ej. `sfx(0, 2)`) también funciona»), coherente con el motor `sfx(0)` del zine. No queda ninguna mención de `sfx(3, 2)` en la página.
2. **`zine.html:239` — símbolo del botón: CORREGIDO.** El mensaje ahora es `print("press× to play again!",18,72,6)`, con `×`, como el `cave7` original y el PDF p.32.

**Comprobación de los cambios anunciados fuera del alcance original:**
- `src/demos-godot.js:488`: el flash de la demo usa `dt / 0.15`, alineado con `flash_duration = 0.15` (`godot.html:592`). Correcto.
- `src/content/luz.html`: ya no aparecen «pipeline de 2D es un post-proceso» ni «cuestan prácticamente cero»; `luz.html:85` habla de «capa o pase sobre el albedo» y `454` de que la paleta y `fillp` «cuestan muy poco». No es parte de los 21 hallazgos originales y no se revisó en profundidad, pero la reformulación elimina las dos frases señaladas.
- No se detectaron regresiones en los fragmentos corregidos: los carts PICO-8 descargables (`p8-move`, `p8-jump`, `p8-tiles`, `p8-camera`, `p8-anim`, `p8-shoot`, `p8-pal`, `p8-fillp`, `p8-estados`, `p8-corrutina`) conservan sintaxis y APIs válidas tras el cambio; GDScript/GLSL de Godot no se tocaron salvo el texto y la duración.

### 6.3 Veredicto final actualizado

**APTA.** Los 4 CRÍTICO, los 5 MAYOR y los 12 MENOR de la revisión inicial están corregidos (21/21), incluidos todos los cambios obligatorios del §5, y las dos observaciones menores de §6.2 también están cerradas: `sfx(0, 2)` en `pico8.html:1051/1073` y `press× to play again!` en `zine.html:239`. No queda ningún bloqueo de exactitud, API, atribución ni código; los seis carts PICO-8 descargables son válidos tras el cambio, las tablas de paleta y el halo producen el mapeo/efecto descritos, `p8-jump` no auto-repite, el cart de corrutinas arranca y las atribuciones al zine son correctas. **Veredicto final: APTA.**


---

*Revalidación y sección 6 añadidas por el validador independiente; único archivo modificado: `research/validacion.md`.*
