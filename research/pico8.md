# PICO-8 v0.2.7 — Digest técnico del manual oficial

**Fuente primaria:** PICO-8 User Manual v0.2.7 — <https://www.lexaloffle.com/dl/docs/pico-8_manual.html>
**Alcance:** resumen fiel y autocontenido del manual para usar como referencia al escribir un manual HTML de desarrollo de juegos. Las citas tienen la forma `§6.2 Graphics → PAL` y remiten a la sección y función del manual oficial.

**Convenciones de este digest**

- Las firmas se reproducen con la notación del manual: `FUNCION(PARAMETRO, [OPCIONAL])`. Los parámetros opcionales van entre corchetes.
- PICO-8 no distingue mayúsculas de minúsculas al ejecutar, y su editor muestra todo en mayúsculas; si se edita un `.p8` o `.lua` directamente, los nombres de función deben escribirse en minúsculas (§6 API Reference, nota inicial; §6.2).
- No se ha inventado ninguna API. Cuando el ticket pedía algo que el manual v0.2.7 **no documenta**, se indica expresamente en la sección 13 y en el punto correspondiente.
- Los fragmentos marcados como **“Del manual”** son literales o recortes literales. Los marcados como **“Adaptado”** son código de ejemplo construido solo con APIs documentadas; no aparecen así en el manual.

---

## Índice

