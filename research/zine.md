# Zine «Game Development with PICO-8 — Issue 1» (MBoffin) — digest

> Resumen en español del zine de **Dylan Bennett (@MBoffin)**, *Game Development with PICO-8 — Issue 1* (2017, 72 páginas).
> Página oficial: <https://mboffin.itch.io/gamedev-with-pico-8-issue1> (precio «name your own price», mínimo 0).
>
> **Convención de este documento:** todo lo marcado como **[ZINE]** está tomado del PDF o de los carts del ZIP oficiales, con página/capítulo. Lo marcado como **[COMPLEMENTARIO]** **no está en el zine**: es material añadido por nosotros para cubrir huecos y se indica explícitamente.

---

## 0. Qué se obtuvo (trazabilidad y honestidad)

El zine se descargó **directamente desde itch.io** el 2026-12-25 usando el flujo gratuito de «No thanks, just take me to the downloads» (`POST /gamedev-with-pico-8-issue1/download_url` con `csrf_token` y cookies de sesión → `POST /gamedev-with-pico-8-issue1/file/<upload_id>?source=game_download` → URL firmada temporal). No hizo falta cuenta ni pago. Los archivos están en `research/zine/`:

| Archivo | Tamaño | SHA-256 | Notas |
|---|---:|---|---|
| `research/zine/Gamedev_with_PICO-8_1.pdf` | 816 153 B | `cacce968ec746e9baccd9254e9de1135e24d38239ba40bfc55395def6c4e6084` | PDF principal, 72 páginas, **con capa de texto** (extraído con el lector de PDF; no hizo falta OCR). |
| `research/zine/Gamedev_with_PICO-8_1_spreads.pdf` | 788 672 B | `f92d5f6c1b4cf976ba5554db6723a7ace0e9c99462cc131e0e728486abc360db` | Versión de 37 páginas a doble página («spreads»); mismo contenido. |
| `research/zine/zine01_code_samples.zip` | 88 193 B | `cb5febf40227b6cf11c418625304f8539276d3aae9e48c5af0fce783f869c522` | 25 carts `.p8.png` (cave, lander, gameloop, etc.). |

Contenido adicional generado al procesar la descarga:

- `research/zine/samples/zine01/...` — ZIP descomprimido tal cual: 25 carts `.p8.png` (7 sueltos + 7 pasos de Cave Diver + 11 pasos de Lander; ver §5).
- `research/zine/code/...` — **código Lua extraído** de cada `.p8.png` (25 archivos `.lua`, misma estructura de rutas). El formato `.p8.png` de 2017 usa compresión antigua `:c:\x00` (pre-v0.2.0) y codificación P8SCII; se decodificó con un script propio temporal (ya eliminado). Los únicos glifos no ASCII son `🅾️` (byte 0x8e, shift+O, botón 4) en `gamestates` y `particles`, y `❎` (byte 0x97, shift+X, botón 5) en el aviso de reinicio de `lander11`; al decodificar a UTF-8 aparecen como `\ufffd` en algunos `.lua`, por lo que en este digest se escriben como `btnp(4)` / `btnp(5)` con comentario.

**Limitaciones reales del zine (no las inventamos):** el zine **no** trae tutorial de tilemaps ni de cámara, no habla de depuración (más allá de ejecutar y probar cada paso) y no incluye disparos ni animación por temporizador. Esos huecos se marcan como **[COMPLEMENTARIO]** en §6.

---

## 1. Ficha del zine [ZINE]

- **Título:** *Game Development with PICO-8 — Issue 1*.
- **Autor:** Dylan Bennett (@MBoffin · <https://mboffin.itch.io>).
- **Año:** © 2017. Publicado el 13 de noviembre de 2017 (fecha de los uploads en itch).
- **Extensión:** 72 páginas.
- **Origen (p. 4):** material para un taller de PICO-8 con **PIGSquad** (Portland Indie Game Squad, <http://pigsquad.com/>). Inspirado por los fanzines de PICO-8 de **Arnaud De Bock** (*sectordub*).
- **Enfoque (p. 4-7):** PICO-8 como entorno de creación con restricciones (128×128, 16 colores, 8192 tokens); los carts son imágenes que contienen **todo** (código, arte, música) y se comparten/visten como los programas BASIC de revistas antiguas.
- **Agradecimiento a zep (Joseph White)** y permiso para usar el logo de PICO-8 (p. 4).
- **Palabras clave del autor:** restricciones que liberan creatividad (p. 5-6), código y arte abiertos (p. 6-7), publicar pronto y escuchar feedback (p. 33).

---

## 2. Estructura / capítulos [ZINE] (índice, p. 3)

| Capítulo | Páginas |
|---|---|
| Introduction | 4 |
| A Word About PICO-8 | 5-7 |
| **Using PICO-8** | 8 |
| — The Editors (Code, Sprite, Map, Sound, Music) | 9-13 |
| — Coordinates | 14 |
| — Programming Basics (variables, funciones, `return`, tablas) | 15-19 |
| — The Game Loop | 20-21 |
| **Tutorials** | 23 |
| — Cave Diver Tutorial (pasos 1-7 + «etc») | 24-33 |
| — Lunar Lander Tutorial (pasos 1-11 + «etc») | 34-47 |
| **PICO-8 for Game Developers** | 48 |
| — More on Tables | 49-51 |
| — Particle Systems | 52-53 |
| — Game States | 54-55 |
| — Coroutines | 56-57 |
| **Publishing Your Games** | 58 |
| — Publishing to the BBS | 59 |
| — Exporting for the Web | 60 |
| — Publishing on itch.io | 61-63 |
| **References** | 64 |
| — Code Reference (Graphics, Tables, Input, Audio, Map, Math, Strings, Colors) | 64-67 |
| — Music Reference | 68 |
| — More PICO-8 Resources | 69 |
| — PICO-8 Font Reference | 70 |

Entre capítulos hay páginas de «pico-8 community creations» con créditos de la comunidad (p. 2, 22, 71).

---

## 3. Ideas clave y «por qué se hace así» [ZINE]

1. **Las restricciones son una ventaja** (p. 5-6): una sola resolución (128×128), una paleta, un límite de 8192 tokens. No hay que decidir por docenas de resoluciones ni añadir features infinitas; se invierte el esfuerzo en pulir lo que hay.
2. **Los carts son imágenes autosuficientes** (p. 7): código, sprites, mapa, sonidos y música viven dentro del PNG; compartir un cart es compartir el juego y su fuente.
3. **Un bucle de juego limpio** (p. 20-21): `_init()` una vez, `_update()` y `_draw()` en bucle. El autor recomienda **no meter todo** en ellos, sino llamar a funciones pequeñas (`make_player`, `move_player`, `draw_player`) para que el bucle dé «una buena visión general de cómo funciona el juego».
4. **Construir por pasos y probar cada uno** (p. 23, 47): los tutoriales avanzan paso a paso; cada paso termina en «SAVE & RUN IT!». El código antiguo se imprime en gris y el nuevo en negro.
5. **Cave Diver: el jugador nunca avanza; el mundo se mueve** (p. 26-27): solo hay movimiento vertical (gravedad + salto); «el secreto del juego es que el jugador nunca se mueve hacia delante, solo arriba y abajo». La cueva es una lista de alturas (techo y suelo) por columna; añadir columnas por la derecha y borrarlas por la izquierda «a la velocidad del jugador» produce la sensación de vuelo.
6. **Aleatoriedad natural con paseo aleatorio** (p. 28): cada columna nueva parte de la anterior y varía ±3; se acota con `mid()` a los límites `top`/`btm`.
7. **`game_over` congela el mundo** (p. 29): si hay colisión, deja de actualizarse cueva y jugador; se muestra el sprite de choque y luego el mensaje de fin.
8. **Lander: gravedad acumulativa a 30 fps** (p. 35): `p.dy += g` en cada `_update()` (30 veces/s) y luego `p.y += p.dy`; el empuje (`p.thrust = 0.075`) se suma a la velocidad, no a la posición.
9. **Límites de pantalla con criterio de sprite** (p. 37): se comprueba `p.x > 119` porque `p.x` es el **borde izquierdo** de un sprite de 8 px; si pasara de 119 se saldría por la derecha.
10. **Estrellas estables con `srand(1)`** (p. 38): las estrellas se dibujan con `rndb()`; se fija la semilla (`srand(1)`) para que no parpadeen cada frame y se restaura `srand(time())` para el resto de la aleatoriedad.
11. **Terreno como lista de alturas** (p. 39-40): 128 alturas (una por píxel de ancho); primero la zona plana de la plataforma y después terreno irregular a ambos lados mediante paseo aleatorio acotado.
12. **Ganar/perder son condiciones separadas** (p. 42-43): `over_pad`, `on_pad` y `slow` deciden victoria; cualquier otra forma de tocar suelo pierde. «Siempre es buena idea poner en su propia función las cosas que hay que hacer una y otra vez».
13. **Separa el estado de juego en funciones y pestañas** (p. 54): las funciones son valores; se reasigna `_update = menu_update` / `_draw = menu_draw` para cambiar de estado. Cada estado en su propia pestaña de código (en el ZIP, separadas por `-->8`).
14. **Tablas de tablas para colecciones** (p. 49-51): cada enemigo es una tabla; `enemies` es la tabla maestra. Funciones genéricas (`make_enemy`, `update_enemy`, `draw_enemy`) aplicadas con `foreach`. La variable `e` es `local` porque «no necesitamos cada enemigo como variable propia después de añadirlo».
15. **Partículas = tablas de tablas con vida útil** (p. 52): «en su núcleo son otra tabla de tablas»; cada partícula tiene `life`/`life_start` y muere sola. La clave es tener suficientes variables para controlarlas (velocidad, gravedad, colores, tiempo entre emisiones).
16. **Corutinas para acciones que duran varios frames** (p. 56): animación scriptada o diálogo letra a letra sin bloquear el input; `yield()` devuelve el control.
17. **Publica pronto, escucha feedback** (p. 33): «no te quedes atascado añadiendo cada feature antes de dejar que otros jueguen; deja que la gente lo pruebe pronto y a menudo».
18. **Sonido como parte del «juice»** (p. 36, 44): sonido de motor mientras se pulsa el empuje (instrumento penúltimo, nota baja, velocidad 06); sonidos distintos de victoria/derrota; sonido al saltar y al chocar.

---

## 4. Recetas y técnicas del zine [ZINE]

> Todos los fragmentos son Lua de PICO-8 válido y están tomados del PDF (páginas indicadas) y/o del código extraído de los carts `.p8.png` (`research/zine/code/`). Se han corregido solo espacios/sangría para legibilidad; la lógica es la del autor.

### 4.1 Bucle de juego y organización del código (p. 20-21; `gameloop.p8.png`)

```lua
function _init()
  make_player()
end

function _update()
  move_player()
end

function _draw()
  cls() -- limpiar pantalla
  draw_player()
end

function make_player()
  px=64
  py=64
  psprite=1
end

function move_player()
  if (btn(0)) px-=1 -- izquierda
  if (btn(1)) px+=1 -- derecha
  if (btn(2)) py-=1 -- arriba
  if (btn(3)) py+=1 -- abajo
end

function draw_player()
  spr(psprite,px,py)
end
```

**Por qué (autor, p. 20-21):** `_init()` se ejecuta una vez y `_update()`/`_draw()` se repiten. Mantener el bucle «ordenado» y delegar en funciones específicas permite ver de un vistazo cómo funciona el juego. Este mismo patrón se repite en todos los ejemplos.

**Tablas de código (p. 54; ZIP):** cada pestaña del editor se separa con el marcador `-->8` en el archivo fuente; el autor recomienda una pestaña por estado (menú, juego, game over) y una para utilidades.

---

### 4.2 Coordenadas y pantalla (p. 14; `coordinates.p8.png`)

- Pantalla de **128×128** px; `(0,0)` arriba a la izquierda y `(127,127)` abajo a la derecha.
- **+x** hacia la derecha, **+y** hacia abajo (al revés que en matemáticas).
- Un sprite de 8×8 dibujado en `(40,40)` ocupa los píxeles 40..47 en ambos ejes.

```lua
-- coordinates.p8.png (p. 14): sprites en (40,40) y (88,40)
spr(1,40,40)
spr(1,88,40)
print("0,0",2,2,7)
print("127,127",99,121,7)
```

---

### 4.3 Input: botones y `btn` vs `btnp` (p. 26, 65; `gameloop.p8.png`)

PICO-8 numera los botones **0-5**: `0` izquierda, `1` derecha, `2` arriba, `3` abajo, `4` O (tecla O/Z, glifo `🅾️`), `5` X (tecla X, glifo `❎`). En la p. 26 se muestra el esquema `2 0 1 4 5`.

```lua
-- mantener pulsado (movimiento)
if (btn(0)) px-=1
if (btn(1)) px+=1

-- pulsación nueva (salto / acción)
if (btnp(2)) then player.dy-=5 end

-- cualquier botón recién pulsado
if (btnp()>0) then c_move=cocreate(move) end
if (btnp(5)) _init() -- reiniciar (botón X)
```

**Por qué (autor):** el movimiento usa `btn` (continuo, como el empuje del Lander); las acciones de un disparo usan `btnp` (solo en el frame de pulsación, para no repetir el salto en cada frame). `btnp()` sin argumento devuelve el botón pulsado (o 0); `btnp()>0` sirve para «cualquier botón» (p. 57).

---

### 4.4 Movimiento, gravedad y salto — Cave Diver (p. 25-26; `cavediver/cave2..cave7.p8.png`)

```lua
function make_player()
  player={}
  player.x=24    -- posición
  player.y=60
  player.dy=0    -- velocidad de caída
  player.rise=1  -- sprites
  player.fall=2
  player.dead=3
  player.speed=2 -- velocidad de vuelo/scroll
  player.score=0
end

function move_player()
  gravity=0.2      -- ¡cuanto mayor, más gravedad!
  player.dy+=gravity
  -- salto
  if (btnp(2)) then
    player.dy-=5
    sfx(0)
  end
  -- mover a la nueva posición
  player.y+=player.dy
  -- actualizar puntuación
  player.score+=player.speed
end
```

**Por qué (autor, p. 26-27):** el jugador **no se desplaza en x**; solo sube y baja. La posición x fija (`24`) y el avance de la cueva dan la ilusión de lado. La gravedad se suma cada frame; el salto es un impulso negativo instantáneo (`-5`). El autor invita a cambiar `gravity` («¿gravedad demasiado leve? ¡hazla más fuerte!», p. 23).

---

### 4.5 Mundo procedural y scroll — Cave Diver (p. 27-28; `cave.p8.png` / `cavediver/cave3..cave7`)

La cueva es una **lista de tablas** con `top` y `btm` por columna; se dibuja una línea vertical por columna.

```lua
function make_cave()
  cave={{["top"]=5,["btm"]=119}}
  top=45 -- ¿hasta dónde puede bajar el techo?
  btm=85 -- ¿hasta dónde puede subir el suelo?
end

function update_cave()
  -- quitar la parte de atrás de la cueva
  if (#cave>player.speed) then
    for i=1,player.speed do
      del(cave,cave[1])
    end
  end

  -- añadir más cueva por delante
  while (#cave<128) do
    local col={}
    local up=flr(rnd(7)-3)   -- -3..3
    local dwn=flr(rnd(7)-3)  -- -3..3
    col.top=mid(3,cave[#cave].top+up,top)
    col.btm=mid(btm,cave[#cave].btm+dwn,124)
    add(cave,col)
  end
end

function draw_cave()
  top_color=5 -- ¡juega con estos colores!
  btm_color=5
  for i=1,#cave do
    line(i-1,0,i-1,cave[i].top,top_color)
    line(i-1,127,i-1,cave[i].btm,btm_color)
  end
end
```

**Por qué (autor, p. 27-28):** «La cueva es realmente una lista, de izquierda a derecha, de cuánto bajar el techo y cuánto subir el suelo en cada columna. Cuanto más rápido añadimos columnas al final y quitamos del principio, más rápido fluye la cueva». Para que parezca natural, cada columna nueva se desvía «solo un poco» (±3) respecto a la última y se acota con `mid()` a los límites. `#cave` es siempre 128 = una columna por píxel. Las columnas se dibujan en `x = i-1` porque la tabla Lua empieza en índice 1.

---

### 4.6 Colisiones — Cave Diver (p. 29; `cave.p8.png`)

```lua
function _update()
  if (not game_over) then
    update_cave()
    move_player()
    check_hit()
  end
end

function check_hit()
  for i=player.x,player.x+7 do
    if (cave[i+1].top>player.y or cave[i+1].btm<player.y+7) then
      game_over=true
      sfx(1)
    end
  end
end
```

**Por qué (autor, p. 29):**
- Se recorre cada **columna de píxel** que ocupa el sprite (8 columnas: `player.x` a `player.x+7`).
- Se usa `cave[i+1]` porque la lista `cave` es 1-indexada y la columna `cave[i+1]` se dibuja en pantalla en `x=i` (en `draw_cave`, `line(i-1, ...)`), es decir, el índice de pantalla `i` corresponde a `cave[i+1]`.
- El sprite choca si el techo de esa columna está **por debajo** de su borde superior (`top > player.y`) o si el suelo está **por encima** de su borde inferior (`btm < player.y+7`).
- Al colisionar se activa `game_over` y suena `sfx(1)`; `_update()` deja de llamar a `update_cave()`/`move_player()`, congelando el juego.

El reinicio es parte del mismo estado (p. 32):

```lua
function _update()
  if (not game_over) then
    update_cave()
    move_player()
    check_hit()
  else
    if (btnp(5)) _init() -- reiniciar
  end
end
```

y en `_draw()` se muestra el marcador o el mensaje final (p. 30-32):

```lua
if (game_over) then
  print("game over!",44,44,7)
  print("your score:"..player.score,34,54,7)
  print("press × to play again!",18,72,6)
else
  print("score:"..player.score,2,2,7)
end
```

**Por qué (autor, p. 32):** `_init()` reconstruye todo el estado (jugador y cueva), así que llamarlo de nuevo es un reinicio completo y sencillo.

---

### 4.7 Física de nave y límites de pantalla — Lunar Lander (p. 35-37; `lander/lander2..lander4.p8.png`, final en `lander11`)

```lua
function _init()
  g=0.025 -- gravedad
  make_player()
end

function make_player()
  p={}
  p.x=60        -- posición
  p.y=8
  p.dx=0        -- movimiento
  p.dy=0
  p.sprite=1
  p.alive=true
  p.thrust=0.075
end

function move_player()
  p.dy+=g       -- añadir gravedad

  thrust()

  p.x+=p.dx     -- mover de verdad
  p.y+=p.dy     -- al jugador

  stay_on_screen()
end

function thrust()
  -- añadir empuje al movimiento
  if (btn(0)) p.dx-=p.thrust
  if (btn(1)) p.dx+=p.thrust
  if (btn(2)) p.dy-=p.thrust

  -- sonido de motor
  if (btn(0) or btn(1) or btn(2)) sfx(0)
end

function stay_on_screen()
  if (p.x<0) then   -- lado izquierdo
    p.x=0
    p.dx=0
  end
  if (p.x>119) then -- lado derecho
    p.x=119
    p.dx=0
  end
  if (p.y<0) then   -- lado superior
    p.y=0
    p.dy=0
  end
end
```

**Por qué (autor, p. 35):** `_update()` corre 30 veces por segundo, así que sumar `g` a `p.dy` cada frame produce una caída acelerada. El empuje **acumula velocidad** (`p.dx`/`p.dy`), no posición, y por eso la nave «resbala». **Por qué 119 (p. 37):** `p.x` es el borde izquierdo del sprite de 8 px; con 128 de ancho, el último valor válido para no salirse es `127-8=119`. Al tocar un borde se anula la velocidad en ese eje (`dx=0`/`dy=0`) para no quedarse «pegado».

**Sonido del motor (p. 36):** `sfx(0)` se llama en cada frame mientras se empuja. Nota del autor: instrumento **penúltimo** del Sound Editor, velocidad `06`, un solo punto de sonido y nota grave («cuanto más baja la nota, más a motor suena»).

---

### 4.8 Terreno procedural y plataforma — Lunar Lander (p. 38-41; `lander/lander5..lander7.p8.png`)

```lua
function rndb(low,high)
  return flr(rnd(high-low+1)+low)
end

function draw_stars()
  srand(1) -- misma secuencia cada frame para que no «salten»
  for i=1,50 do
    pset(rndb(0,127),rndb(0,127),rndb(5,7))
  end
  srand(time()) -- restaurar aleatoriedad
end

function make_ground()
  gnd={}
  local top=96  -- punto más alto
  local btm=120 -- punto más bajo

  -- situar la plataforma de aterrizaje
  pad={}
  pad.width=15
  pad.x=rndb(0,126-pad.width)
  pad.y=rndb(top,btm)
  pad.sprite=2

  -- terreno plano en la plataforma
  for i=pad.x,pad.x+pad.width do
    gnd[i]=pad.y
  end

  -- terreno irregular a la derecha
  for i=pad.x+pad.width+1,127 do
    local h=rndb(gnd[i-1]-3,gnd[i-1]+3)
    gnd[i]=mid(top,h,btm)
  end

  -- terreno irregular a la izquierda
  for i=pad.x-1,0,-1 do
    local h=rndb(gnd[i+1]-3,gnd[i+1]+3)
    gnd[i]=mid(top,h,btm)
  end
end

function draw_ground()
  for i=0,127 do
    line(i,gnd[i],i,127,5)
  end
  spr(pad.sprite,pad.x,pad.y,2,1) -- plataforma de 2x1 sprites (16x8)
end
```

**Por qué (autor, p. 38-41):**
- `rnd(n)` devuelve entre 0 y n, así que el autor define `rndb(low,high)` para rangos cerrados arbitrarios (el mismo helper se reutiliza en partículas).
- `srand(1)` antes de dibujar las estrellas produce siempre la misma secuencia en cada frame (estrellas fijas), y `srand(time())` devuelve el generador a aleatorio para el resto del juego.
- El suelo son **128 alturas** (una por píxel de ancho): dibujar es simplemente una línea vertical por columna desde `gnd[i]` hasta 127.
- La plataforma mide 15 px de ancho, se coloca primero plana (`gnd[i]=pad.y`) y el resto del terreno se genera «caminando» desde ella con variación ±3 y `mid()` para no salir de `top..btm`.
- El sprite de la plataforma es de 2×1 sprites (`spr(sprite, x, y, 2, 1)`).

---

### 4.9 Colisión de aterrizaje — Lunar Lander (p. 42-44; `lander/lander8..lander9.p8.png`)

```lua
function check_land()
  l_x=flr(p.x)   -- borde izquierdo de la nave
  r_x=flr(p.x+7) -- borde derecho
  b_y=flr(p.y+7) -- borde inferior

  over_pad=l_x>=pad.x and r_x<=pad.x+pad.width
  on_pad=b_y>=pad.y-1
  slow=p.dy<1

  if (over_pad and on_pad and slow) then
    end_game(true)                -- aterrizaje suave sobre la plataforma
  elseif (over_pad and on_pad) then
    end_game(false)               -- sobre la plataforma, pero demasiado rápido
  else
    for i=l_x,r_x do              -- cualquier otro suelo = choque
      if (gnd[i]<=b_y) end_game(false)
    end
  end
end

function end_game(won)
  game_over=true
  win=won
  if (win) then sfx(1) else sfx(2) end
end
```

**Por qué (autor, p. 42-43):** hay tres casos («aterriza entero sobre la plataforma y despacio» = victoria; «entero sobre la plataforma pero rápido» = derrota; «toca cualquier otro terreno» = derrota). Se calculan primero los bordes del sprite (8×8) y se comparan con la plataforma; para el terreno se recorre cada columna del sprite y si `gnd[i] <= b_y` (el suelo está a la altura o por encima del borde inferior) se pierde. El autor subraya que la comprobación de victoria/derrota se encapsula en `end_game()`.

Visuales finales (p. 45-46):

```lua
function draw_player()
  spr(p.sprite,p.x,p.y)
  if (game_over and win) then
    spr(4,p.x,p.y-8) -- bandera de victoria
  elseif (game_over) then
    spr(5,p.x,p.y)   -- explosión
  end
end
```

```lua
if (game_over) then
  if (win) then
    print("you win!",48,48,11)
  else
    print("too bad!",48,48,8)
  end
  print("press ❎ to play again",20,70,5)
end
```

---

### 4.10 Animación de sprites — el enfoque del zine: **por estado** (p. 24-25, 45)

El zine **no** usa contadores de frames ni temporizadores. La animación del Cave Diver es **selección de sprite según la física**: sprite `1` (`rise`) si sube, `2` (`fall`) si cae, `3` (`dead`) si `game_over`. El Lander superpone bandera (`4`) o explosión (`5`) según `win`.

```lua
function draw_player()
  if (game_over) then
    spr(player.dead,player.x,player.y)
  elseif (player.dy<0) then
    spr(player.rise,player.x,player.y)
  else
    spr(player.fall,player.x,player.y)
  end
end
```

**Por qué (autor):** el estado de la física ya contiene la información de la pose; no hace falta una máquina de animación. Es la mínima inversión para «dar vida» al personaje (Sprite Editor, p. 24). Para animación por fotogramas con temporizador, ver §6.2 **[COMPLEMENTARIO]**.

---

### 4.11 Tablas de tablas: entidades (p. 49-51; `tables.p8.png`)

```lua
function _init()
  enemies={}
  for i=1,20 do
    make_enemy(rnd(128),rnd(128))
  end
end

function make_enemy(x,y)
  local e={}
  e.x=x
  e.y=y
  e.sprite=1
  add(enemies,e)
end

function update_enemy(e)
  e.x+=rnd(2)-1
  e.y+=rnd(2)-1
  if (e.x<0 or e.x>119 or e.y<0 or e.y>119) then
    del(enemies,e)
  end
end

function draw_enemy(e)
  spr(e.sprite,e.x,e.y)
end

function _update()
  foreach(enemies,update_enemy)
end

function _draw()
  cls()
  foreach(enemies,draw_enemy)
end
```

Formas alternativas de recorrer la tabla (p. 51; el autor indica que son solo ejemplos, no parte del juego):

```lua
-- método 1
foreach(enemies,draw_enemy)
-- método 2
for i=1,#enemies do
  draw_enemy(enemies[i])
end
-- método 3
for e in all(enemies) do
  draw_enemy(e)
end
```

**Por qué (autor, p. 49-50):** una colección de cosas (enemigos, columnas de cueva, alturas de suelo) se modela como tabla de tablas. Se separan funciones genéricas que actúan sobre **un** elemento y luego se aplican con un bucle en `_update()`/`_draw()`. `local e` es temporal porque solo interesa dentro de `make_enemy`.

---

### 4.12 Partículas (p. 52-53; `particles.p8.png`)

Fuente de partículas con gravedad, rebote en el suelo, vida y degradado de color; `🅾️` (botón 4) lanza una ráfaga.

```lua
function _init()
  ps={}       -- tabla de partículas vacía
  g=0.1       -- gravedad de las partículas
  max_vel=2   -- velocidad inicial máxima
  min_time=2  -- tiempo mín/máx entre partículas
  max_time=5
  min_life=90 -- vida útil de la partícula
  max_life=120
  t=0         -- contador
  cols={1,1,1,13,13,12,12,7} -- colores
  burst=50
  next_p=rndb(min_time,max_time)
end

function rndb(low,high)
  return flr(rnd(high-low+1)+low)
end

function _update()
  t+=1
  if (t==next_p) then
    add_p(64,64)
    next_p=rndb(min_time,max_time)
    t=0
  end
  -- ráfaga
  if (btnp(4)) then -- en el cart: glifo 🅾️
    for i=1,burst do add_p(64,64) end
  end
  foreach(ps,update_p)
end

function _draw()
  cls()
  foreach(ps,draw_p)
end

function add_p(x,y)
  local p={}
  p.x,p.y=x,y
  p.dx=rnd(max_vel)-max_vel/2
  p.dy=rnd(max_vel)*-1
  p.life_start=rndb(min_life,max_life)
  p.life=p.life_start
  add(ps,p)
end

function update_p(p)
  if (p.life<=0) then
    del(ps,p) -- eliminar partículas viejas
  else
    p.dy+=g    -- gravedad
    if ((p.y+p.dy)>127) p.dy*=-0.8
    p.x+=p.dx  -- actualizar posición
    p.y+=p.dy
    p.life-=1  -- morir un poco
  end
end

function draw_p(p)
  local pcol=flr(p.life/p.life_start*#cols+1)
  pset(p.x,p.y,cols[pcol])
end
```

**Por qué (autor, p. 52):**
- Reutiliza el patrón de tablas de tablas: `foreach(ps, update_p)` y `foreach(ps, draw_p)`.
- Cada partícula muere sola cuando `life<=0` (el `del` ocurre dentro del bucle).
- `p.dy = rnd(max_vel)*-1` da velocidad inicial hacia arriba; `p.dx = rnd(max_vel)-max_vel/2` da dispersión horizontal centrada.
- `p.life_start` permite calcular el color por proporción de vida restante (`life/life_start * #cols + 1`): las partículas cambian de color al «apagarse».
- Rebote simple: si el siguiente `y` supera 127, se invierte `dy` con pérdida de energía (`*-0.8`).
- Emisor por temporizador: `t` cuenta frames y cada `next_p` (aleatorio entre 2 y 5) crea una partícula; el botón `🅾️` crea `burst=50` de golpe.
- El autor invita a tocar los valores: «suficientes variables para tener buen control sobre cada partícula».

---

### 4.13 Estados de juego (p. 54-55; `gamestates.p8.png`)

```lua
function _init() menu_init() end

function menu_init()
  _update=menu_update
  _draw=menu_draw
end

function menu_update()
  if (btnp(4)) game_init() -- en el cart: glifo 🅾️; jugar
end

function menu_draw()
  print("menu!") -- código de dibujo del menú
end
-->8
function game_init()
  _update=game_update
  _draw=game_draw
end

function game_update()
  if (btnp(4)) gameover_init() -- en el cart: glifo 🅾️
end

function game_draw()
  print("game!") -- código de dibujo del juego
end
-->8
function gameover_init()
  _update=gameover_update
  _draw=gameover_draw
end

function gameover_update()
  if (btnp(4)) menu_init() -- en el cart: glifo 🅾️; volver al menú
end

function gameover_draw()
  print("game over!") -- código de dibujo de game over
end
```

**Por qué (autor, p. 54):**
- En PICO-8 las funciones son valores: `_update` y `_draw` (los nombres que el bucle llama siempre) pueden apuntar al código de otro estado. `menu_init()` **no** dibuja el menú: solo reasigna los manejadores.
- Cada estado vive en su propia pestaña de código (`-->8`), lo que «ayuda a separar mentalmente las funciones de cada estado».
- Las transiciones las dispara el botón `🅾️` (p. 55: «Use shift-O for the 🅾️ symbol»).

---

### 4.14 Corutinas (p. 56-57; `coroutines.p8.png`)

```lua
function _init()
  c_move=cocreate(move)
end

function _update()
  if c_move and costatus(c_move)!="dead" then
    coresume(c_move)
  else
    c_move=nil
  end
  if (btnp()>0) c_move=cocreate(move) -- cualquier botón reinicia
end

function _draw()
  cls(1)
  circ(x,y,r,12)
  print(current,4,4,7)
end

function move()
  x,y,r=32,32,8

  current="left to right"
  for i=32,96 do
    x=i
    yield()
  end

  current="top to bottom"
  for j=32,96 do -- de arriba abajo
    y=j
    yield()
  end

  current="back to start"
  for i=96,32,-1 do -- de vuelta al inicio
    x,y=i,i
    yield()
  end
end
```

**Por qué (autor, p. 56):**
- La mayoría de funciones deben terminar dentro de un frame; una corrutina puede **ceder el control** (`yield()`) y continuar en un frame posterior, lo que permite animaciones/guiones que duran tiempo sin dejar de leer input.
- `cocreate(fn)` crea la corrutina (no arranca); `coresume(c)` avanza hasta el siguiente `yield()`; `costatus(c)` devuelve `"running"`, `"suspended"` o `"dead"`; `yield()` devuelve el control.
- La corrutina se reanuda **una vez por frame** desde `_update()`, así que cada iteración del `for` con `yield()` dibuja un paso de animación (el círculo se mueve 1 px por frame).
- `if (btnp()>0)` reinicia la corrutina con cualquier botón.

---

### 4.15 Sonido y música (p. 12-13, 31, 36, 44, 66, 68)

Del zine:

- **Sound Editor (p. 12):** hasta 64 sonidos, 32 notas cada uno; control de frecuencia, instrumento, volumen y efecto por nota; velocidad global; bucles. Dos modos: **pitch mode** (SFX simples) y **tracker mode** (música; teclado como piano, referencia p. 68).
- **Music Editor (p. 13):** patrones con 4 canales; cada canal referencia un sonido. Botones de **start** (flecha derecha), **loop** (flecha izquierda) y **stop** (cuadrado): al acabar un patrón, si hay loop busca hacia atrás el start; si hay stop, para.
- **Referencia (p. 66):** `sfx(n,[c],[o],[l])` (canal, nota inicial, nº de notas), `music(n,[fade],[chan])` (fade en ms; chan como máscara de bits reservada a música).
- **Uso en los tutoriales:**
  - Cave Diver: `sfx(0)` al saltar (p. 31) y `sfx(1)` al chocar (p. 31).
  - Lander: `sfx(0)` en cada frame mientras se pulsa empuje (p. 36), `sfx(1)` al ganar y `sfx(2)` al perder (p. 44).
  - Ajustes de diseño: instrumento penúltimo + nota baja + velocidad 06 para el motor (p. 36); «fijarse en velocidad, instrumento y volumen» de los sonidos de victoria/derrota (p. 44).

```lua
-- ejemplos del zine
if (btnp(2)) then player.dy-=5 sfx(0) end          -- salto (p.31)
if (btn(0) or btn(1) or btn(2)) sfx(0)              -- motor (p.36)
if (win) then sfx(1) else sfx(2) end                -- victoria/derrota (p.44)
-- documentación de la referencia (p.66)
sfx(n,[c],[o],[l])
music(n,[fade],[chan])
```

**No hay** un tutorial que llame a `music()` en el código: la música se explica en los editores y en la referencia.

---

### 4.16 Tilemaps en el zine (p. 11, 64-66): editor y referencia, **sin receta**

Lo que sí dice el zine [ZINE]:
- **Map Editor (p. 11):** los tiles del mapa usan los sprites 8×8 del Sprite Editor; **16×16 tiles llenan una pantalla 128×128**. Tamaño máximo 128 tiles de ancho × 64 de alto, pero **la mitad inferior del mapa comparte espacio con las pestañas 3 y 4 de sprites** (256 sprites en 4 pestañas; las 2 últimas se comparten con el mapa). El sprite **#0** es el «borrador» (eraser) en el mapa. Atajos: zoom, pan con Espacio, Q/W y -/= para sprite anterior/siguiente, Shift para fila, 1/2 color, flechas para loop, clic derecho selecciona.
- **Referencia (p. 66):** `mget(x,y)` devuelve el número de sprite en la celda `(x,y)` del mapa; `mset(x,y,[s])` cambia la celda; `map(mx,my,sx,sy,w,h,[l])` dibuja tiles desde `(mx,my)` del mapa en `(sx,sy)` de pantalla, `w`×`h` tiles, con `l` como máscara de flags (`0` = todos).

**Honestidad:** ninguno de los dos tutoriales usa `map()`/`mget()`; Cave Diver y Lander construyen el mundo con **listas de alturas** (p. 27-28, 39-40). No hay receta de tilemaps en el zine. Ver §6.1 para un ejemplo **[COMPLEMENTARIO]**.

---

### 4.17 Cámara y scroll en el zine

**No hay cámara** en el zine (ni `camera()` en la referencia de p. 64-67). La única técnica de «scroll» es la de Cave Diver (p. 27): el jugador está fijo en `x=24` y la lista `cave` se desplaza borrando columnas por la izquierda y añadiendo por la derecha (`del`/`add`), con `player.speed` columnas por frame. Lander usa una pantalla fija de 128×128. Ver §6.3 **[COMPLEMENTARIO]** para `camera()`.

---

### 4.18 Game feel en el zine

No hay un capítulo formal de «game feel», pero el autor da recomendaciones concretas:
- **Tunear a mano** (p. 23): «gravedad demasiado leve? ¡hazla más fuerte!»; colores de cueva configurables (`top_color`, `btm_color`, p. 28); valores de partículas editables (p. 52).
- **Feedback inmediato** por sonido y sprite: salto con `sfx(0)`, choque con `sfx(1)` y sprite `dead` (p. 29-31); bandera/explosión al terminar (p. 45); sonido de motor continuo (p. 36).
- **Final dramático** (p. 43-44): tras `check_land`, el autor añade primero sonido y luego visuales para que el final no sea «simplemente se para».
- **Playtest temprano** (p. 33): dejar jugar antes de añadir todas las features; el feedback real manda sobre lo que «suena divertido en tu cabeza».

---

### 4.19 Depuración en el zine

**No hay sección de depuración.** El método del zine es iterativo: cada paso termina en «SAVE & RUN IT!», se guarda con `save nombre` / `Ctrl-S` y se carga con `load nombre` / `Ctrl-R` (p. 8, 23). El zine muestra información en pantalla con `print()` (puntuación, mensajes de estado, p. 30-32, 46) y recomienda «jugar y trastear» (p. 23). No menciona `printh()`, breakpoints ni el debugger. Ver §6.5 **[COMPLEMENTARIO]**.

---

### 4.20 Publicación (p. 58-63)

**Preparar el cart (p. 58):**
1. Dos comentarios en las dos primeras líneas del código → se convierten en **título y autor** del cart.
2. Jugar y pulsar **F7** cuando la pantalla se vea como se quiera → imagen de etiqueta; guardar.
3. `ESC` a modo comando y `save tu_juego.png` → cart compartible (`.p8.png`).

**BBS de Lexaloffle (p. 59):**
- Ir a <http://lexaloffle.com/pico-8.php?page=submit>, «Post a Cartridge» y subir el `.p8.png`.

**Exportar para la web (p. 60):**
- En modo comando: `export tu_juego.html` → genera `tu_juego.js` y `tu_juego.html` (el HTML es una plantilla; se puede editar, pero hay que subir también el JS). `folder` lista los archivos. Abrir el HTML en el navegador para probar.

**Publicar en itch.io (p. 61-63):**
1. Exportar con `export index.html` (**importante**: nombre `index.html`, no el del juego) → genera `index.html` e `index.js`.
2. Comprimir **ambos** en un ZIP.
3. En itch.io: cuenta → menú de perfil → «Upload new project». Captura con **F6** mientras se juega (buena portada).
4. «Kind of project» = **HTML**; subir el ZIP y esperar a que termine.
5. Marcar «This file will be played in the browser».
6. Como la pantalla es cuadrada, **ambas dimensiones del viewport a 640** px.
7. Etiquetas recomendadas: `pico-8`, etc.; «Save & view page», revisar la vista previa, cambiar **Draft → Public** y guardar.

---

## 5. Code samples del ZIP (`zine01_code_samples.zip`) [ZINE]

25 carts `.p8.png`, todos decodificados a Lua en `research/zine/code/` (mismas rutas que abajo, con extensión `.lua`). Todos usan compresión `:c:` (PICO-8 2017) y los pasos de los tutoriales corresponden a las páginas del zine.

### Cartuchos sueltos (`samples/zine01/*.p8.png`)

| Archivo | Demuestra | Página |
|---|---|---|
| `gameloop.p8.png` | Bucle `_init/_update/_draw` delegando en `make_player/move_player/draw_player`; movimiento en 4 direcciones con `btn`; `cls()` en `_draw`. | 20-21 |
| `coordinates.p8.png` | Coordenadas 128×128, origen arriba-izquierda, `+y` hacia abajo; sprites en `(40,40)` y `(88,40)`, ejes y etiquetas. | 14 |
| `tables.p8.png` | Tabla de tablas `enemies`; `make_enemy`, `update_enemy`, `draw_enemy`; `foreach`; `add`/`del`; 20 enemigos aleatorios. | 49-51 |
| `particles.p8.png` | Fuente de partículas: gravedad, rebote, vida, degradado de color, emisor por temporizador y ráfaga con 🅾️. | 52-53 |
| `gamestates.p8.png` | Estados de juego (menú → juego → game over) reasignando `_update`/`_draw`; pestañas separadas con `-->8`; transiciones con `btnp(🅾️)`. | 54-55 |
| `coroutines.p8.png` | `cocreate`/`coresume`/`costatus`/`yield`; movimiento por fases de un círculo, reinicio con cualquier botón (`btnp()>0`). | 56-57 |
| `cave.p8.png` | **Cave Diver completo** (equivalente a `cavediver/cave7`): gravedad, salto, cueva procedural, colisión, puntuación, sonidos, game over y reinicio. | 24-32 |

### Tutorial Cave Diver (`samples/zine01/cavediver/*.p8.png`)

| Archivo | Paso / qué añade | Página |
|---|---|---|
| `cave1.p8.png` | Paso 1: `player` (x, y, dy, sprites 1/2/3, speed, score), dibujo del jugador y `game_over`. | 24-25 |
| `cave2.p8.png` | Paso 2: gravedad (`0.2`), salto con `btnp(2)` (`dy-=5`), integración de posición. | 26 |
| `cave3.p8.png` | Paso 3: `make_cave`/`update_cave`/`draw_cave`; lista de columnas, `del`/`add`, paseo aleatorio ±3 con `mid`. | 27-28 |
| `cave4.p8.png` | Paso 4: `check_hit` por columnas de píxel, `game_over`, congelar simulaciones. | 29 |
| `cave5.p8.png` | Paso 5: puntuación (`score += speed`), HUD y textos de game over. | 30 |
| `cave6.p8.png` | Paso 6: sonidos (`sfx(0)` salto, `sfx(1)` choque). | 31 |
| `cave7.p8.png` | Paso 7: reinicio con `btnp(5)` llamando a `_init()` y texto «press × to play again!». | 32 |

### Tutorial Lunar Lander (`samples/zine01/lander/*.p8.png`)

| Archivo | Paso / qué añade | Página |
|---|---|---|
| `lander1.p8.png` | Paso 1: tabla `p` (x, y, dx, dy, sprite, alive, thrust), `draw_player`. | 34 |
| `lander2.p8.png` | Paso 2: gravedad global `g=0.025`, `move_player` (acumular velocidad y posición). | 35 |
| `lander3.p8.png` | Paso 3: empuje con `btn(0/1/2)`, `thrust=0.075`, `sfx(0)` de motor. | 36 |
| `lander4.p8.png` | Paso 4: `stay_on_screen()` con límites 0/119 y anulación de velocidad. | 37 |
| `lander5.p8.png` | Paso 5: `rndb(low,high)`, estrellas con `srand(1)`/`srand(time())`, `pset`. | 38 |
| `lander6.p8.png` | Paso 6: `make_ground` (128 alturas, plataforma plana + terreno irregular con `mid`), `draw_ground`. | 39-40 |
| `lander7.p8.png` | Paso 7: plataforma como sprite 2×1 (`spr(...,2,1)`). | 41 |
| `lander8.p8.png` | Paso 8: `check_land` (over_pad/on_pad/slow), `end_game(won)`, `win`. | 42-43 |
| `lander9.p8.png` | Paso 9: `sfx(1)` victoria / `sfx(2)` derrota. | 44 |
| `lander10.p8.png` | Paso 10: bandera (sprite 4) y explosión (sprite 5) en `draw_player`. | 45 |
| `lander11.p8.png` | Paso 11: mensajes «you win!/too bad!», reinicio con `btnp(5)` → `_init()`. | 46 |

**Verificado:** los 25 `.p8.png` se decodificaron sin errores; los 25 `.lua` están en `research/zine/code/`. `cave.lua` es byte a byte idéntico a `cavediver/cave7.lua` (el cart final está duplicado en la raíz del ZIP).

---

## 6. [COMPLEMENTARIO] Recetas para los huecos del zine

> **Nada de esta sección está en el zine.** Son ejemplos construidos para cubrir los temas que el enunciado pide y que el zine no trata (tilemaps, cámara, animación por frames, disparos, depuración). Usan las APIs estándar de PICO-8 y, cuando se indica, el patrón de tablas del propio zine.

### 6.1 Tilemap con `map()`/`mget()` [COMPLEMENTARIO]

La referencia del zine (p. 66) documenta `map`, `mget`, `mset`, pero no hay ejemplo. Un mapa de 16×16 tiles de 8 px cubre los 128×128 de pantalla:

```lua
-- COMPLEMENTARIO (no está en el zine)
function _draw()
  cls()
  map(0,0,0,0,16,16) -- mapa desde (0,0) a pantalla (0,0), 16x16 tiles
  spr(1,px,py)
end

-- cambiar un tile del mapa (por ejemplo, al recogerlo)
mset(tx,ty,0) -- 0 es el sprite «borrador» (p. 11)

-- colisión con tiles (suponiendo que el tile 1 es sólido)
function solid(tx,ty)
  return mget(tx,ty)==1
end
```

### 6.2 Animación de sprites por temporizador [COMPLEMENTARIO]

El zine solo cambia de sprite por estado (§4.10). Para animar por frames:

```lua
-- COMPLEMENTARIO (no está en el zine)
t=0
function _update()
  t+=1/30 -- 30 fps
end

function draw_player()
  local frame=flr(t*8)%2 -- 8 cambios por segundo, 2 frames
  spr(16+frame,player.x,player.y)
end
```

### 6.3 Cámara y mapa más grande que la pantalla [COMPLEMENTARIO]

El zine no usa `camera()`. Para seguir al jugador en un mapa de `map_w`×`map_h` tiles:

```lua
-- COMPLEMENTARIO (no está en el zine)
function _draw()
  local cx=mid(0,player.x-64,map_w*8-128)
  local cy=mid(0,player.y-64,map_h*8-128)
  camera(cx,cy)
  map(0,0,0,0,map_w,map_h)
  camera(0,0) -- restaurar para dibujar el HUD
  print("score:"..score,2,2,7)
end
```

(Si el mapa es menor que la pantalla, `mid()` con límites negativos no aplica; en ese caso simplemente `camera(0,0)`.)

### 6.4 Disparos con el patrón de tablas del zine [COMPLEMENTARIO]

El zine enseña tablas de tablas (p. 49-51) pero su ejemplo son enemigos. El mismo patrón sirve para balas:

```lua
-- COMPLEMENTARIO: construido con el patrón de tablas de p.49-51
bullets={}

function shoot()
  local b={}
  b.x=player.x+7
  b.y=player.y+2
  b.dx=4
  add(bullets,b)
end

function update_bullet(b)
  b.x+=b.dx
  if (b.x>127) then del(bullets,b) end
end

function draw_bullet(b)
  rectfill(b.x,b.y,b.x+2,b.y+2,10)
end

-- en _update(): if (btnp(5)) shoot()  then  foreach(bullets,update_bullet)
-- en _draw():   foreach(bullets,draw_bullet)
```

### 6.5 Depuración [COMPLEMENTARIO]

El zine no cubre depuración. En PICO-8, además de `print()` en pantalla (lo que hace el zine), `printh(valor)` escribe texto en la consola del ordenador (útil para valores que no caben en pantalla), y el manual oficial (<https://www.lexaloffle.com/dl/docs/pico-8_manual.html>) documenta el debugger y `stat()`. Para este digest, la práctica recomendada es la del zine: cambios pequeños, «SAVE & RUN IT!» tras cada paso (p. 23) y mensajes de estado visibles (`print`, p. 30-32, 46).

---

## 7. Cobertura de los temas solicitados

| Tema pedido | ¿En el zine? | Dónde |
|---|---|---|
| Bucle de juego | Sí | p. 20-21; `gameloop.p8.png` (§4.1) |
| Movimiento | Sí | p. 21, 25-26, 35-38 (§4.1, 4.4, 4.7) |
| Colisiones | Sí | p. 29, 42-43 (§4.6, 4.9) |
| Animación de sprites | Parcial: por estado (subir/caer/muerto, bandera/explosión) | p. 24-25, 45 (§4.10); animación por timer solo complementaria (§6.2) |
| Tilemaps | Solo editor y referencia de funciones; **sin tutorial** | p. 11, 64-66 (§4.16); ejemplo complementario (§6.1) |
| Input | Sí: `btn`, `btnp`, mapa 0-5, `btnp()>0` | p. 26, 36, 57, 65 (§4.3) |
| Sonido/música | Sí: editores, `sfx`, `music` en referencia y uso de `sfx` en ambos tutoriales | p. 12-13, 31, 36, 44, 66, 68 (§4.15) |
| Cámara | **No**; solo scroll por lista de columnas en Cave Diver | p. 27 (§4.17, §4.5); `camera()` complementario (§6.3) |
| Game feel | Recomendaciones dispersas, no capítulo | p. 23, 33, 36, 43-45 (§4.18) |
| Organización del código | Sí: bucle limpio, funciones, pestañas, tablas de tablas, estados | p. 20-21, 49-55 (§4.1, 4.11, 4.13) |
| Depuración | **No** (solo probar cada paso) | p. 23 (§4.19); nota complementaria (§6.5) |
| Publicación | Sí: BBS, export HTML5, itch.io | p. 58-63 (§4.20) |
| Disparos | **No** | ejemplo complementario (§6.4) |

**Recetas atribuibles al zine (≥ 8, cumplidas):** bucle y organización (4.1), coordenadas (4.2), input (4.3), salto/gravedad Cave Diver (4.4), mundo procedural/scroll (4.5), colisión Cave Diver (4.6), física/límites Lander (4.7), terreno procedural + estrellas (4.8), colisión aterrizaje (4.9), animación por estado (4.10), tablas de tablas (4.11), partículas (4.12), estados de juego (4.13), corutinas (4.14), sonido (4.15), publicación (4.20).

---

## 8. Referencias del zine (p. 69) y enlaces útiles

- Página oficial del zine: <https://mboffin.itch.io/gamedev-with-pico-8-issue1>
- Descarga usada: `Gamedev_with_PICO-8_1.pdf`, `Gamedev_with_PICO-8_1_spreads.pdf`, `zine01_code_samples.zip` (itch.io, 13 nov 2017).
- Sitio oficial de PICO-8: <https://www.pico-8.com>
- BBS de PICO-8: <https://www.lexaloffle.com/bbs/?cat=7>
- Manual oficial (PICO-8): <https://www.lexaloffle.com/dl/docs/pico-8_manual.html>
- Envío de carts al BBS: <http://lexaloffle.com/pico-8.php?page=submit>
- Fanzines de PICO-8 de Arnaud De Bock: <https://sectordub.itch.io/pico-8-fanzine-1> (y 2-4)
- PICO-8 Cheatsheet (Carlos Aguilar): <https://neko250.github.io/pico8-api>
- Awesome PICO-8 (Felipe Bueno): <https://github.com/felipebueno/awesome-PICO-8>
- PICO-8 Resources (Marco Secchi): <https://pico-8-resources.zeef.com/marco.secchi> (enlace citado en el zine; puede estar caído)
- PIGSquad: <http://pigsquad.com/> · <https://patreon.com/pigsquad>
- Nota técnica de extracción: formato `.p8.png` documentado en <http://pico8wiki.com/index.php?title=P8PNGFileFormat> (orden ARGB de los 2 bits menos significativos por canal; compresión `:c:\x00` con tabla de 59 símbolos); tabla P8SCII en <https://nerdyteachers.com/PICO-8/Guide/p8scii> (0x8e = `🅾️`, 0x97 = `❎`).