1. [Modelo de ejecución, ciclo principal y límites](#1-modelo-de-ejecución-ciclo-principal-y-límites)
2. [Paleta de 16 colores, `PAL` y `PALT`](#2-paleta-de-16-colores-pal-y-palt)
3. [Entrada](#3-entrada)
4. [Gráficos, `PRINT`/P8SCII y dithering](#4-gráficos-printp8scii-y-dithering)
5. [Matemáticas, números y utilidades](#5-matemáticas-números-y-utilidades)
6. [Tablas y strings](#6-tablas-y-strings)
7. [Mapas, flags y colisiones](#7-mapas-flags-y-colisiones)
8. [Audio](#8-audio)
9. [Memoria, sistema y misceláneos](#9-memoria-sistema-y-misceláneos)
10. [Estructura de programa y Lua](#10-estructura-de-programa-y-lua)
11. [Eficiencia y errores comunes](#11-eficiencia-y-errores-comunes)
12. [Ejemplos reutilizables](#12-ejemplos-reutilizables)
13. [No documentado en el manual v0.2.7](#13-no-documentado-en-el-manual-v027)
14. [Lista final de gotchas](#14-lista-final-de-gotchas)

---

## 1. Modelo de ejecución, ciclo principal y límites

### 1.1 Especificaciones de la máquina

Especificaciones oficiales (§*Specifications*, al inicio del manual):

| Recurso | Límite |
|---|---|
| Pantalla | 128×128, paleta fija de 16 colores |
| Entrada | 6 botones |
| Cartuchos | 32k de datos codificados como PNG |
| Sonido | 4 canales, 64 “chip blerps” definibles |
| Código | P8 Lua, máximo **8192 tokens** de código |
| CPU | 4 millones de instrucciones VM/segundo |
| Sprites | Un banco de 128 sprites de 8×8 (+128 compartidos) |
| Mapa | 128×32 tiles (+128×32 compartidos) |

Notas relacionadas:

- El sprite sheet tiene 256 sprites de 8×8 (128×128 píxeles): 128 propios más 128 que comparten memoria con la mitad inferior del mapa (§6.2 Graphics, introducción; §5 Quirks of PICO-8).
- El mapa es una rejilla de 128×32 valores de 8 bits, o 128×64 si se usa la memoria compartida (§6.6 Map, introducción; §2.3 Map Editor).
- Límite de código: máximo 8192 tokens. Un token es una palabra (p. ej. un nombre de variable) u operador; cada par de paréntesis y cada string cuentan como 1 token; comas, puntos, `local`, punto y coma, `end` y comentarios no cuentan (§2.1 Code Editor → Code Limits).
- Para `.p8.png` o `.p8.rom`, el tamaño comprimido del código debe ser **< 15360 bytes** (para que el total sea ≤ 32k). El límite comprimido no se aplica al guardar en `.p8`. `INFO()` muestra tamaño de código, tokens y tamaño comprimido (§1.5; §6.1 System → INFO).
- La CPU virtual es de 8 MHz, con unas 2 ciclos por instrucción VM; las operaciones integradas (como dibujar sprites) también consumen CPU. `STAT(1)` devuelve la carga de CPU desde el último flip (`1.0 == 100%`); `CTRL-P` muestra un medidor (§5 CPU; §6.1 → STAT).

### 1.2 Callbacks y bucle principal

Al ejecutar un cartucho, todo el código de las pestañas se concatena de izquierda a derecha y se ejecuta. Lo habitual es definir estas funciones especiales (§5 PICO-8 Program Structure):

| Callback | Cuándo se llama | Frecuencia |
|---|---|---|
| `_INIT()` | Una vez al arrancar el programa | — |
| `_UPDATE()` | Una vez por actualización | 30 fps |
| `_UPDATE60()` | Alternativa a `_UPDATE()`; activa el modo 60 fps | 60 fps |
| `_DRAW()` | Una vez por frame visible | 30 fps (o 60 si se usa `_UPDATE60`) |

- `_DRAW()` se llama normalmente a 30 fps; si no puede completarse a tiempo, PICO-8 intenta ejecutar a 15 fps y llamar a `_UPDATE()` dos veces por frame visible (§5).
- **Para cambiar a 60 fps se define `_UPDATE60()` en lugar de `_UPDATE()`** (§5 → Running PICO-8 at 60fps):
  - `_UPDATE60()` y `_DRAW()` se llaman a 60 fps.
  - Se dispone de la mitad de CPU por frame antes de bajar a 30 fps.
  - No todos los hosts pueden a 60 fps; los hosts antiguos o las versiones web pueden pedir 30 o 15 fps aunque PICO-8 no esté saturado. En ese caso se hacen varias llamadas a `_UPDATE60()` por cada `_DRAW()`, igual que con `_UPDATE()`.
- El ciclo típico es: inicialización (`_INIT`) → actualización (`_UPDATE`/`_UPDATE60`) → dibujado (`_DRAW`). El flip de buffer a pantalla es automático cuando hay `_DRAW()` o `_UPDATE()` definido (§6.1 → FLIP; §5).
- **Bucle principal manual:** se puede escribir un bucle propio; en ese caso hace falta llamar a `FLIP()` para volcar el back buffer a pantalla y esperar al siguiente frame. `FLIP()` no es necesario cuando hay callbacks `_DRAW()` o `_UPDATE()` definidos (§6.1 → FLIP). El ejemplo del manual:

```lua
::_::
CLS()
FOR I=1,100 DO
  A=I/50 - T()
  X=64+COS(A)*I
  Y=64+SIN(A)*I
  CIRCFILL(X,Y,1,8+(I/4)%8)
END
FLIP()GOTO _
```

Si el programa no llama a `FLIP()` antes de que termine el frame y no hay un `_DRAW()` en curso, el contenido actual del back buffer se copia a pantalla (§6.1 → FLIP).

### 1.3 Tiempo: `T()` y `TIME()`

- `T()` y `TIME()` (§6.1 System → TIME() / T()): devuelven el número de segundos transcurridos desde que se ejecutó el cartucho.
- No es tiempo real: se calcula contando las llamadas a `_UPDATE` o `_UPDATE60`. Varias llamadas a `TIME()` dentro del mismo frame devuelven el mismo resultado (§6.1 → TIME/T).
- Consecuencia: a 60 fps el contador avanza con las actualizaciones de 60 fps; si el host fuerza 15 fps con `_UPDATE()` duplicado, el contador avanza en cada actualización, no en cada flip.

### 1.4 Contenido de un programa

- Las pestañas del editor se concatenan en orden para formar un único programa (§2.1 Code Tabs; §5).
- `#INCLUDE` inserta código en tiempo de arranque (no en runtime): `#INCLUDE SOMECODE.LUA`, `#INCLUDE ONETAB.P8:1`, `#INCLUDE ALLTABS.P8`. No es recursivo; los archivos son relativos al cartucho actual (hay que guardar antes); cuentan para los límites de caracteres y tokens; al guardar como `.p8.png` o exportar se aplanan dentro del cartucho (§5 → #INCLUDE).

---

## 2. Paleta de 16 colores, `PAL` y `PALT`

### 2.1 Los 16 colores

Índice y nombre exacto según el manual (§6.2 Graphics, “Colour indexes”):

| Índice | Nombre en el manual | Traducción |
|---:|---|---|
| 0 | black | negro |
| 1 | dark_blue | azul oscuro |
| 2 | dark_purple | púrpura oscuro |
| 3 | dark_green | verde oscuro |
| 4 | brown | marrón |
| 5 | dark_gray | gris oscuro |
| 6 | light_gray | gris claro |
| 7 | white | blanco |
| 8 | red | rojo |
| 9 | orange | naranja |
| 10 | yellow | amarillo |
| 11 | green | verde |
| 12 | blue | azul |
| 13 | indigo | índigo |
| 14 | pink | rosa |
| 15 | peach | melocotón |

> El manual no incluye los valores RGB/hex de esta paleta; solo los índices y nombres anteriores. No se inventan valores RGB en este digest.

### 2.2 Estado de dibujo

El estado de dibujo incluye: posición de cámara, mapeo de paleta, rectángulo de recorte, color de dibujo y patrón de relleno (*fill pattern*). Se reinicia al ejecutar el programa o al llamar a `RESET()` (§6.2 Graphics, introducción).

`RESET()` (§6.1 System): reinicializa los valores de RAM de `0x5f00..0x5f7f` a sus valores por defecto, lo que incluye **paleta, cámara, clipping y patrón de relleno**.

### 2.3 Remapeo de paleta: `PAL`

Firmas (§6.2 Graphics → PAL):

- `PAL(C0, C1, [P])`
- `PAL(TBL, [P])`

`PAL(C0, C1, [P])` intercambia el color `C0` por `C1` en una de tres paletas; `P` **por defecto es 0**:

| `P` | Paleta | Comportamiento |
|---:|---|---|
| 0 | Draw Palette | Remapea los colores **cuando se dibujan**. No afecta a lo ya dibujado en pantalla. |
| 1 | Display Palette | Remapea **toda la pantalla al mostrarla al final del frame**, incluido lo ya dibujado. Útil para efectos de pantalla completa como fades de entrada/salida. |
| 2 | Secondary Palette | Usada por `FILLP()` al dibujar sprites; mapea un índice de color de 4 bits a dos índices de color de 4 bits. |

Ejemplos del manual:

```lua
PAL(9,8)     -- dibuja los píxeles naranja (9) posteriores como rojos (8)
SPR(1,70,60) -- cualquier píxel naranja del sprite se dibujará en rojo
```

```lua
PAL(6,14,1) -- los textos grises (6) ya dibujados cambian inmediatamente a rosa (14)
```

- `PAL()` **sin argumentos** restablece todas las paletas a los valores del sistema, **incluidos los valores de transparencia** (§6.2 → PAL).
- `PAL(P)` con un solo argumento restablece una paleta concreta (`0..2`) a sus valores por defecto (§6.2 → PAL).
- **Ojo con la ambigüedad del manual:** `PAL(C, 1)` tiene dos argumentos, luego es `PAL(C0=C, C1=1)` con `P=0` por defecto: mapea el color `C` al color `1` (azul oscuro) en la paleta de dibujo. **No** activa la paleta de visualización. Para remapear la pantalla completa hay que pasar el tercer argumento: `PAL(C0, C1, 1)`.
- La paleta de visualización no es “temporal” de forma automática: persiste en frames siguientes hasta que se restablece con `PAL(1)` (restablece la paleta 1), `PAL()` (todas) o `RESET()`.

`PAL(TBL, [P])` permite asignar mediante tabla. El manual da estos ejemplos (§6.2 → PAL):

```lua
PAL({[12]=9, [14]=8}) -- remapea colores 12 y 14 a 9 y 8
```

```lua
PAL({1,1,5,5,5,6,7,13,6,7,7,6,13,6,7,1}, 1) -- toda la pantalla en grises, incluido lo ya dibujado
```

> El manual advierte: “Because table indexes start at 1, colour 0 is given at the end in this case.” Es decir, al pasar una tabla construida como lista de 16 valores, los colores 1..15 ocupan las posiciones 1..15 y el **color 0 va en la última posición**. Para remapeos puntuales conviene usar claves explícitas (`{[color] = nuevo_color}`).

**Aplicación a fades/flashes/iluminación (a partir de lo documentado):**

- **Flash/daño de pantalla completa:** usar la paleta de visualización (`P=1`), que afecta incluso a lo ya dibujado, y restablecer con `PAL(1)` al terminar. Ver ejemplo adaptado en §12.
- **Fade/tinte global:** el manual cita explícitamente los efectos de pantalla completa “such as fading in/out” como uso de la paleta de visualización, y da el ejemplo de tabla en grises. Se puede construir una tabla de paleta por nivel de brillo y aplicarla con `PAL(TBL, 1)`; el manual no trae tablas de fade prefabricadas.
- **Recolorear sprites individuales:** usar la paleta de dibujo (`P=0`, por defecto), que solo afecta a dibujados posteriores.
- **Iluminación por sprites:** es una aplicación posible del remapeo de dibujo o de la paleta secundaria; el manual no define un sistema de iluminación, solo el mecanismo de paletas.

### 2.4 Transparencia: `PALT`

Firma (§6.2 Graphics → PALT): `PALT(C, [T])`.

- `PALT(C, T)` establece la transparencia del índice de color `C` a `T` (booleano). La transparencia la observan `SPR()`, `SSPR()`, `MAP()` y `TLINE()` (§6.2 → PALT).
- `PALT(8, TRUE)`: los píxeles rojos no se dibujan en llamadas posteriores a sprites/TLINE.
- **Por defecto todos los colores son opacos excepto el color 0**, que es transparente. `PALT()` sin argumentos restablece ese comportamiento.
- Si `C` es el único argumento, se interpreta como un **bitfield de 16 bits** que fija los 16 valores a la vez. Ejemplo del manual:

```lua
PALT(0b1100000000000000) -- según el manual: colores 0 y 1 transparentes
```

- `PAL()` también restablece los valores de transparencia; no olvidar el orden si se combinan `PAL()` y `PALT()`.

---

## 3. Entrada

### 3.1 Botones: `BTN` y `BTNP`

Firmas y semántica (§6.4 Input):

- `BTN([B], [PL])`
  - `PL`: índice de jugador `0..7`; **por defecto 0**.
  - `B`: `0..5` → izquierda, derecha, arriba, abajo, botón O, botón X.

| `B` | Botón |
|---:|---|
| 0 | izquierda |
| 1 | derecha |
| 2 | arriba |
| 3 | abajo |
| 4 | botón O (Z) |
| 5 | botón X |

  - En el editor se puede usar el glifo del botón en lugar del número: `SHIFT-L`, `R`, `U`, `D`, `O`, `X`.
  - **Sin parámetros**, `BTN()` devuelve un bitfield con los 12 estados de botones de los jugadores 0 y 1: P0 en los bits 0..5, P1 en los bits 8..13.
  - Ejemplo de `BTN` en el manual: `IF (BTN(0)) THEN X=X-1 END`.
- `BTNP(B, [PL])`
  - “Button Pressed”: devuelve verdadero cuando el botón está pulsado **y no lo estaba en el frame anterior**.
  - Repetición automática: **tras 15 frames**, y después vuelve a devolver verdadero **cada 4 frames** (a 30 fps; el doble a 60 fps). Útil para menús o movimiento por casillas.
  - El estado que lee `BTNP` se reinicia al inicio de cada llamada a `_UPDATE()` o `_UPDATE60()`, por lo que es preferible usarlo dentro de esas funciones.
  - Retardes personalizados (en frames a 30 fps) (§6.4 → BTNP):
    - `POKE(0x5F5C, DELAY)`: retardo inicial antes de repetir; `255` significa no repetir nunca.
    - `POKE(0x5F5D, DELAY)`: retardo entre repeticiones.
    - En ambos casos, `0` usa el comportamiento por defecto (retardes 15 y 4).

**Mapeo de teclado por defecto** (§6.4 → BTN; §1.1 Keys):

- Jugador 0: DPAD = flechas del teclado; `[O]` = `Z`, `C`, `N`; `[X]` = `X`, `V`, `M`.
- Jugador 1 (según §6.4): DPAD = `S`, `F`, `E`, `D`; `[O]` = `LSHIFT`; `[X]` = `TAB`, `W`, `Q`, `A`.
  - §1.1 resume: “Player 2 default keys: SDFE + tab,Q / shift A”; el orden de letras del DPAD difiere un poco entre ambas secciones del manual. Para cambiar el mapeo se usa la utilidad `KEYCONFIG` (§1.1).
- El manual advierte que, aunque PICO-8 acepta todas las combinaciones de botones, en un mando físico suele ser imposible pulsar izquierda y derecha a la vez, y en algunos mandos arriba + izquierda/derecha resulta incómodo si se puede usar `[X]` o `[O]` en su lugar (p. ej. para saltar o acelerar) (§6.4 → BTN).

### 3.2 `_btn` y matriz de teclado

- **`_btn` no está documentado en el manual v0.2.7.** No se usa en este digest.
- **La matriz de teclado por memoria (`0x5f00..0x5f3d`, ESC, ENTER, flechas, etc.) no está documentada en el manual v0.2.7.** El manual solo describe teclado/mouse a través del modo devkit y de `STAT` (§6.13 Mouse and Keyboard Input). Ver §13.

### 3.3 Modo devkit de mouse y teclado

El manual lo marca como **EXPERIMENTAL**, aunque funciona en la mayoría de plataformas (§6.13 Mouse and Keyboard Input).

Activación: `POKE(0x5F2D, flags)` (§6.13):

| Flag | Significado |
|---:|---|
| `0x1` | Habilitar entrada devkit |
| `0x2` | Los botones del mouse disparan `btn(4)..btn(6)` |
| `0x4` | Pointer lock (usar `stat(38)` y `stat(39)` para movimientos relativos) |

Estado disponible en `STAT(X)` (§6.13):

| `STAT` | Valor |
|---:|---|
| `30` | Booleano: verdadero cuando hay una pulsación de tecla disponible |
| `31` | String: carácter devuelto por el teclado |
| `32` | Mouse X |
| `33` | Mouse Y |
| `34` | Botones del mouse (bitfield) |
| `36` | Evento de rueda del mouse (*mouse wheel event*) |
| `38` | Movimiento relativo X (en píxeles del escritorio del host); requiere flag `0x4` |
| `39` | Movimiento relativo Y (en píxeles del escritorio del host); requiere flag `0x4` |

Notas del manual (§6.13):

- No todas las máquinas tienen teclado o mouse; al publicar en la BBS se recomienda hacer el control de teclado/mouse **opcional y desactivado por defecto** si es posible.
- Al activar el modo devkit se muestra al usuario de la BBS un aviso de que el programa puede esperar entrada más allá de los 6 botones estándar.
- **No existe una función `mouse()` documentada en el manual v0.2.7**; el mouse se lee con `STAT(32..34, 36, 38, 39)` tras activar `POKE(0x5F2D, ...)`.
- **No se documentan toques ni multitouch** en el manual v0.2.7.

### 3.4 `GETMETATABLE`/`_G`

- `GETMETATABLE(TBL)` y `SETMETATABLE(TBL, M)` sí están documentados (§6.14 → Metatables), junto con `RAWGET`, `RAWSET`, `RAWEQUAL`, `RAWLEN`.
- **`_G` no aparece en el manual v0.2.7** (no hay documentación de la tabla global `_G`); no se incluye como API en este digest. Ver §13.

---

## 4. Gráficos, `PRINT`/P8SCII y dithering

### 4.1 Lienzo, sprite sheet y estado de dibujo

- Pantalla: 128×128 píxeles, paleta fija de 16 colores (§Specifications; §6.2).
- Sprite sheet: 128 sprites de 8×8 más otros 128 compartidos con la mitad inferior del mapa; en total 256 sprites de 8×8, equivalentes a una imagen de 128×128 (§6.2, introducción; §2.3 Map Editor).
- La mitad inferior del sprite sheet (bancos 2 y 3) y la mitad inferior del mapa comparten espacio de cartucho: dibujar en una puede pisar la otra (§2.3 Map Editor, WARNING; §5 Quirks).
- Estado de dibujo: cámara, mapeo de paleta, rectángulo de clipping, color de dibujo y patrón de relleno. Se reinicia al ejecutar el programa o con `RESET()` (§6.2, introducción).
- **Formato de memoria:** en GFX y SCREEN hay 2 píxeles por byte; los bits bajos codifican el píxel izquierdo de cada pareja. El mapa es 1 byte por tile (§6.7 Memory → Base RAM Memory Layout).
- `COLOR([COL])`: fija el color actual usado por las funciones de dibujo. Si no se pasa `COL`, el color actual pasa a ser `6` (§6.2 → COLOR).
- `CLS([COL])`: limpia la pantalla y **reinicia el rectángulo de clipping**. `COL` por defecto es `0` (negro) (§6.2 → CLS).
- `CAMERA([X, Y])`: fija un desplazamiento de pantalla de `-x, -y` para todas las operaciones de dibujo. `CAMERA()` sin argumentos lo reinicia (§6.2 → CAMERA).
- `CLIP(X, Y, W, H, [CLIP_PREVIOUS])`: fija el rectángulo de recorte en píxeles (`x,y` esquina, ancho `w`, alto `h`). `CLIP()` sin argumentos lo reinicia. Si `CLIP_PREVIOUS` es verdadero, el nuevo rectángulo se recorta contra el anterior (§6.2 → CLIP).
- Funciones de dibujo que aceptan `[COL]`: si se omite `COL`, usan el color de dibujo actual del estado de dibujo (el manual lo explicita en `PSET` y describe el color como parte del estado de dibujo; §6.2 → PSET, COLOR).

### 4.2 Referencia de funciones de dibujo

Todas las firmas y notas siguientes provienen de §6.2 Graphics salvo indicación.

- `PSET(X, Y, [COL])`: pinta el píxel `(X,Y)` con el índice de color `COL` (`0..15`). Si no se da `COL`, usa el color de dibujo actual.
  - Ejemplo del manual: `PSET(X, Y, X*Y/8)` dentro de dos bucles `0..127`.
- `PGET(X, Y)`: devuelve el color del píxel en pantalla `(X,Y)`. Fuera de límites devuelve `0`.
  - Valor de retorno personalizado fuera de límites (§6.2 → PGET): `POKE(0x5f36, 0x10)` y `POKE(0x5f5B, NEWVAL)`.
- `SGET(X, Y)` / `SSET(X, Y, [COL])`: leen o fijan el color de un píxel del **sprite sheet**. `SGET` fuera de límites devuelve `0`.
  - Valor personalizado fuera de límites de `SGET`: `POKE(0x5f36, 0x10)` y `POKE(0x5f59, NEWVAL)`.
- `FGET(N, [F])` / `FSET(N, [F], VAL)`: leen o fijan la bandera (*flag*) `F` (`0..7`) del sprite `N`.
  - `VAL` es `TRUE` o `FALSE`.
  - Si se omite `F`, todas las banderas se leen/fijan como un único **bitfield**.
  - Ejemplo del manual:

```lua
FSET(2, 1 | 2 | 8) -- fija los bits 0, 1 y 3
FSET(2, 4, TRUE)   -- fija el bit 4 (bandera 4)
PRINT(FGET(2))     -- 27 (1 | 2 | 8 | 16)
```

- `PRINT(STR, X, Y, [COL])` / `PRINT(STR, [COL])`: imprime un string y, opcionalmente, fija el color de dibujo a `COL`. Ver §4.3.
- `CURSOR(X, Y, [COL])`: fija la posición del cursor. Si se da `COL`, también fija el color actual.
- `CIRC(X, Y, R, [COL])` / `CIRCFILL(X, Y, R, [COL])`: dibujan un círculo o círculo relleno con centro `(X,Y)` y radio `R`.
  - Si `R` es negativo, el círculo no se dibuja.
  - Inversión: cuando los bits `0x1800.0000` están activados en `COL` y `PEEK(0x5F34) & 2 == 2`, el círculo se dibuja invertido (§6.2 → CIRC/CIRCFILL).
- `OVAL(X0, Y0, X1, Y1, [COL])` / `OVALFILL(X0, Y0, X1, Y1, [COL])`: dibujan una elipse (oval simétrico en x e y) dentro del rectángulo delimitador `(X0,Y0)-(X1,Y1)`.
- `LINE(X0, Y0, [X1, Y1, [COL]])`: dibuja una línea desde `(X0,Y0)` hasta `(X1,Y1)`.
  - Si no se dan `(X1,Y1)`, se usa como final el de la última línea dibujada.
  - `LINE()` sin parámetros hace que la siguiente llamada a `LINE(X1, Y1)` solo fije los puntos extremos sin dibujar.
  - Ejemplo del manual:

```lua
CLS()
LINE()
FOR I=0,6 DO
  LINE(64+COS(I/6)*20, 64+SIN(I/6)*20, 8+I)
END
```

- `RECT(X0, Y0, X1, Y1, [COL])` / `RECTFILL(X0, Y0, X1, Y1, [COL])`: dibujan un rectángulo o rectángulo relleno con esquinas en `(X0,Y0)` y `(X1,Y1)`.
- `RRECT(X, Y, W, H, R, [COL])` / `RRECTFILL(X, Y, W, H, R, [COL])`: rectángulo redondeado o relleno.
  - `W` y `H` en píxeles; ambos deben ser > 0 para que se dibuje.
  - `R` por defecto es `0`; es el tamaño del cuarto de círculo de cada esquina; se limita a `0 .. min(width,height)/2`.
  - Ejemplo del manual: `rrectfill(50,80,40,30,2,8)` (rectángulo rojo de 40×30 con radio 2).
  - Inversión: cuando los bits `0x1800.0000` están activados en `COL` y `(PEEK(0x5F34) & 2) == 2`, `RRECTFILL` se dibuja invertido.
- `SPR(N, X, Y, [W, H], [FLIP_X], [FLIP_Y])`: dibuja el sprite `N` (`0..255`) en `(X,Y)`.
  - `W`, `H`: ancho y alto en número de sprites; **por defecto `1, 1`**.
  - El color 0 se dibuja transparente por defecto (ver `PALT()`).
  - `FLIP_X = TRUE` invierte horizontalmente; `FLIP_Y = TRUE` invierte verticalmente.
- `SSPR(SX, SY, SW, SH, DX, DY, [DW, DH], [FLIP_X], [FLIP_Y])`: estira un rectángulo del sprite sheet (`sx,sy,sw,sh`) a un rectángulo de destino en pantalla (`dx,dy,dw,dh`).
  - En ambos casos `x,y` son coordenadas en píxeles de la esquina superior izquierda del rectángulo, con ancho `w` y alto `h`.
  - `DW`, `DH` **por defecto son `SW`, `SH`**.
  - Color 0 transparente por defecto.
  - `FLIP_X` / `FLIP_Y` invierten si son `TRUE`.
- `PAL(...)` / `PALT(...)`: ver §2.
- `FILLP(P)`: patrón de relleno 4×4 de dos colores y dithering. Ver §4.4.

### 4.3 `PRINT` y P8SCII (control de texto, `\f`, offsets)

Firmas (§6.2 → PRINT): `PRINT(STR, X, Y, [COL])` y `PRINT(STR, [COL])`.

- Imprime `STR`; si se da `COL`, fija el color de dibujo.
- Atajo de consola: en una sola línea se puede usar `?` sin paréntesis, p. ej. `?"HI"` (§6.2 → PRINT).
- **Cuando no se especifican `X, Y`, se añade automáticamente un salto de línea.** Se puede omitir terminando el string con el carácter de terminación explícito `\0`, p. ej. `?"THE QUICK BROWN FOX\0"` (§6.2 → PRINT).
- Sin `X, Y`, imprimir más abajo de la línea 122 hace que la consola haga scroll. Se puede desactivar en runtime con `POKE(0x5f36, 0x40)` (§6.2 → PRINT).
- **`PRINT` devuelve la posición X más a la derecha alcanzada al imprimir**, útil para medir el ancho de un texto imprimiéndolo fuera de pantalla. Ejemplo: `W = PRINT("HOGE", 0, -20) -- returns 16` (§6.2 → PRINT).
- **Atributos por defecto:** los atributos de P8SCII se reinician en cada llamada a `PRINT()`, pero se pueden fijar valores por defecto escribiendo en `0x5f58..0x5f5b` (§7.1 → Default Attributes):
  - `0x5f58` (bitfield): `0x1` cuando está a 1 se observan los bits 1..7; `0x2` padding; `0x4` wide; `0x8` tall; `0x10` fondo sólido; `0x20` invert; `0x40` stripey (cuando wide o tall); `0x80` usar fuente personalizada.
  - `0x5f59`: `char_w` (nibble bajo), `char_h` (nibble alto).
  - `0x5f5a`: `char_w2` (nibble bajo), `tab_w` (nibble alto).
  - `0x5f5b`: `offset_x` (nibble bajo), `offset_y` (nibble alto).
  - Nibbles a 0 se ignoran; `tab_w` se mapea a `4..60`.
- **Efectos sobre el estado de dibujo:** los únicos efectos de `PRINT` sobre el estado de dibujo son cambios en la posición del cursor y en el color de primer plano; el resto de atributos se reinician en cada llamada (§7.1 Appendix A, introducción).

#### Códigos de control P8SCII

Los caracteres de control son `CHR(0)..CHR(15)` y se escriben con escapes (`"\n"`, etc.). Los códigos que llevan parámetros usan un esquema superconjunto de hexadecimal: `'0'..'f'` significan `0..15`, `'g'` significa `16`, etc. Ejemplo del manual: `PRINT("\#C\F5 BLUE ")` (fondo azul y primer plano gris oscuro) (§7.1 Appendix A).

| Código | Escape | Efecto (§7.1 → Control Codes) |
|---:|---|---|
| 0 | `"\0"` | Termina la impresión |
| 1 | `"\*"` | Repite el siguiente carácter `P0` veces. `?"\*3a"` → `aaa` |
| 2 | `"\#"` | Dibuja fondo sólido con el color `P0` |
| 3 | `"\-"` | Desplaza el cursor horizontalmente `P0-16` píxeles (**offset horizontal**) |
| 4 | <code>"\&#124;"</code> | Desplaza el cursor verticalmente `P0-16` píxeles (**offset vertical**) — escape: barra invertida seguida de barra vertical |
| 5 | `"\+"` | Desplaza el cursor `(P0-16, P1-16)` píxeles (**offset x,y**) |
| 6 | `"\^"` | Comando especial (ver más abajo) |
| 7 | `"\a"` | Audio P8SCII (ver manual; `"\A"` pitido, `"\A12"` reproduce SFX 12) |
| 8 | `"\b"` | Backspace |
| 9 | `"\t"` | Tabulador |
| 10 | `"\n"` | Nueva línea |
| 11 | `"\v"` | Decora el carácter anterior: `\v P0 char`; el offset codifica x en los 2 bits bajos y empieza en `(-2,-8)` en orden de lectura. Ej.: `PRINT"\NCAFE\VB,!"` para “café!” |
| 12 | `"\f"` | **Fija el color de primer plano** (en PICO-8, `\f` no es salto de página; es set foreground colour) |
| 13 | `"\r"` | Retorno de carro |
| 14 | `"\014"` | Cambia a la fuente definida en `0x5600` |
| 15 | `"\015"` | Cambia a la fuente por defecto |

**Comandos especiales `\^`** (toman hasta 2 parámetros, `P0`, `P1`) (§7.1 → Special Commands):

| Comando | Efecto |
|---|---|
| `\^1`..`\^9` | Saltar 1, 2, 4, 8, 16, 32..256 frames |
| `\^c` | `CLS` al color `P0`, cursor a `0,0` |
| `\^d` | Retardo de `P0` frames por cada carácter impreso |
| `\^g` | Cursor a “home” |
| `\^h` | Fijar “home” a la posición del cursor |
| `\^j` | **Salto absoluto** a `P0*4, P1*4` (píxeles de pantalla) |
| `\^r` | Fijar el límite de wrap a la derecha en `P0*4` |
| `\^s` | Ancho de tabulación `P0` píxeles (usado por `"\t"`) |
| `\^u` | Subrayado |
| `\^x` | Ancho de carácter (por defecto `4`) |
| `\^y` | Alto de carácter (por defecto `6`) |

**Modos de render** (prefijarlos con `-` los desactiva, p. ej. `"\^i on \^-i off"`) (§7.1 → Rendering mode options): `w` wide (escala 2×1), `t` tall (escala 1×2), `=` stripey (con wide o tall dibuja solo píxeles pares), `p` pinball (= wide + tall + stripey), `i` invert, `b` border (1 px de padding a izquierda y arriba; **activado por defecto**), `#` fondo sólido (desactivado por defecto, pero lo activa `\#`).

**Otros comandos de impresión** (§7.1):

- **Outlines** `\^o`: el primer carácter tras `\^o` es el color y los dos siguientes son un bitfield hexadecimal de vecinos. Bits en orden de lectura: `0x01 0x02 0x04` / `0x08 — 0x10` / `0x20 0x40 0x80`. Color `"$"` = color actual; `"!"` = color actual y omite el interior. Ej.: `?"\^o801hey"`. El coste de dibujar un contorno es aproximadamente el doble que un carácter normal.
- **Carácter puntual:** `\^:` seguido de 16 dígitos hexadecimales (`?"\^:447cb67c3e7f0106"` dibuja un gato) o `\^.` seguido de 8 bytes binarios; `.` y `:` siempre dibujan a 8×8 sin padding; `,` y `;` respetan el padding.
- **Escrituras directas a memoria:** `\^@addrnnnn[binstr]` (escribe `nnnn` bytes en `addr`) y `\^!addr[binstr]` (escribe todos los caracteres restantes en `addr`). Ejemplo: `?"\^@70000004xxxxhello"`.
- **Fuente personalizada:** se define en `0x5600`: 8 bytes por carácter × 256 caracteres = 2048 bytes; cada carácter es un bitfield 8×8 (1 bit/píxel, desde arriba, cada fila un byte empezando por `0x1` a la izquierda). Los primeros 128 bytes (caracteres 0..15 nunca se dibujan) describen atributos: `0x5600` ancho, `0x5601` ancho para carácter ≥128, `0x5602` alto, `0x5603` offset x, `0x5604` offset y, `0x5605` flags (`0x1` aplicar ajustes de tamaño, `0x2` tabs relativos al cursor home), `0x5606` ancho de tab, `0x5607` sin uso. Los 120 bytes restantes ajustan ancho y offset vertical de los caracteres 16..255 (nibbles bajos primero): bits `0x7` ajustan ancho en `0,1,2,3,-4,-3,-2,-1`; bit `0x8` dibuja el carácter un píxel más arriba.

### 4.4 Patrones de relleno y dithering: `FILLP`

`FILLP(P)` (§6.2 Graphics → FILLP).

- El patrón de relleno de PICO-8 es un patrón **tileado de 4×4 y 2 colores**. Lo observan: `CIRC()`, `CIRCFILL()`, `RECT()`, `RECTFILL()`, `OVAL()`, `OVALFILL()`, `PSET()` y `LINE()`.
- `P` es un bitfield en orden de lectura empezando por el bit más alto; los valores de cada celda de la matriz 4×4 son:

```text
.-----------------------.
|32768|16384| 8192| 4096|
|-----|-----|-----|-----|
| 2048| 1024| 512 | 256 |
|-----|-----|-----|-----|
| 128 |  64 |  32 |  16 |
|-----|-----|-----|-----|
|   8 |   4 |   2 |   1 |
'-----------------------'
```

- Ejemplo del manual: `FILLP(4+8+64+128+256+512+4096+8192)` crea un patrón de tablero de ajedrez; más compacto: `FILLP(0b0011001111001100)`.
- **Por defecto `FILLP` es `0`**, que significa dibujar un color sólido.
- **Segundo color:** se especifica en los bits altos de cualquier parámetro de color. Ejemplo del manual:

```lua
FILLP(0b0011010101101000)
CIRCFILL(64,64,20, 0x4E) -- brown and pink
```

- **Ajustes adicionales** (bits `0b0.111` del patrón) (§6.2 → FILLP):
  - `0b0.100` **Transparencia**: cuando está activado, el segundo color no se dibuja. Ejemplo: `FILLP(0b0011001111001100.1)` (tablero con huecos transparentes).
  - `0b0.010` **Apply to Sprites**: el patrón se aplica a sprites (`spr`, `sspr`, `map`, `tline`) usando el mapeo de la **paleta secundaria**. Cada valor de píxel del sprite (tras aplicar la paleta de dibujo normal) se toma como índice de la paleta secundaria; cada entrada de la paleta secundaria contiene los dos colores con que se renderiza el patrón. Ejemplo del manual para un tablero blanco/rojo solo en píxeles azules (color 12):

```lua
FOR I=0,15 DO PAL(I, I+I*16, 2) END  -- all other colours map to themselves
PAL(12, 0x87, 2)                      -- remap colour 12 in the secondary palette
FILLP(0b0011001111001100.01)          -- checkerboard palette, applied to sprites
SPR(1, 64,64)                         -- draw the sprite
```

  - `0b0.001` **Apply Secondary Palette Globally**: la paleta secundaria se aplica también en todas las funciones de dibujo que respetan patrones de relleno (`circfill`, `line`, etc.). Ejemplo del manual:

```lua
FILLP(0b0011001111001100.001)
PAL(12, 0x87, 2)
CIRCFILL(64,64,20,12) -- red and white checkerboard circle
```

  - La paleta secundaria se aplica **después** de la paleta de dibujo normal; por eso `PAL(3,12)` seguido de `CIRCFILL(64,64,20,3)` también produce un círculo a cuadros rojo y blanco (§6.2 → FILLP).
- **Patrón desde bits altos del color:** también se puede fijar el patrón en los bits altos de cualquier parámetro de color (en `COLOR()` o en el último parámetro de `LINE()`, `RECT()`, etc.) (§6.2 → FILLP):

```lua
POKE(0x5F34, 0x3) -- 0x1 enable fillpattern in high bits, 0x2 enable inversion mode
CIRCFILL(64,64,20, 0x114E.ABCD) -- sets fill pattern to ABCD
```

  Bits del parámetro de color:

| Bit | Significado |
|---|---|
| `0x1000.0000` | Debe estar activado: significa “observar los bits `0xf00.ffff`” |
| `0x0100.0000` | Transparencia |
| `0x0200.0000` | Aplicar a sprites |
| `0x0400.0000` | Aplicar paleta secundaria globalmente |
| `0x0800.0000` | Invertir la operación de dibujo (`circfill`/`ovalfill`/`rectfill`/`rrectfill`) |
| `0x00FF.0000` | Color habitual |
| `0x0000.FFFF` | Patrón de relleno |

- `0x5F34`: `0x1` habilita usar el patrón en los bits altos del color; `0x2` habilita el modo de inversión (§6.2 → FILLP).
- El patrón de relleno forma parte del estado de dibujo y lo reinicia `RESET()`; `CLS()` solo reinicia el clipping (§6.2, introducción; §6.1 → RESET, §6.2 → CLS). Para volver a sólido, `FILLP(0)`.

---

## 5. Matemáticas, números y utilidades

### 5.1 Números: punto fijo 16.16

- Todos los números de PICO-8 son **punto fijo 16:16**; rango de `-32768.0` a `32767.99999` aproximadamente (§4 Lua Syntax Primer → Types and assignment; §5 Quirks).
- Precisión mínima: el paso mínimo entre números es aproximadamente `0.00002` (`0x0.0001`); rango exacto de `-32768` (`-0x8000`) a `~32767.99999` (`0x7fff.ffff`) (§5 Quirks).
- Los números decimales escritos en el código se redondean al valor de punto fijo más cercano. Se puede usar notación hexadecimal con parte fraccionaria opcional: `?0x11` → 17; `?0x11.4000` → 17.25 (§4 → Types and assignment).
- Representación hexadecimal de 32 bits: `PRINT(TOSTR(VAL, TRUE))`; ejemplos `TOSTR(-32768,TRUE)` → `0x8000.0000`, `TOSTR(32767.99999,TRUE)` → `0x7fff.ffff` (§4; §6.10 → TOSTR).
- **División por cero:** el manual dice que dividir por cero evalúa a `0x7fff.ffff` si es positivo, o `-0x7fff.ffff` si es negativo (§4 → Types and assignment).
- **Overflow:** el manual no documenta una excepción por overflow; advierte que los números tienen rango limitado y que “If you add 1 to a counter each frame, it will overflow after around 18 minutes!” (a 30 fps; §5 Quirks). No se inventa aquí el comportamiento exacto de desbordamiento más allá de esa advertencia.
- No hay flotantes nativos: todo número es 16:16; tenerlo en cuenta al acumular velocidades, tiempos o coordenadas.

### 5.2 Funciones matemáticas

Todas en §6.8 Math salvo indicación:

- `MAX(X, Y)`: devuelve el mayor de los parámetros.
- `MIN(X, Y)`: devuelve el menor de los parámetros.
- `MID(X, Y, Z)`: devuelve el valor intermedio de los tres. Ejemplo: `?MID(7,5,10)` → `7`.
- `FLR(X)`: parte entera hacia abajo. Ejemplos: `FLR(4.1)` → `4`; `FLR(-2.3)` → `-3`.
- `CEIL(X)`: entero hacia arriba. Ejemplos del manual: `CEIL(4.1)` → `5`; `CEIL(-2.3)` → `-2`. (El texto del manual dice “closest integer that is equal to or below x”, pero los ejemplos muestran el techo habitual; se siguen los ejemplos.)
- `ABS(X)`: valor absoluto.
- `SQRT(X)`: raíz cuadrada.
- `COS(X)` / `SIN(X)`: coseno y seno de `X`, donde **`1.0` significa una vuelta completa** (no radianes). Ejemplo del manual: `SIN(0.25)` devuelve `-1`.
  - **`SIN()` está invertida** respecto a las matemáticas para adaptarse al espacio de pantalla, donde Y crece hacia abajo (§6.8 → SIN; §5 Quirks).
  - Para tener trigonometría en radianes con el eje Y no invertido, el manual propone este snippet:

```lua
P8COS = COS FUNCTION COS(ANGLE) RETURN P8COS(ANGLE/(3.1415*2)) END
P8SIN = SIN FUNCTION SIN(ANGLE) RETURN -P8SIN(ANGLE/(3.1415*2)) END
```

- `ATAN2(DX, DY)`: convierte `DX, DY` en un ángulo de `0..1`.
  - El ángulo recorre en sentido antihorario en el espacio de pantalla, igual que `COS`/`SIN`. Ejemplo del manual: `ATAN(0, -1)` devuelve `0.25` (el manual escribe `ATAN` en ese ejemplo; la función documentada es `ATAN2`).
  - Ejemplo de dirección entre dos puntos con `ATAN2` (§6.8 → ATAN2):

```lua
A = ATAN2(X-64, Y-64)
LINE(64, 64, 64+COS(A)*10, 64+SIN(A)*10, 7)
```

  - **Cuándo está “invertido”:** el eje Y crece hacia abajo y `SIN` devuelve valores invertidos respecto a la convención matemática; por eso `ATAN2` devuelve ángulos coherentes con `COS`/`SIN` de PICO-8 (antihorario en pantalla), no con la convención matemática de Y hacia arriba. El manual no devuelve radianes en `ATAN2`, sino `0..1`.
- `RND(X)`: devuelve un número aleatorio `n` con `0 <= n < X`.
  - Para entero: `FLR(RND(X))`.
  - Si `X` es una tabla de estilo array, devuelve un elemento aleatorio entre `table[1]` y `table[#table]` (§6.8 → RND).
  - No hay parámetro de rango mínimo en la firma documentada (solo `RND(X)`); para rangos usar `A + RND(B-A)`.
- `SRAND(X)`: fija la semilla del generador aleatorio. La semilla se randomiza automáticamente al arrancar el cartucho. Ejemplo del manual: llamar `SRAND(33)` dentro de `_DRAW` para repetir la misma secuencia cada frame.

### 5.3 División entera y módulo

- **División entera `\`**: `9\2` da `4`; es equivalente a `FLR(9/2)` (§6.8 → Integer Division).
- **`%`**: el manual no tiene una sección propia de `. %` en Math; aparece usado en ejemplos como `(I/4)%8` (§6.1 → FLIP) y `T % 2 < 1` (§6.12 GPIO), y en el ejemplo de decoración `(11%4)-2` / `(11\4)-8` (§7.1). Es el operador módulo de Lua; con números 16:16; el manual no detalla su comportamiento con negativos. No se inventa semántica adicional.

### 5.4 Operaciones bit a bit

Hay 9 funciones bit a bit (§6.8 → Bitwise Operations):

| Función | Significado (según el manual) |
|---|---|
| `BAND(X, Y)` | AND bit a bit: ambos bits activados |
| `BOR(X, Y)` | OR bit a bit: alguno activado |
| `BXOR(X, Y)` | XOR: uno u otro, pero no ambos |
| `BNOT(X)` | NOT bit a bit de cada bit |
| `SHL(X, N)` | Desplazamiento a la izquierda `N` bits (entran ceros por la derecha) |
| `SHR(X, N)` | Desplazamiento aritmético a la derecha (se duplica el bit más a la izquierda) |
| `LSHR(X, N)` | Desplazamiento lógico a la derecha (entran ceros por la izquierda) |
| `ROTL(X, N)` | Rotación de todos los bits de `X` `N` posiciones a la izquierda |
| `ROTR(X, N)` | Rotación de todos los bits de `X` `N` posiciones a la derecha |

- Operadores equivalentes: `& | ^^ ~ << >> >>> <<> >><` (§6.8 → Bitwise Operations).
- Ejemplo: `PRINT(67 & 63)` → `3`, equivalente a `BAND(67,63)`.
- **Diferencia importante:** los operadores son algo más rápidos que las funciones, pero si algún operando no es número dan un **error de runtime**; las versiones función, en cambio, usan `0` para operandos no numéricos (§6.8 → Bitwise Operations).

### 5.5 `SGN`

- `SGN(0)` devuelve `1` (§5 Quirks of PICO-8). El manual lo menciona como quirk; no hay entrada propia de `SGN` en la sección 6.8 Math del manual v0.2.7.

---

## 6. Tablas y strings

### 6.1 Tablas: arrays, hash maps y funciones

Las tablas de Lua son colecciones de pares clave-valor; se usan como arrays con índices enteros. **Los arrays son 1-based por defecto** (`A={11,12,13,14}; A[2]` es `12`), aunque se puede escribir el índice 0 explícitamente (`A = {[0]=10,11,12,13,14}`) (§4 Lua Syntax Primer → Tables).

**Advertencia del manual (§6.3 Table Functions):** con la excepción de `PAIRS()`, las funciones siguientes y el operador `#` se aplican **solo a tablas indexadas desde 1 y sin huecos `nil`**. Otras formas de tabla se consideran hash maps o sets, no arrays con longitud.

Firmas y comportamiento (§6.3 Table Functions):

- `ADD(TBL, VAL, [INDEX])`: añade `VAL` al final de `TBL`; equivale a `TBL[#TBL + 1] = VAL`. Si se da `INDEX`, inserta el elemento en esa posición. Ejemplo: `ADD(FOO,11); ADD(FOO,22); PRINT(FOO[2])` → `22`.
- `DEL(TBL, VAL)`: elimina la **primera instancia del valor `VAL`** (no un índice); los elementos restantes se desplazan una posición a la izquierda para no dejar huecos. Devuelve el elemento eliminado, o ningún valor si no eliminó nada. Para eliminar por índice se usa `DELI`.
  - Ejemplo del manual (también ilustra borrar mientras se itera con `ALL`):

```lua
A={1,10,2,11,3,12}
FOR ITEM IN ALL(A) DO
  IF (ITEM < 10) THEN DEL(A, ITEM) END
END
FOREACH(A, PRINT) -- 10,11,12
PRINT(A[3])       -- 12
```

- `DELI(TBL, [I])`: como `DEL`, pero elimina el elemento en el índice `I`. Si `I` no se da, elimina y devuelve el último elemento.
- `COUNT(TBL, [VAL])`: devuelve la longitud de `TBL` (igual que `#TBL`). Si se da `VAL`, devuelve el número de instancias de `VAL` en la tabla.
- `ALL(TBL)`: se usa en bucles `FOR` para iterar todos los elementos de la tabla que tienen índice entero 1-based, **en el orden en que se añadieron**. Ejemplo:

```lua
T = {11,12,13}
ADD(T,14)
ADD(T,"HI")
FOR V IN ALL(T) DO PRINT(V) END -- 11 12 13 14 HI
PRINT(#T) -- 5
```

- `FOREACH(TBL, FUNC)`: para cada elemento de `TBL`, llama a `FUNC` pasándole el elemento como único parámetro. Ejemplo: `FOREACH({1,2,3}, PRINT)`.
- `PAIRS(TBL)`: se usa en bucles `FOR`, proporciona **clave y valor** de cada elemento. A diferencia de `ALL()`, itera sobre todos los elementos independientemente del esquema de indexación; **el orden no está garantizado**. Ejemplo:

```lua
T = {["HELLO"]=3, [10]="BLAH"}
T.BLUE = 5
FOR K,V IN PAIRS(T) DO
  PRINT("K: "..K.."  V:"..V)
END
```

Salida del manual: `K: 10 v:BLAH`, `K: HELLO v:3`, `K: BLUE v:5`.

**Buenas prácticas de `ALL` vs `PAIRS` (según el manual):**

- Usar `ALL` para arrays 1-based sin huecos; mantiene el orden de inserción y funciona con `#`, `ADD`, `DEL`, `DELI`, `COUNT`, `FOREACH`.
- Usar `PAIRS` para tablas con claves no numéricas, índices 0-based, índices dispersos o sets; da clave y valor, pero **no garantizar orden**.
- `FOREACH` empieza en `TBL[1]`, no en `TBL[0]` (§5 Quirks).
- `DEL(TBL, VAL)` recibe el **valor**, no el índice; usar `DELI` para borrar por índice.
- `#` solo es fiable en arrays 1-based sin huecos `nil` (§6.3, advertencia).
- **`IPAIRS` no está documentado en el manual v0.2.7.** El manual ofrece `ALL` y `PAIRS`; no se incluye `ipairs` como API en este digest (ver §13).

### 6.2 Strings y conversión de tipos

- Strings: comillas simples o dobles o corchetes `[[ ]]` multilínea. Longitud con `#S`. Concatenación con `..`; unir números los convierte a string (`"THREE "..4` → `"THREE 4"`). En una expresión aritmética, los strings se convierten a números (`2+"3"` → `5`) (§6.10 Strings and Type Conversion).
- Comparación de strings: `"FOO" == "FOO"` es `TRUE` porque los strings están internados (§4 → PICO-8 Shorthand).
- `SUB(STR, POS0, [POS1])`: extrae un substring desde `POS0` hasta `POS1` inclusive. Si no se da `POS1`, devuelve el resto del string. Si `POS1` se da pero no es número, devuelve el carácter único en `POS0`. Ejemplos del manual (§6.10 → SUB):

```lua
S = "THE QUICK BROWN FOX"
PRINT(SUB(S,5,9))    --> "QUICK"
PRINT(SUB(S,5))      --> "QUICK BROWN FOX"
PRINT(SUB(S,5,TRUE)) --> "Q"
```

- `SPLIT(STR, [SEPARATOR], [CONVERT_NUMBERS])`: divide un string en una tabla de elementos delimitados por el separador (por defecto `","`). Si el separador es un número `n`, el string se divide en grupos de `n` caracteres. Si `CONVERT_NUMBERS` es verdadero, los tokens numéricos se guardan como números; **por defecto es `true`**. Los elementos vacíos se guardan como strings vacíos. Ejemplos (§6.10 → SPLIT):

```lua
SPLIT("1,2,3")              -- {1,2,3}
SPLIT("ONE:TWO:3",":",FALSE) -- {"ONE","TWO","3"}
SPLIT("1,,2,")              -- {1,"",2,""}
```

- `TOSTR(VAL, [FORMAT_FLAGS])`: convierte `VAL` a string. `FORMAT_FLAGS` es un bitfield:
  - `0x1`: escribe el valor hexadecimal crudo de números, funciones o tablas.
  - `0x2`: escribe `VAL` como entero con signo de 32 bits desplazándolo 16 bits a la izquierda.
  - `TOSTR(NIL)` devuelve `"[nil]"`; `TOSTR()` devuelve `""`.
  - Ejemplos (§6.10 → TOSTR): `TOSTR(17)` → `"17"`; `TOSTR(17,0x1)` → `"0x0011.0000"`; `TOSTR(17,0x3)` → `"0x00110000"`; `TOSTR(17,0x2)` → `"1114112"`.
- `TONUM(VAL, [FORMAT_FLAGS])`: convierte `VAL` a número. `TONUM("17.5")` → `17.5`; `TONUM("HOGE")` no devuelve valor. Flags:
  - `0x1`: leer el string como hexadecimal (entero sin signo) sin prefijo `"0x"`; los caracteres no hexadecimales se toman como `'0'`.
  - `0x2`: leer el string como entero con signo de 32 bits y desplazarlo 16 bits a la derecha.
  - `0x4`: si `VAL` no se puede convertir, devolver `0`.
  - Ejemplos (§6.10 → TONUM): `TONUM("FF",0x1)` → `255`; `TONUM("1114112",0x2)` → `17`; `TONUM("1234abcd",0x3)` → `0x1234.abcd`.
- `CHR(VAL0, VAL1, ...)`: convierte uno o más códigos de carácter ordinales a string. Ej.: `CHR(64)` → `"@"`; `CHR(104,101,108,108,111)` → `"hello"` (§6.10 → CHR).
- `ORD(STR, [INDEX], [NUM_RESULTS])`: convierte uno o más caracteres de `STR` a sus códigos ordinales (`0..255`). `INDEX` selecciona el carácter (por omisión, el primero); si `INDEX` está fuera de rango o `STR` no es string, devuelve `nil`. Si se da `NUM_RESULTS`, devuelve múltiples valores desde `INDEX`. Ejemplos: `ORD("@")` → `64`; `ORD("123",2)` → `50`; `ORD("123",2,3)` → `50,51,52` (§6.10 → ORD).
- `TYPE(VAL)`: devuelve el tipo de `VAL` como string (`"NUMBER"`, `"STRING"`, ...) (§6.10 → TYPE).

---

## 7. Mapas, flags y colisiones

### 7.1 El mapa y sus funciones

- El mapa es una rejilla de **128×32 valores de 8 bits**, o **128×64** usando la memoria compartida. En el editor de mapa cada valor se muestra como referencia a un sprite (`0..255`), pero puede usarse como bloque de datos general (§6.6 Map; §2.3 Map Editor).
- La mitad inferior del mapa comparte espacio con la mitad inferior del sprite sheet (§2.3, WARNING; §5 Quirks).
- `MGET(X, Y)` / `MSET(X, Y, VAL)`: leen o fijan el valor del mapa en `(X,Y)` (coordenadas de tile).
  - Fuera de límites, `MGET` devuelve `0`, o un valor personalizado con `POKE(0x5f36, 0x10)` y `POKE(0x5f5a, NEWVAL)` (§6.6 → MGET/MSET).
- `MAP(TILE_X, TILE_Y, [SX, SY], [TILE_W, TILE_H], [LAYERS])`: dibuja una sección del mapa que empieza en el tile `(TILE_X,TILE_Y)` en la posición de pantalla `(SX,SY)` en píxeles.
  - `TILE_W` y `TILE_H` **por defecto son el mapa entero** (incluyendo el espacio compartido cuando corresponde).
  - Ejemplo del manual: `MAP(0, 0, 20, 20, 4, 2)` dibuja 4×2 tiles desde `(0,0)` del mapa en pantalla `(20,20)`.
  - Se usa a menudo con `CAMERA()`. Ejemplo del manual para centrar al jugador:

```lua
CAMERA(PL.X - 64, PL.Y - 64)
MAP()
```

  - **`LAYERS` es un bitfield**: cuando se da, solo se dibujan los sprites con las banderas (*flags*) coincidentes. Por ejemplo, con `LAYERS = 0x5` solo se dibujan sprites con flag 0 y flag 2.
  - El sprite 0 se considera “vacío” y **no se dibuja**. Para desactivar ese comportamiento: `POKE(0x5F36, 0x8)` (§6.6 → MAP).
- `TLINE(X0, Y0, X1, Y1, MX, MY, [MDX, MDY], [LAYERS])`: dibuja una línea texturizada de `(X0,Y0)` a `(X1,Y1)` muestreando valores de color del mapa.
  - Si se da `LAYERS`, solo se dibujan sprites con flags coincidentes (similar a `MAP()`).
  - `MX`, `MY`: coordenadas de mapa en **tiles** desde las que muestrear. Los valores de color se muestrean del sprite 8×8 presente en cada tile del mapa: `2.0, 1.0` es la esquina superior izquierda del sprite en la posición `(2,1)` del mapa; `2.5, 1.5` es el píxel `(4,4)` de ese mismo sprite.
  - `MDX`, `MDY`: deltas añadidos a `mx, my` tras dibujar cada píxel; **por defecto `0.125, 0`**.
  - Las coordenadas de mapa se enmascaran con valores calculados restando `0x0.0001` a los valores en `0x5F38` y `0x5F39`; esto permite repetir (*loop*) una sección del mapa si se hace `POKE` del ancho y alto de loop con potencias de 2 (`2,4,8,16..`). Ejemplo: `POKE(0x5F38,8); POKE(0x5F39,4)` repite cada 8 tiles horizontalmente y 4 verticalmente. Los valores por defecto `(0,0)` dan máscara `0xff.ffff` (loop cada 256 tiles).
  - Offset de muestreo en tiles: `POKE(0x5F3A, OFFSET_X)` y `POKE(0x5F3B, OFFSET_Y)`.
  - El sprite 0 se considera vacío y no se dibuja; desactivar con `POKE(0x5F36, 0x8)`.
  - **Precisión:** por defecto `mx, my, mdx, mdy` están en tiles (1 píxel = `0.125`) y solo se usan 13 bits para la parte fraccionaria. Para más precisión: `TLINE(16)` hace que `MX, MY, MDX, MDY` se expresen en píxeles (se llama a `TLINE` una vez con un solo argumento para ajustar el registro) (§6.6 → Setting TLINE Precision).

### 7.2 Banderas de sprites y capas del mapa

- `FGET(N, [F])` / `FSET(N, [F], VAL)` (§6.2 → FGET/FSET): banderas de sprite, `F` índice `0..7`; `VAL` `TRUE`/`FALSE`; sin `F`, bitfield completo. El estado inicial de las flags 0..7 se configura en el editor de sprites (§2.2 → Sprite Flags; §6.2).
- Aplicaciones documentadas:
  - Dibujar solo un subconjunto de tiles del mapa con el parámetro `LAYERS` de `MAP()`.
  - `TLINE()` con `LAYERS`.
  - Flags como atributos personalizados de sprite (p. ej. tiles sólidos, peligrosos, etc.; el manual dice que “no tienen un significado particular”, son libres; §2.2 → Sprite Flags).

### 7.3 Colisiones

**El manual no documenta ninguna función de colisiones.** Solo incluye cartuchos de ejemplo: `COLLIDE` (“Example wall and actor collisions”) y `JELPI` (“Platform game demo w/ 2p support”), instalables con `INSTALL_DEMOS` (§1.3 Example Cartridges). Las colisiones se construyen con `MGET`, `FGET`, `FLR`, `MID`, `ABS` y matemáticas.

A continuación se muestran **ejemplos adaptados** (no son APIs del manual) usando solo funciones documentadas:

**Colisión círculo–rectángulo y rectángulo–rectángulo** (§12): se usan `MID` para limitar el punto del rectángulo más cercano al centro del círculo y distancias al cuadrado. Para colisión con tilemap: `MGET` obtiene el tile en `(FLR(x/8), FLR(y/8))`, `FGET(tile, flag)` consulta si es sólido, y se comprueban las esquinas del actor contra la rejilla. Ver ejemplos en §12.

> Nota: en los ejemplos adaptados se asume que `FGET(tile, flag)` devuelve el estado booleano de la bandera, tal como el manual describe `VAL` como `TRUE`/`FALSE` (§6.2 → FGET/FSET). No se usa ninguna API de colisión inexistente.

---

## 8. Audio

### 8.1 Capacidad y modelo de sonido

- **4 canales**, **64 SFX** (“sound effects”) por cartucho, usados tanto para sonido como para música (§Specifications; §2.4 SFX Editor).
- Cada SFX tiene **32 notas**; cada nota tiene: frecuencia (`C0..C5`), instrumento (`0..7`), volumen (`0..7`), efecto (`0..7`) (§2.4).
- Cada SFX tiene además:
  - **SPD** (play speed): número de “ticks” que dura cada nota; `1` es lo más rápido, `3` es 3× más lento.
  - **Loop start / end**: índice de nota al que volver y hasta cuál; el loop se desactiva cuando `start >= end`.
  - Cuando solo se usa el primer número de loop y el segundo es 0, se interpreta como **número de notas a reproducir** (útil para música); en el editor aparece como `LEN` en vez de `LOOP` (§2.4; §2.5 → Flow control).
- Música: secuencia de **patrones**; cada patrón es una lista de 4 números que indican qué SFX suena en cada canal (§2.5 Music Editor). `MUSIC()` maneja patrones `0..63` (§6.5 → MUSIC).
- Efectos de nota (§2.4 → Effects): `0` none; `1` slide (deslizar a la siguiente nota y volumen); `2` vibrato (varía rápidamente el tono dentro de un cuarto de tono); `3` drop (baja rápidamente la frecuencia); `4` fade in; `5` fade out; `6` arpeggio fast (grupos de 4 notas a velocidad 4); `7` arpeggio slow (velocidad 8). Si SPD ≤ 8, las velocidades de arpegio se reducen a la mitad (2, 4).
- Filtros por SFX (§2.4 → Filters): NOIZ (ruido blanco puro, solo instrumento 6), BUZZ, DETUNE-1, DETUNE-2, REVERB, DAMPEN. Con BUZZ + instrumento 6 y NOIZ desactivado se genera ruido marrón puro.
- Instrumentos: 8 integrados + instrumentos SFX personalizados usando los primeros 8 SFX + instrumentos de forma de onda usando SFX 0..7 como onda personalizada de 64 bytes en loop (§2.5 → SFX Instruments, Waveform Instruments).

### 8.2 `SFX`

Firma (§6.5 Audio → SFX): `SFX(N, [CHANNEL], [OFFSET], [LENGTH])`.

- Reproduce el SFX `N` (`0..63`) en el canal `CHANNEL` (`0..3`) desde la nota `OFFSET` (`0..31`, en notas) durante `LENGTH` notas.
- `CHANNEL` negativo tiene significados especiales:
  - `-1`: **(por defecto)** elegir automáticamente un canal que no esté en uso.
  - `-2`: detener el sonido indicado en cualquier canal.
- `N` puede ser un comando para el canal dado (o todos los canales cuando `CHANNEL < 0`):
  - `-1`: detener el sonido en ese canal.
  - `-2`: liberar el sonido en ese canal del loop (*release looping*).
- El manual no explicita en el texto los valores por defecto de `OFFSET` y `LENGTH`; ambos están marcados como opcionales en la firma. (`CHANNEL` sí tiene `-1` como valor por defecto documentado.)
- Ejemplos del manual (§6.5 → SFX):

```lua
SFX(3)     -- reproduce SFX 3
SFX(3,2)   -- reproduce SFX 3 en el canal 2
SFX(3,-2)  -- detiene SFX 3 en cualquier canal
SFX(-1,2)  -- detiene lo que suene en el canal 2
SFX(-2,2)  -- libera el loop en el canal 2
SFX(-1)    -- detiene todos los sonidos en todos los canales
SFX(-2)    -- libera el loop en todos los canales
```

**Sobre “sfx negativo para loops”:** el manual documenta `SFX(-2, canal)` para **liberar** un loop (sacarlo del loop) y `SFX(N=-2, CHANNEL<0)` para liberar todos los canales; el loop en sí se define en el editor de SFX con **Loop start/end** (§2.4; §6.5). No hay una llamada `SFX(-N)` para reproducir en loop; el loop es una propiedad del SFX.

### 8.3 `MUSIC`

Firma (§6.5 Audio → MUSIC): `MUSIC(N, [FADE_LEN], [CHANNEL_MASK])`.

- Reproduce música empezando desde el patrón `N` (`0..63`); `N = -1` detiene la música.
- `FADE_LEN` está en milisegundos; **por defecto `0`**. Ejemplo: `MUSIC(0, 1000)` hace fade-in del patrón 0 durante 1 segundo.
- `CHANNEL_MASK` especifica qué canales se reservan **solo para música**. Ejemplo: `MUSIC(0, NIL, 7) -- 1 | 2 | 4` (canales 0..2).
- Los canales reservados todavía pueden usarse para reproducir SFX, pero **solo cuando ese índice de canal se pide explícitamente con `SFX()`** (§6.5 → MUSIC).
- Flujo de patrones en el editor (§2.5 → Flow control): cuando un patrón termina, se reproduce el siguiente salvo que no queden datos (la música para), que el patrón tenga comando STOP, o que tenga LOOP BACK (busca hacia atrás un patrón con LOOP START; si no lo encuentra, vuelve al patrón 0). Con SFX de distinta velocidad, el patrón termina cuando el canal no-looping más a la izquierda acaba, lo que permite ritmos a doble tiempo o polirritmos.

### 8.4 Estado de audio en `STAT`

- `STAT(46..49)`: índice del SFX sonando actualmente en los canales 0..3.
- `STAT(50..53)`: número de nota (`0..31`) en el canal 0..3.
- `STAT(54)`: índice del patrón actual.
- `STAT(55)`: total de patrones reproducidos.
- `STAT(56)`: ticks reproducidos del patrón actual.
- `STAT(57)`: booleano `TRUE` cuando la música está sonando.
- Legado: `STAT(16..26)` son la versión antigua de las consultas de estado de audio 46..56; solo informan del estado actual del mezclador (~20 veces por segundo según el driver). 46..56 guardan un historial por tick para dar una estimación de mayor resolución (§6.1 → STAT).

---

## 9. Memoria, sistema y misceláneos

### 9.1 Tipos de memoria y layout

El manual describe 3 tipos de memoria (§6.7 Memory):

1. **Base RAM (64k):** se accede con `PEEK()`, `POKE()`, `MEMCPY()`, `MEMSET()`.
2. **Cart ROM (32k):** mismo layout que la base RAM hasta `0x4300`.
3. **Lua RAM (2MB):** programa compilado + variables.

**Base RAM memory layout** (§6.7 → Base RAM Memory Layout):

| Dirección | Contenido |
|---|---|
| `0x0` | GFX |
| `0x1000` | GFX2/MAP2 (compartido) |
| `0x2000` | MAP |
| `0x3000` | GFX FLAGS |
| `0x3100` | SONG |
| `0x3200` | SFX |
| `0x4300` | USER DATA |
| `0x5600` | CUSTOM FONT (si hay una definida) |
| `0x5E00` | PERSISTENT CART DATA (256 bytes) |
| `0x5F00` | DRAW STATE |
| `0x5F40` | HARDWARE STATE |
| `0x5F80` | GPIO PINS (128 bytes) |
| `0x6000` | SCREEN (8K) |
| `0x8000` | USER DATA |

- Los datos de usuario no tienen significado especial; pueden usarse para lo que se quiera mediante `MEMCPY`, `PEEK`, `POKE`. Los datos persistentes del cartucho se mapean en `0x5e00..0x5eff` pero solo se almacenan si se ha llamado a `CARTDATA()`.
- Formato de color (gfx/screen): 2 píxeles por byte, los bits bajos codifican el píxel izquierdo de cada pareja. El mapa es 1 byte por tile, que normalmente codifica un índice de sprite.
- Nota técnica: mientras se usa el editor los datos están en cart ROM, pero las funciones API (`SPR`, `SFX`, etc.) solo operan sobre base RAM. PICO-8 copia cart ROM a base RAM (llama a `RELOAD()`) en 3 casos: al cargar un cartucho, al ejecutarlo y al salir de cualquier modo del editor. Se puede desactivar con `POKE(0x5f37, 1)` (§6.7, nota técnica).

### 9.2 `PEEK`/`POKE` y variantes

Firmas (§6.7 Memory):

- `PEEK(ADDR, [N])`: lee un byte de una dirección de base RAM. Si se da `N`, devuelve `N` resultados (máximo **8192**). Ejemplo: `A, B = PEEK(0x6000, 2)`.
- `POKE(ADDR, VAL1, VAL2, ...)`: escribe uno o más bytes en una dirección de base RAM. Si se dan varios valores, se escriben secuencialmente (máximo **8192**).
- `PEEK2(ADDR)` / `POKE2(ADDR, VAL)`: versiones de 16 bits (`0xffff.0000`), little-endian.
- `PEEK4(ADDR)` / `POKE4(ADDR, VAL)`: versiones de 32 bits (`0xffff.ffff`), little-endian.
- `ADDR` no necesita estar alineada a 2 ni a 4 bytes.
- Operadores alternativos (solo lectura, algo más rápidos) (§6.7 → PEEK/POKE variantes):
  - `@ADDR` equivale a `PEEK(ADDR)`.
  - `%ADDR` equivale a `PEEK2(ADDR)`.
  - `$ADDR` equivale a `PEEK4(ADDR)`.

### 9.3 Copia de memoria y ROM

- `MEMCPY(DEST_ADDR, SOURCE_ADDR, LEN)`: copia `LEN` bytes de base RAM de `SOURCE_ADDR` a `DEST_ADDR`. Las secciones pueden solaparse (§6.7 → MEMCPY).
- `MEMSET(DEST_ADDR, VAL, LEN)`: escribe el valor de 8 bits `VAL` en memoria a partir de `DEST_ADDR`, durante `LEN` bytes. Ejemplo: `MEMSET(0x6000, 0xC8, 0x1000)` llena la mitad de la memoria de vídeo con `0xC8` (§6.7 → MEMSET).
- `RELOAD(DEST_ADDR, SOURCE_ADDR, LEN, [FILENAME])`: como `MEMCPY`, pero copia desde cart ROM. La sección de código (`>= 0x4300`) está protegida y no se puede leer. Si se especifica `FILENAME`, carga datos de un cartucho separado; el cartucho debe ser local (no se pueden leer así cartuchos de la BBS). (§6.7 → RELOAD)
- `CSTORE(DEST_ADDR, SOURCE_ADDR, LEN, [FILENAME])`: como `MEMCPY`, pero copia de base RAM a cart ROM. La sección de código (`>= 0x4300`) está protegida y no se puede escribir. Si se especifica `FILENAME`, los datos se escriben directamente en ese cartucho en disco; se pueden escribir hasta 64 cartuchos en una sesión (§6.7 → CSTORE; §6.11 Cartridge Data).

### 9.4 Remapeo de memoria de gráficos y mapa

Se pueden reasignar las áreas GFX, MAP y SCREEN escribiendo en (§6.7 → Remapping Graphics and Map Data):

| Dirección | Función | Valores |
|---|---|---|
| `0x5F54` | GFX | `0x00` (por defecto) o `0x60` (usar memoria de pantalla como sprite sheet) |
| `0x5F55` | SCREEN | `0x60` (por defecto) o `0x00` (usar sprite sheet como memoria de pantalla) |
| `0x5F56` | MAP | `0x20` (por defecto) o `0x10..0x2f`, o `0x80` y superiores |
| `0x5F57` | MAP SIZE | ancho del mapa; `0` significa 256; por defecto `128` |

- Las direcciones se expresan en incrementos de 256 bytes: `0x20` = `0x2000`, `0x21` = `0x2100`, etc.
- Las direcciones de mapa `0x30..0x3f` significan `0x10..0x1f` (área de memoria compartida). Los datos de mapa solo pueden estar en `0x1000..0x2fff` y `0x8000..0xffff`; la altura del mapa se determina como el mayor tamaño posible que quepa en la región dada.
- GFX y SCREEN pueden mapearse además a direcciones altas `0x80, 0xA0, 0xC0, 0xE0`, con la restricción de que MAP no puede solaparse con esa dirección (si lo hace, se devuelven GFX/SCREEN a su mapeo por defecto).
- El mapeo de GFX/SCREEN ocurre a bajo nivel y afecta también a `peek`, `poke`, `memcpy`: los bloques de 8k en `0x0` y `0x6000` pueden verse como punteros a una VRAM separada, y `0x5F54`/`0x5F56` alteran esos punteros.

### 9.5 `STAT(X)`

Además de las entradas de entrada (§3.3) y audio (§8.4), el manual documenta (§6.1 System → STAT):

| `STAT` | Valor |
|---:|---|
| `0` | Uso de memoria (`0..2048`) |
| `1` | CPU usado desde el último flip (`1.0 == 100% CPU`) |
| `4` | Contenido del portapapeles (después de que el usuario pulse CTRL-V) |
| `6` | String de parámetros |
| `7` | Framerate actual |
| `30` | Booleano: hay pulsación de tecla disponible |
| `31` | String: carácter del teclado |
| `32` | Mouse X |
| `33` | Mouse Y |
| `34` | Botones del mouse (bitfield) |
| `36` | Evento de rueda del mouse |
| `38` | Movimiento relativo X del mouse (requiere `POKE(0x5F2D, ...)` flag `0x4`) |
| `39` | Movimiento relativo Y del mouse (requiere flag `0x4`) |
| `46..49` | Índice del SFX sonando en canales 0..3 |
| `50..53` | Número de nota (`0..31`) en canales 0..3 |
| `54` | Índice del patrón actual |
| `55` | Total de patrones reproducidos |
| `56` | Ticks reproducidos del patrón actual |
| `57` | Booleano: `TRUE` cuando la música está sonando |
| `80..85` | Hora UTC: año, mes, día, hora, minuto, segundo |
| `90..95` | Hora local |
| `100` | Etiqueta del breadcrumb actual, o `nil` |
| `110` | `true` cuando está activo el modo frame-by-frame (se entra con `.` desde consola) |
| `120` | `TRUE` cuando hay datos disponibles de un archivo arrastrado (canal SERIAL `0x800`) |
| `121` | `TRUE` cuando hay datos disponibles de una imagen arrastrada (canal SERIAL `0x802`) |

- `16..26`: legado de audio 46..56 (§6.1 → STAT, nota).

### 9.6 Funciones de sistema

Todas en §6.1 System salvo indicación:

- `LOAD(FILENAME, [BREADCRUMB], [PARAM_STR])` / `SAVE(FILENAME)`: cargar o guardar un cartucho.
  - Al cargar desde un cartucho en ejecución, el cartucho cargado se ejecuta inmediatamente con `PARAM_STR` (accesible con `STAT(6)`) y se inserta un elemento de menú llamado `BREADCRUMB` para volver al cartucho anterior.
  - Los filenames que empiezan por `#` se toman como id de cartucho de la BBS, que se descarga y ejecuta; si no se especifica revisión, se trae la última. Los cartuchos de la BBS pueden cargar otros de la BBS o locales, pero no desde cartuchos exportados. Ejemplo: `LOAD("#MYGAME_LEVEL2", "BACK TO MAP", "LIVES="..LIVES)`.
- `FOLDER`: abre la carpeta de cartuchos en el sistema operativo host.
- `LS([DIRECTORY])`: lista archivos `.p8` y `.p8.png` en el directorio dado, relativo al actual; las entradas de directorio terminan en `/`. Desde un cartucho en ejecución, `LS` solo puede usarse localmente y devuelve una tabla de resultados; desde un cartucho de BBS devuelve `nil`. Los directorios solo resuelven dentro de la unidad virtual; `LS("..")` desde la raíz resuelve a la raíz.
- `RUN([PARAM_STR])`: ejecuta desde el principio del programa; puede llamarse desde dentro de un programa en ejecución para reiniciar. Con `PARAM_STR`, se accede en runtime con `STAT(6)`.
- `STOP([MESSAGE])`: detiene el cartucho y opcionalmente imprime un mensaje.
- `RESUME`: reanuda el programa (atajo `R`). En consola, un `.` avanza un frame; entra en modo frame-by-frame, legible con `STAT(110)`; con el modo activo, una línea vacía avanza un frame.
- `ASSERT(CONDITION, [MESSAGE])`: si `CONDITION` es falso, detiene el programa e imprime `MESSAGE` si se da. Ejemplo del manual:

```lua
ASSERT(ADDR >= 0 AND ADDR <= 0x7FFF, "OUT OF RANGE")
POKE(ADDR, 42) -- la dirección de memoria es segura
```

- `REBOOT`: reinicia la máquina.
- `RESET()`: reinicia los valores de RAM de `0x5f00..0x5f7f` a sus valores por defecto (incluye paleta, cámara, clipping y patrón de relleno).
- `INFO()`: imprime información del cartucho: tamaño de código, tokens, tamaño comprimido; también muestra `UNSAVED CHANGES` y `EXTERNAL CHANGES`.
- `FLIP()`: vuelca el back buffer a pantalla y espera al siguiente frame. No es necesario si hay `_DRAW()` o `_UPDATE()`; sí lo es en un bucle principal propio. Si el programa no llama a `FLIP()` antes de que acabe el frame y no hay `_DRAW()` en curso, se copia el back buffer actual a pantalla.
- `PRINTH(STR, [FILENAME], [OVERWRITE], [SAVE_TO_DESKTOP])`: imprime un string en la consola del sistema operativo host para depurar. Con `FILENAME`, añade el string a un archivo del host (en el directorio actual por defecto; usar `FOLDER` para verlo). `OVERWRITE = true` sobrescribe en vez de añadir; `SAVE_TO_DESKTOP = true` guarda en el escritorio; filename `"@clip"` escribe en el portapapeles del host. Para leer el portapapeles se usa `STAT(4)`, pero su contenido solo está disponible tras pulsar CTRL-V en runtime.
- `EXTCMD(CMD_STR, [P1, P2])`: comando especial del sistema. `CMD_STR` puede ser: `"pause"`, `"reset"`, `"go_back"`, `"label"`, `"screen"`, `"rec"`, `"rec_frames"`, `"video"`, `"audio_rec"`, `"audio_end"`, `"shutdown"`, `"folder"`, `"set_filename"`, `"set_title"`.
  - `"video"` y `"screen"`: `P1` = factor de escala entero que sobreescribe el ajuste del sistema; `P2 > 0` guarda en la carpeta actual en vez del escritorio.
  - `"audio_end"`: `P1 > 0` guarda en la carpeta actual en vez del escritorio.
  - Ejemplos: `EXTCMD("VIDEO", 4)` (escala ×4), `EXTCMD("VIDEO", 0, 1)` (escala por defecto, guardar en carpeta de datos).
  - `EXTCMD("REC_FRAMES")`: grabar exactamente un frame por cada llamada a `FLIP()`. Los GIF siempre se graban a 33.3 fps y PICO-8 salta o duplica frames para aproximarse.

### 9.7 Elementos de menú personalizados

`MENUITEM(INDEX, [LABEL], [CALLBACK])` (§6.9):

- `INDEX`: `1..5`, determina el orden de visualización.
- `LABEL`: string de hasta 16 caracteres.
- `CALLBACK`: función llamada al seleccionar el elemento; si devuelve `true`, el menú de pausa permanece abierto. Recibe un único argumento: un bitfield de pulsaciones de botones `L, R, X`.
- Sin label ni función, el elemento se elimina.
- Filtro de botones: se puede dar una máscara en los bits `0xff00` de `INDEX`; p. ej. `2 | 0x300` desactiva `L` y `R` para ese elemento.
- Se pueden actualizar, añadir o eliminar elementos desde dentro de callbacks. El manual muestra `MENUITEM(NIL, "SCREENSHAKE: "..(SCREENSHAKE AND "ON" OR "OFF"))` dentro del callback para actualizar la etiqueta.

```lua
MENUITEM(1, "RESTART PUZZLE",
  FUNCTION() RESET_PUZZLE() SFX(10) END
)
```

### 9.8 Datos persistentes del cartucho

- `CARTDATA(ID)` (§6.11 → CARTDATA): abre una ranura de almacenamiento permanente indexada por `ID` para guardar y recuperar hasta **256 bytes (64 números)** con `DSET`/`DGET`.
  - `ID` es un string de hasta 64 caracteres; caracteres legales: `a..z`, `0..9` y `_`.
  - Devuelve `true` si se cargaron datos, `false` en caso contrario.
  - Solo puede llamarse una vez por ejecución de cartucho y, por tanto, usar una sola ranura.
  - Una vez fijado el ID, `0x5E00..0x5EFF` se mapea a almacenamiento permanente y se puede acceder directamente o vía `DGET`/`DSET`. No hace falta hacer flush: se guarda automáticamente aunque se modifique con `POKE()` en `0x5E00..0x5EFF`.
- `DGET(INDEX)`: obtiene el número guardado en el índice `0..63` (usar solo tras `CARTDATA()`).
- `DSET(INDEX, VALUE)`: fija el número guardado en el índice `0..63` (usar solo tras `CARTDATA()`).
- Ejemplo: `CARTDATA("ZEP_DARK_FOREST"); DSET(0, SCORE)`.

---

## 10. Estructura de programa y Lua

### 10.1 Lo esencial del Lua Syntax Primer

§4 Lua Syntax Primer:

- PICO-8 usa sintaxis Lua, pero **no incluye la biblioteca estándar de Lua**; en su lugar ofrece la API descrita en §6.
- Comentarios: `--` de una línea; `--[[ ... ]]` multilínea.
- Tipos: números, strings, booleanos y tablas.
- Números: todos 16:16 fixed point (ver §5.1). Hex con parte fraccionaria opcional.
- Condicionales: `IF ... THEN ... ELSEIF ... THEN ... ELSE ... END`; operadores `==`, `~=`, `<`, `<=`, `>`, `>=`. PICO-8 acepta `!=` como sinónimo de `~=` (§4 → PICO-8 Shorthand).
- Bucles: `FOR X=1,5 DO ... END` (rangos **inclusivos**); `FOR X=1,10,3 DO ... END` (paso 3 → 1,4,7,10); `FOR X=5,1,-2 DO ... END` (5,3,1); `WHILE(condicion) DO ... END`.
- Funciones y locales: `FUNCTION NOMBRE(ARGS) ... RETURN ... END`; las variables `LOCAL` tienen ámbito en el bloque que las contiene (función, bucle `FOR`, `IF ... THEN ... END`). Ejemplo del manual: `PLUSONE(2)` → `3`, y la `Y` global sigue siendo `0`.
- Tablas: pares clave-valor, arrays 1-based, `#` para longitud de arrays 1-based, notación de punto `PLAYER.X` equivalente a `PLAYER["X"]` (§4 → Tables).

**PICO-8 Shorthand (§4 → PICO-8 Shorthand):**

1. `IF`/`WHILE` de una línea: `IF (NOT B) I=1 J=2` equivale a `IF NOT B THEN I=1 J=2 END`. **Los paréntesis alrededor de la condición del shorthand son obligatorios.**
2. Operadores de asignación abreviados: se añade `=` a cualquier operador binario; solo si toda la sentencia está en una línea: `+=`, `-=`, `*=`, `/=`, `..=`, `&=`, `|=`, etc. Ej.: `A += 2` equivale a `A = A + 2`.
3. `!=` equivalente a `~=`. Ej.: `PRINT(1 != 2)` → `TRUE`.

### 10.2 Callbacks y bucle principal

Ver §1.2. Resumen:

- `_INIT()` una vez al arranque; `_UPDATE()`/`_UPDATE60()` por actualización; `_DRAW()` por frame visible.
- Si hay `_DRAW` o `_UPDATE`, el flip es automático; no hace falta `FLIP()`.
- Bucle principal personalizado: usar `FLIP()` (ver ejemplo en §1.2).
- Un programa de ejemplo con los tres callbacks (§5):

```lua
FUNCTION _INIT()
  -- siempre empezar en blanco
  COL = 7
END

FUNCTION _UPDATE()
  -- pulsar X para un color aleatorio
  IF (BTNP(5)) COL = 8 + RND(8)
END

FUNCTION _DRAW()
  CLS(1)
  CIRCFILL(64,64,32,COL)
END
```

### 10.3 `#INCLUDE`

- `#INCLUDE FILENAME` inserta código en tiempo de arranque del cartucho (no en runtime).
- `FILENAME` puede ser un archivo de texto plano con código Lua, una pestaña de otro cartucho o todas las pestañas de otro cartucho (§5 → #INCLUDE):

```lua
#INCLUDE SOMECODE.LUA
#INCLUDE ONETAB.P8:1
#INCLUDE ALLTABS.P8
```

- Al ejecutar el cartucho, el contenido de cada archivo incluido se trata como si se hubiera pegado en el editor en lugar de esa línea.
- Los nombres de archivo son relativos al cartucho actual (hay que guardarlo antes); las inclusiones no son recursivas; los límites normales de caracteres y tokens se aplican.
- Al guardar como `.P8.PNG` o exportar a binario, los archivos incluidos se aplanan y guardan con el cartucho, sin dependencias externas.
- Usos sugeridos por el manual: compartir código entre cartuchos (librerías), usar un editor externo sin editar el `.p8` directamente, tratar un cartucho como archivo de datos que carga una herramienta de edición de PICO-8, y cargar/almacenar datos generados por herramientas externas.

### 10.4 Características adicionales de Lua

§6.14 Additional Lua Features:

- **Metatables:** `SETMETATABLE(TBL, M)` fija el metatable de `TBL` a `M`; `GETMETATABLE(TBL)` devuelve el metatable actual o `nil`. Acceso crudo: `RAWSET(TBL, KEY, VALUE)`, `RAWGET(TBL, KEY)`, `RAWEQUAL(TBL1, TBL2)`, `RAWLEN(TBL)`. Ejemplo del manual: vectores 2D con `__add`:

```lua
VEC2D={
  __ADD=FUNCTION(A,B)
    RETURN {X=(A.X+B.X), Y=(A.Y+B.Y)}
  END
}
V1={X=2,Y=9} SETMETATABLE(V1, VEC2D)
V2={X=1,Y=5} SETMETATABLE(V2, VEC2D)
V3 = V1+V2
PRINT(V3.X..","..V3.Y) -- 3,14
```

- **Argumentos variables:** `...` en la lista de parámetros. Ejemplo del manual:

```lua
FUNCTION PREPRINT(PRE, S, ...)
  LOCAL S2 = PRE..TOSTR(S)
  PRINT(S2, ...) -- pasa los argumentos restantes a PRINT()
END
```

Para aceptar un número variable de argumentos se puede construir una tabla `LOCAL ARGS={...}` y/o usar `SELECT(INDEX, ...)`, que devuelve todos los argumentos a partir de `INDEX`; `SELECT("#", ...)` cuenta el número de argumentos (§6.14 → Function Arguments).

- **Coroutines (§6.14 → Coroutines):**
  - `COCREATE(F)`: crea una coroutine para la función `F`.
  - `CORESUME(C, [P0, P1 ..])`: ejecuta o continúa la coroutine `C`; los parámetros se pasan a la función de la coroutine. Devuelve `true` si termina sin errores; si hay error, devuelve `false, error_message`. Los errores de runtime dentro de coroutines **no detienen el programa**; el manual recomienda envolver `CORESUME()` en `ASSERT()` para mostrar el error.
  - `COSTATUS(C)`: devuelve `"running"`, `"suspended"` o `"dead"`.
  - `YIELD()`: suspende la ejecución y vuelve al llamador.
  - Ejemplo del manual:

```lua
FUNCTION HEY()
  PRINT("DOING SOMETHING")
  YIELD()
  PRINT("DOING THE NEXT THING")
  YIELD()
  PRINT("FINISHED")
END

C = COCREATE(HEY)
FOR I=1,3 DO CORESUME(C) END
```

- **`_G` no está documentado en el manual v0.2.7** (ver §13).

### 10.5 CPU y quirks

§5 CPU:

- No hay una CPU concreta claramente definida, pero hay una velocidad virtual de 8 MHz; cada instrucción VM de Lua cuesta ~2 ciclos. Las operaciones integradas como dibujar sprites también cuestan CPU.
- Esto garantiza que un cartucho hecho en una máquina potente pueda ejecutarse razonablemente en máquinas lentas y no drene la batería en móviles o web.
- Para ver la carga de CPU: `CTRL-P` (medidor) o imprimir `STAT(1)` al final de cada frame.

§5 Quirks of PICO-8 (lista literal de “gotchas” del manual):

- La mitad inferior del sprite sheet y la mitad inferior del mapa ocupan la misma memoria; si no se sabe cómo funciona, usar solo una u otra.
- Los números tienen precisión y rango limitados; el paso mínimo es ~`0.00002` (`0x0.0001`), rango `-32768` (`-0x8000`) a ~`32767.99999` (`0x7fff.ffff`). Si se suma 1 a un contador cada frame, desborda a los ~18 minutos.
- Los arrays de Lua son 1-based por defecto, no 0-based. `FOREACH` empieza en `TBL[1]`, no en `TBL[0]`.
- `COS()` y `SIN()` toman `0..1` en vez de `0..PI*2`, y `SIN()` está invertida.
- `SGN(0)` devuelve `1`.

---

## 11. Eficiencia y errores comunes

### 11.1 Lo que dice explícitamente el manual

- **Límite de CPU por frame:** a 60 fps se dispone de la mitad de CPU por frame antes de caer a 30 fps (§5 → Running PICO-8 at 60fps).
- **Coste de instrucciones:** cada instrucción VM cuesta ~2 ciclos de una CPU virtual de 8 MHz; las operaciones integradas como dibujar sprites también cuestan CPU (§5 → CPU). No se puede asumir CPU gratis para los built-ins.
- **Medir:** `CTRL-P` o `STAT(1)` (carga desde el último flip; `1.0 == 100%`) (§5 → CPU; §6.1 → STAT). `STAT(0)` uso de memoria.
- **Operadores bit a bit más rápidos que las funciones:** los operadores `& | ^^ ~ << >> >>> <<> >><` son algo más rápidos que `BAND`, `BOR`, etc., pero lanzan error de runtime si un operando no es número; las funciones tratan operandos no numéricos como `0` (§6.8 → Bitwise Operations).
- **Operadores de lectura de memoria más rápidos:** `@ADDR`, `%ADDR`, `$ADDR` son versiones de `PEEK`, `PEEK2`, `PEEK4` “ligeramente más rápidas” (§6.7 → PEEK/POKE variantes).
- **División entera:** `\` equivale a `FLR(9/2)`; es una operación de división entera del lenguaje (§6.8 → Integer Division).
- **Fixed point:** no hay floats nativos; los números son 16:16 con rango y precisión acotados (§4; §5 Quirks).
- **Conteo de tokens:** los tokens se cuentan por palabra/operador; pares de paréntesis y strings cuentan 1; comas, puntos, `local`, `;`, `end` y comentarios no cuentan (§2.1 → Code Limits). (Útil para optimizar tamaño de código, aunque el manual lo presenta como regla de conteo, no como consejo de optimización.)
- **Romper el bucle temprano / usar 15 fps:** si `_DRAW` no llega a tiempo, PICO-8 baja a 15 fps y llama `_UPDATE` dos veces; esto es automático, no una técnica manual (§5).

### 11.2 Recomendaciones adaptadas (no literales del manual)

Las siguientes son prácticas coherentes con las APIs documentadas, pero **no aparecen como recomendaciones en el manual v0.2.7**; se marcan para no atribuirlas al manual:

- **Tablas de búsqueda (lookup tables):** precalcular valores en `_INIT` (p. ej. una tabla de senos/cosenos o de colores por estado) para evitar recalcular en `_DRAW`. El manual no menciona esta técnica.
- **`FLR` para coordenadas de sprites:** si se dibuja con `SPR`/`SSPR`, redondear con `FLR()` para que la posición no dependa de la parte fraccionaria; el manual documenta `FLR`, pero no lo recomienda específicamente para sprites.
- **`\` para índices de tile:** `FLR(X/8)` o `X\8` para obtener la coordenada de tile; el manual documenta `\` y `FLR`, pero no da esta recomendación.
- **Usar `ALL` en arrays y `PAIRS` en mapas hash:** es una consecuencia de la advertencia de §6.3, no una sección de optimización; evita iterar con el mecanismo equivocado.
- **Evitar `PAL()`/`PALT()` dentro de bucles de dibujo si no son necesarios:** son cambios de estado; el manual no da consejos de rendimiento al respecto.

### 11.3 Errores comunes (según el manual y las APIs documentadas)

- Confundir `_UPDATE` (30 fps) con `_UPDATE60` (60 fps); ver §1.2.
- Creer que `PAL(C, 1)` activa la paleta de visualización: con dos argumentos es `PAL(C0, C1)` en la paleta de dibujo. La de visualización es `PAL(C0, C1, 1)`.
- Creer que la paleta de visualización es temporal: persiste hasta `PAL(1)`, `PAL()` o `RESET()`.
- Olvidar que `PAL()` restablece también la transparencia (`PALT`).
- Usar `ALL`/`#`/`FOREACH` con tablas 0-based, con huecos `nil` o con claves string: solo son válidas para arrays 1-based sin `nil`; para el resto, `PAIRS`.
- Llamar a `DEL(TBL, VAL)` pensando que `VAL` es un índice: es el **valor**; para índice usar `DELI(TBL, I)`.
- Confundir `BTN` (mantenido) con `BTNP` (pulsación + repetición automática 15/4 frames a 30 fps, el doble a 60 fps); usar `BTNP` fuera de `_UPDATE`/`_UPDATE60` puede dar resultados inesperados porque su estado se reinicia al inicio de esas funciones.
- Esperar `BTNP` en un solo frame: tras la pulsación inicial, si se mantiene, vuelve a disparar a los 15 frames y luego cada 4; se puede cambiar con `POKE(0x5F5C/D, DELAY)` o desactivar la repetición con `255`.
- Olvidar que `MAP()` no dibuja el sprite 0 por defecto; `POKE(0x5F36, 0x8)` lo habilita.
- Pasar `LAYERS` a `MAP()` pensando que es un número de capa: es un **bitfield de flags**; `0x5` dibuja flag 0 y flag 2.
- Usar `FGET(N)` (bitfield) cuando se quería `FGET(N, F)` (flag concreta), o viceversa.
- `MGET`/`PGET`/`SGET` fuera de límites devuelven `0` por defecto; el valor personalizado requiere `POKE(0x5f36, 0x10)` y la dirección correspondiente (`0x5f5a`, `0x5f5B`, `0x5f59`).
- Olvidar que `CLS()` reinicia el clipping pero no la cámara, la paleta ni el patrón de relleno; `RESET()` sí reinicia todo el estado de dibujo (`0x5f00..0x5f7f`).
- Creer que `LINE(x, y)` sin más argumentos dibuja una línea desde el último punto: la documentación indica que `LINE()` sin parámetros hace que la siguiente llamada solo fije los extremos sin dibujar; conviene revisar §4.2.
- Imprimir con `PRINT` sin `X, Y` y olvidar que añade salto de línea (salvo `\0`), y que por debajo de la línea 122 hay scroll salvo `POKE(0x5f36,0x40)`.
- Contar mal tokens o tamaño comprimido para `.p8.png`/`.p8.rom` (`INFO()`, límite 15360 bytes comprimidos).
- Asumir que `_UPDATE60`/`_DRAW` van a 60 fps en todos los hosts (web/máquinas lentas pueden forzar 30/15 fps con múltiples updates por draw).
- Asumir que el audio tiene más de 4 canales o más de 64 SFX/32 notas por SFX.
- Interpretar `MUSIC` como que los canales reservados no pueden reproducir SFX: sí pueden si se pide el canal explícitamente con `SFX()`.

---

## 12. Ejemplos reutilizables

> Todos los fragmentos usan mayúsculas por legibilidad, como el editor de PICO-8. Los marcados “Del manual” son literales o recortes; los “Adaptado” usan solo APIs documentadas.

### 12.1 Mover un círculo con botones (Del manual, §1.2 Hello World)

```lua
X = 64
Y = 64
FUNCTION _UPDATE()
  IF (BTN(0)) THEN X=X-1 END
  IF (BTN(1)) THEN X=X+1 END
  IF (BTN(2)) THEN Y=Y-1 END
  IF (BTN(3)) THEN Y=Y+1 END
END

FUNCTION _DRAW()
  CLS(5)
  CIRCFILL(X,Y,7,14)
END
```

### 12.2 `_INIT` + `_UPDATE` + `_DRAW` con color aleatorio (Del manual, §5)

```lua
FUNCTION _INIT()
  COL = 7
END

FUNCTION _UPDATE()
  IF (BTNP(5)) COL = 8 + RND(8)
END

FUNCTION _DRAW()
  CLS(1)
  CIRCFILL(64,64,32,COL)
END
```

### 12.3 Reloj analógico con `COS`/`SIN`/`T()` (Del manual, §6.8 COS/SIN)

```lua
FUNCTION _DRAW()
  CLS()
  CIRC(64, 64, 20, 7)
  X = 64 + COS(T()) * 20
  Y = 64 + SIN(T()) * 20
  LINE(64, 64, X, Y)
END
```

### 12.4 Líneas radiales con `LINE()` (Del manual, §6.2 LINE)

```lua
CLS()
LINE()
FOR I=0,6 DO
  LINE(64+COS(I/6)*20, 64+SIN(I/6)*20, 8+I)
END
```

### 12.5 Brújula con `ATAN2` (Del manual, §6.8 ATAN2; recortado sin `PRINT`)

```lua
X=20 Y=30
FUNCTION _UPDATE()
  IF (BTN(0)) X-=2
  IF (BTN(1)) X+=2
  IF (BTN(2)) Y-=2
  IF (BTN(3)) Y+=2
END
FUNCTION _DRAW()
  CLS()
  CIRCFILL(X,Y,2,14)
  CIRCFILL(64,64,2,7)
  A=ATAN2(X-64, Y-64)
  LINE(64,64, 64+COS(A)*10, 64+SIN(A)*10, 7)
END
```

### 12.6 Movimiento con botones y clamping (Adaptado)

```lua
X = 64
Y = 64
SPD = 2
FUNCTION _UPDATE()
  IF (BTN(0)) X -= SPD
  IF (BTN(1)) X += SPD
  IF (BTN(2)) Y -= SPD
  IF (BTN(3)) Y += SPD
  X = MID(0, X, 120)
  Y = MID(0, Y, 120)
END

FUNCTION _DRAW()
  CLS()
  SPR(1, FLR(X), FLR(Y))
END
```

### 12.7 Salto con gravedad y `BTNP` (Adaptado)

```lua
X = 64
Y = 100
VY = 0
GROUND = TRUE
FUNCTION _UPDATE()
  IF (BTN(0)) X -= 2
  IF (BTN(1)) X += 2
  IF (BTNP(4) AND GROUND) THEN VY = -4 GROUND = FALSE END
  VY += 0.25
  Y += VY
  IF (Y >= 100) THEN Y = 100 VY = 0 GROUND = TRUE END
END
FUNCTION _DRAW()
  CLS()
  RECTFILL(X-4, Y-8, X+4, Y, 14)
END
```

### 12.8 Animación por frames (Adaptado)

```lua
SPRITE = 16
FRAMES = 4
FACING = FALSE
FUNCTION _UPDATE()
  IF (BTNP(4)) FACING = NOT FACING
END

FUNCTION _DRAW()
  CLS()
  LOCAL F = FLR(T()*8) % FRAMES
  SPR(SPRITE+F, 60, 60, 1, 1, FACING)
END
```

### 12.9 Colisión con tilemap usando `MGET`/`FGET` (Adaptado)

```lua
P={X=64,Y=64,W=8,H=8}
FUNCTION SOLID(X,Y)
  LOCAL T=MGET(FLR(X/8),FLR(Y/8))
  RETURN T!=0 AND FGET(T,0)
END
FUNCTION CAN_MOVE(X,Y)
  RETURN NOT SOLID(X-P.W/2,Y-P.H) AND NOT SOLID(X+P.W/2,Y-P.H)
     AND NOT SOLID(X-P.W/2,Y) AND NOT SOLID(X+P.W/2,Y)
END
FUNCTION _UPDATE()
  LOCAL NX=P.X+(BTN(1) AND 1 OR 0)-(BTN(0) AND 1 OR 0)
  IF (CAN_MOVE(NX,P.Y)) P.X=NX
  LOCAL NY=P.Y+(BTN(3) AND 1 OR 0)-(BTN(2) AND 1 OR 0)
  IF (CAN_MOVE(P.X,NY)) P.Y=NY
END
```

Para dibujar al jugador, por ejemplo: `CIRCFILL(P.X, P.Y, 4, 14)`. `P` es el actor; `SOLID` consulta el tile en `(FLR(x/8), FLR(y/8))` y su flag 0. Asume que las banderas 0 marcan tiles sólidos (configuración en el editor de sprites).

### 12.10 Colisiones círculo–rectángulo y rectángulo–rectángulo (Adaptado)

```lua
FUNCTION RECT_RECT(AX, AY, AW, AH, BX, BY, BW, BH)
  RETURN AX < BX + BW AND AX + AW > BX
     AND AY < BY + BH AND AY + AH > BY
END

FUNCTION CIRC_RECT(CX, CY, R, RX, RY, RW, RH)
  LOCAL NX = MID(RX, CX, RX + RW)
  LOCAL NY = MID(RY, CY, RY + RH)
  LOCAL DX, DY = CX - NX, CY - NY
  RETURN DX * DX + DY * DY <= R * R
END
```

### 12.11 Remapeo de paleta para daño/parpadeo (Adaptado)

```lua
HURT = 0
FUNCTION _UPDATE()
  IF (BTNP(5)) HURT = 10
  IF (HURT > 0) HURT -= 1
END

FUNCTION _DRAW()
  CLS(1)
  SPR(1, 60, 60)
  IF (HURT > 0 AND HURT % 2 == 0) THEN
    PAL(14, 8, 1) -- rosa -> rojo en toda la pantalla (paleta de visualización)
  ELSE
    PAL(1)        -- restablece la paleta de visualización
  END
END
```

### 12.12 Remapeo de dibujo y transparencia con `PAL`/`PALT` (Adaptado)

```lua
FUNCTION _DRAW()
  CLS(1)
  PAL(9, 8)     -- dibujar naranja como rojo
  PALT(8, TRUE) -- rojo transparente
  SPR(1, 30, 50)
  PAL()         -- restablece todas las paletas y la transparencia
  SPR(1, 60, 50)
  PALT()        -- por defecto: color 0 transparente
END
```

### 12.13 Cámara siguiendo al jugador (Adaptado; usa el patrón del manual §6.6 MAP)

```lua
P = {X=64, Y=64}
FUNCTION _UPDATE()
  IF (BTN(0)) P.X -= 2
  IF (BTN(1)) P.X += 2
  IF (BTN(2)) P.Y -= 2
  IF (BTN(3)) P.Y += 2
END

FUNCTION _DRAW()
  CLS(1)
  CAMERA(P.X - 64, P.Y - 64)
  MAP()
  CAMERA()
  CIRCFILL(64, 64, 4, 14)
END
```

### 12.14 Dithering con `FILLP` (Adaptado)

```lua
FUNCTION _DRAW()
  CLS(1)
  FILLP(0b0011001111001100)    -- tablero de ajedrez
  RECTFILL(8, 8, 56, 56, 0x7E) -- color 14 y color 7
  FILLP(0b0011001111001100.1)  -- tablero con huecos transparentes
  CIRCFILL(96, 32, 24, 7)
  FILLP(0)
END
```

### 12.15 Menú con repetición de `BTNP` (Adaptado)

```lua
SEL = 1
ITEMS = {"START", "OPTIONS", "QUIT"}
FUNCTION _UPDATE()
  IF (BTNP(3)) SEL = SEL % #ITEMS + 1
  IF (BTNP(2)) SEL = (SEL + #ITEMS - 2) % #ITEMS + 1
  IF (BTNP(4)) PRINTH("SELECTED: "..ITEMS[SEL])
END
FUNCTION _DRAW()
  CLS()
  FOR I=1,#ITEMS DO
    PRINT(ITEMS[I], 40, 20+I*10, I==SEL AND 7 OR 6)
  END
END
```

### 12.16 Música y SFX en canales (Adaptado)

```lua
FUNCTION _INIT()
  MUSIC(0, 0, 7) -- reserva canales 0..2 para música
END

FUNCTION _UPDATE()
  IF (BTNP(5)) SFX(3, 3) -- efecto en el canal 3
  IF (BTNP(4)) SFX(4)    -- canal automático
  IF (BTNP(2)) SFX(-2, 2) -- libera loop en el canal 2
END

FUNCTION _DRAW()
  CLS()
  PRINT("PATTERN: "..STAT(54), 10, 10)
END
```

---

## 13. No documentado en el manual v0.2.7

El ticket pedía varios puntos que **no aparecen en el manual oficial v0.2.7**. Para respetar el contrato de no inventar APIs, se documenta expresamente su ausencia:

| Punto solicitado | Estado en el manual v0.2.7 | Alternativa documentada |
|---|---|---|
| Matriz de teclado por memoria `PEEK`/`POKE(0x5f00..0x5f3d)` (ESC, ENTER, flechas, `_key`, etc.) | **No documentada** en esta versión del manual | Modo devkit `POKE(0x5F2D, flags)` + `STAT(30)` (tecla disponible) y `STAT(31)` (carácter) (§6.13) |
| Función `mouse()` | **No documentada** | `STAT(32)` X, `STAT(33)` Y, `STAT(34)` botones, `STAT(36)` rueda, `STAT(38/39)` relativos, con `POKE(0x5F2D, ...)` (§6.13) |
| `_btn` | **No documentado** | `BTN`/`BTNP` (§6.4) |
| `_G` | **No documentado** | `GETMETATABLE`/`SETMETATABLE` y `RAWGET`/`RAWSET` sí (§6.14) |
| `IPAIRS` | **No documentado** | `ALL(TBL)` para arrays 1-based y `PAIRS(TBL)` para pares clave-valor (§6.3) |
| Toques / multitouch | **No documentado** | Entrada estándar de 6 botones; modo devkit de mouse/teclado (§6.4; §6.13) |
| `SGN` | Solo se menciona el quirk `SGN(0)` devuelve `1`; **no tiene entrada propia en §6.8 Math** | — |
| Valores RGB/hex de la paleta de 16 colores | **No incluidos** en el manual | Solo índice + nombre (§6.2) |
| Función de colisiones | **No documentada**; solo demos `COLLIDE` y `JELPI` (§1.3) | Construir con `MGET`, `FGET`, `FLR`, `MID`, etc. (ejemplos adaptados §12) |
| Tamaño por defecto de `OFFSET`/`LENGTH` en `SFX()` | No explícito en el texto; ambos opcionales en la firma (§6.5) | — |
| Comportamiento exacto de overflow de números y de `%` con negativos | No detallado | Solo la advertencia de rango/desbordamiento a ~18 min (§5 Quirks) y ejemplos de `%` (§6.1, §6.12, §7.1) |

> También se observa que el manual usa las direcciones `0x5f58..0x5f5b` tanto para atributos por defecto de texto (Apéndice A) como para los valores de retorno fuera de límites de `PGET`/`SGET`/`MGET` (`0x5f5B`, `0x5f59`, `0x5f5a`). El manual no explica esa coincidencia; se han reproducido las direcciones tal como aparecen en cada sección.

---

## 14. Lista final de gotchas

1. **30 fps por defecto; 60 fps con `_UPDATE60()` en lugar de `_UPDATE()`.** Ambos `_UPDATE60` y `_DRAW` van a 60 fps, con la mitad de CPU por frame antes de bajar a 30. Un host lento/web puede forzar 30 o 15 fps aunque `_UPDATE60` esté definido, llamando varias veces a `_UPDATE60` por cada `_DRAW` (§5).
2. **A 15 fps se llama a `_UPDATE()` dos veces por frame visible** si `_DRAW()` no llega a tiempo (§5).
3. **`T()`/`TIME()` no son tiempo real:** cuentan llamadas a `_UPDATE`/`_UPDATE60`; varias llamadas en el mismo frame dan el mismo valor (§6.1).
4. **Sin floats nativos:** todos los números son 16:16 fixed point, rango `-32768..~32767.99999`, paso ~`0.00002`; los decimales se redondean; sumar 1 por frame desborda a los ~18 minutos (a 30 fps) y el manual no documenta una excepción por overflow (§4; §5 Quirks).
5. **División por cero:** el manual indica `0x7fff.ffff` si es positiva o `-0x7fff.ffff` si es negativa (§4).
6. **`\` es división entera** (`9\2 = 4 = FLR(9/2)`); `%` aparece en ejemplos como módulo, pero el manual no tiene una sección propia ni detalla negativos (§6.8; §6.1; §6.12; §7.1).
7. **`SIN` y `COS` usan `0..1` como vuelta completa y `SIN` está invertida** (`SIN(0.25) == -1`); `ATAN2(DX,DY)` devuelve `0..1` y su ángulo es antihorario en espacio de pantalla; para radianes hay que envolverlas (§6.8; §5 Quirks).
8. **`SGN(0)` devuelve `1`** (quirk del manual; no hay entrada propia de `SGN` en §6.8) (§5 Quirks).
9. **8192 tokens máximo**; el límite de 15360 bytes comprimidos solo aplica a `.p8.png`/`.p8.rom` (§2.1; §1.5).
10. **`PAL(C, 1)` NO es la paleta de visualización:** con dos argumentos es `PAL(C0=C, C1=1)` en la paleta de dibujo. La paleta de visualización se usa con `PAL(C0, C1, 1)` o `PAL(TBL, 1)` (§6.2 → PAL).
11. **La paleta de visualización no es temporal por sí misma:** persiste entre frames hasta `PAL(1)` (restablece la paleta 1), `PAL()` (todas) o `RESET()` (§6.2; §6.1 → RESET).
12. **`PAL()` sin argumentos también restablece la transparencia**; `PAL(P)` restablece solo la paleta indicada. `PALT()` restablece “todo opaco excepto el color 0” (§6.2 → PAL, PALT).
13. **La paleta de dibujo no afecta a lo ya dibujado; la de visualización sí** (se aplica al mostrar la pantalla al final del frame) (§6.2 → PAL).
14. **En `PAL(TBL, P)` con tabla lista, los colores 1..15 van en las posiciones 1..15 y el color 0 va al final**; para remapeos puntuales usar claves explícitas (§6.2 → PAL).
15. **Transparencia de sprites:** el color 0 es transparente por defecto; `PALT(8,TRUE)` hace transparente el rojo; `PALT()` vuelve al valor por defecto; `PALT(bitfield)` fija los 16 a la vez (§6.2 → PALT).
16. **`BTN` es estado mantenido; `BTNP` es pulsación nueva + repetición automática** a los 15 frames y luego cada 4 frames a 30 fps (el doble a 60 fps). El estado de `BTNP` se reinicia al inicio de `_UPDATE`/`_UPDATE60`; se puede ajustar con `POKE(0x5F5C, DELAY)` y `POKE(0x5F5D, DELAY)`, y `255` en el delay inicial desactiva la repetición (§6.4).
17. **Botones:** `B = 0..5` = izquierda, derecha, arriba, abajo, O, X; `PL = 0..7`; sin argumentos `BTN()` devuelve un bitfield con P0 en bits 0..5 y P1 en bits 8..13 (§6.4).
18. **`BTNP(B, [PL])`** declara `B` como obligatorio en la firma del manual (`BTN([B],[PL])` permite omitirlo); no confundir las firmas (§6.4).
19. **Teclado/mouse:** el modo devkit se activa con `POKE(0x5F2D, flags)` (`0x1` activar, `0x2` botones mouse → `btn(4)..btn(6)`, `0x4` pointer lock); el estado se lee con `STAT(30/31/32/33/34/36/38/39)`. La matriz de teclado `0x5f00..0x5f3d` y `mouse()` no están en el manual v0.2.7 (§6.13; §13).
20. **`ALL` vs `PAIRS`:** `ALL` itera arrays 1-based sin huecos en orden de inserción; `PAIRS` da clave/valor para cualquier tabla (incluidas claves string o índices 0) sin garantizar orden. `#`, `ADD`, `DEL`, `DELI`, `COUNT`, `FOREACH`, `ALL` no son fiables en tablas con huecos `nil` (§6.3).
21. **`FOREACH` empieza en `TBL[1]`**, no en `TBL[0]` (§5 Quirks).
22. **`DEL(TBL, VAL)` borra por valor; `DELI(TBL, [I])` borra por índice**; sin `I`, `DELI` quita y devuelve el último (§6.3).
23. **`MAP()` no dibuja el sprite 0** (lo trata como vacío) salvo `POKE(0x5F36, 0x8)`; `LAYERS` es un bitfield de flags (`0x5` = flags 0 y 2), no un número de capa (§6.6).
24. **`FGET(N)` devuelve el bitfield de todas las flags; `FGET(N,F)` consulta la flag `F` (`0..7`)**; `FSET(N, VAL)` fija el bitfield y `FSET(N,F,VAL)` una flag. Ejemplo: `FSET(2, 1|2|8)` y `FGET(2)` = 27 (§6.2 → FGET/FSET).
25. **`MGET`, `PGET`, `SGET` fuera de límites devuelven 0**; para personalizar el retorno: `POKE(0x5f36, 0x10)` y luego `0x5f5a` (MGET), `0x5f5B` (PGET), `0x5f59` (SGET) (§6.2; §6.6).
26. **`CLS([COL])` limpia y reinicia el clipping**, pero no la cámara, paleta ni `FILLP`; `RESET()` reinicia todo el estado de dibujo (`0x5f00..0x5f7f`) (§6.2; §6.1 → RESET).
27. **`FILLP` es un patrón 4×4 de 2 colores**, por defecto `0` (sólido), observado por `CIRC/CIRCFILL/RECT/RECTFILL/OVAL/OVALFILL/PSET/LINE`; para sprites (`SPR/SSPR/MAP/TLINE`) requiere el bit `0b0.010` y la paleta secundaria; el segundo color va en los bits altos del parámetro de color; `PAL()`/`RESET` y `FILLP(0)` restablecen (§6.2 → FILLP).
28. **`PRINT` añade nueva línea si no se da `X, Y`** (salvo terminador `\0`) y hace scroll por debajo de la línea 122 (salvo `POKE(0x5f36, 0x40)`); devuelve la X más a la derecha (útil para medir ancho). `\f` es set foreground color, no salto de página; los offsets usan `\-`, `\|`, `\+` y `\^j` (§6.2 → PRINT; §7.1).
29. **`LINE()` sin parámetros** hace que la siguiente llamada a `LINE(X1,Y1)` solo fije extremos sin dibujar; si no se dan `X1,Y1`, se usa el final de la última línea dibujada (§6.2 → LINE).
30. **Sprite sheet y mapa comparten memoria en su mitad inferior**; usar uno u otro si no se entiende el solapamiento (§5 Quirks; §2.3).
31. **`SFX`:** `CHANNEL=-1` (por defecto) elige un canal libre; `CHANNEL=-2` detiene el sonido indicado en cualquier canal; `N=-1` detiene el sonido en ese canal; `N=-2` libera el loop en ese canal; con `CHANNEL<0`, `N` actúa sobre todos los canales. El loop se define en el editor de SFX (Loop start/end), no con un “SFX negativo” aparte (§6.5; §2.4).
32. **`MUSIC`:** `N=-1` detiene; `FADE_LEN` en ms (por defecto 0); `CHANNEL_MASK` reserva canales para música, pero los SFX aún pueden sonar en ellos si se pide el canal explícitamente; `MUSIC(0, NIL, 7)` reserva canales 0..2 (§6.5 → MUSIC).
33. **4 canales, 64 SFX, 32 notas por SFX, 64 patrones de música** (patrones `0..63` en `MUSIC`) (§Specifications; §2.4; §2.5; §6.5).
34. **`STAT(1)` es CPU desde el último flip (`1.0 == 100%`)**, `STAT(0)` uso de memoria, `STAT(7)` framerate actual; `STAT(4)` portapapeles solo tras CTRL-V; `STAT(6)` parámetro de `RUN`/`LOAD`; `STAT(110)` frame-by-frame (§6.1; §6.13).
35. **`#INCLUDE` se resuelve al arrancar (no en runtime), no es recursivo**, y los archivos incluidos cuentan para tokens y tamaño; al guardar `.p8.png`/exportar se aplanan. Hay que guardar el cartucho antes de incluir archivos relativos (§5).
36. **Errores en coroutines no detienen el programa**: `CORESUME` devuelve `false, error_message`; el manual recomienda `ASSERT(CORESUME(C))` para verlos (§6.14).
37. **Operadores bit a bit:** funcionan igual que `BAND/BOR/...` pero son algo más rápidos y lanzan error de runtime con operandos no numéricos; las funciones usan `0` para esos operandos (§6.8).
38. **`@ADDR`, `%ADDR`, `$ADDR`** son atajos de lectura más rápidos para `PEEK`, `PEEK2`, `PEEK4`; no sirven para escribir (§6.7).
39. **`POKE(0x5F36, ...)`** es un byte de flags con varios bits documentados: `0x8` habilitar sprite 0 en `MAP`/`TLINE`, `0x10` habilitar valores de retorno personalizados fuera de límites, `0x40` desactivar scroll de `PRINT` (§6.2; §6.6).
40. **`0x5F34`:** `0x1` habilitar patrón de relleno en bits altos del color; `0x2` habilitar modo de inversión; la inversión de círculos/`RRECTFILL` requiere además bits `0x1800.0000` en `COL` (§6.2 → CIRC, RRECT, FILLP).
41. **`INFO()` es la forma de ver tokens, tamaño de código y tamaño comprimido**; el límite de tokens es de código, no de comentarios/espacios según las reglas de conteo (§6.1 → INFO; §2.1 → Code Limits).
42. **No se documentan en el manual v0.2.7:** `mouse()`, teclado por `0x5f00..0x5f3d`, `_btn`, `_G`, `IPAIRS`, multitouch, función de colisiones, RGB de la paleta. Ver §13 para las alternativas documentadas.
