# Godot 4 para 2D: digest técnico de los tutoriales oficiales

**Fuente primaria:** rama `master` de [`godotengine/godot-docs`](https://github.com/godotengine/godot-docs), consultada el **2026-12-25**. Es la documentación de Godot 4.x; puede incluir APIs añadidas después de 4.0. Los tutoriales están en `tutorials/` y la referencia de clases en `classes/` del mismo repositorio.

Convenciones de este digest:

- Las rutas citadas son relativas a la raíz del repositorio de documentación. Para leer un archivo en crudo: `https://raw.githubusercontent.com/godotengine/godot-docs/master/<ruta>`.
- Todo el código es **GDScript 4**. Los nodos de física 2D son `CharacterBody2D`, `StaticBody2D`, `RigidBody2D` y `Area2D`.
- Cuando una receta base es del tutorial y se amplía (por ejemplo, coyote time), se indica explícitamente qué parte es extensión con APIs documentadas.
- Los valores por defecto y firmas exactas se tomaron de `classes/class_*.rst`; el comportamiento y los pasos de editor, de `tutorials/*.rst`.

---

## 0. Mapa rápido de decisión

| Necesito… | Nodo / API principal | Dónde se explica |
|---|---|---|
| Personaje controlado por código que choque y deslice | `CharacterBody2D` + `move_and_slide()` | §2, §4 |
| Proyectil que rebote o se detenga al impactar | `CharacterBody2D` + `move_and_collide()` | §4 |
| Detectar solapamiento sin bloquear (monedas, hitboxes, triggers) | `Area2D` + señal `body_entered` | §4.7 |
| Escenario estático (paredes, suelo, plataformas) | `StaticBody2D` + `CollisionShape2D` | §4 |
| Caja con física simulada | `RigidBody2D` | §4.1 |
| Nivel grande por tiles con colisión | `TileMapLayer` + `TileSet` con Physics Layers | §4.9 |
| UI o capa que no se mueve con la cámara | `CanvasLayer` | §1.8 |
| Luces y sombras 2D | `CanvasModulate` + `PointLight2D`/`DirectionalLight2D` + `LightOccluder2D` | §5 |
| Efecto visual por píxel (flash, daño, post-proceso) | `ShaderMaterial` + shader `canvas_item` | §6 |
| Animación puntual por código (rebote, fade, pop) | `Tween` + `create_tween()` | §7 |
| Animación de sprites con keyframes | `AnimationPlayer` | §7.3 |
| Muchos objetos simples dibujados de una vez | `_draw()` + `queue_redraw()` | §8.5, §8.7 |
| Reutilizar balas/partículas sin instanciar y liberar cada vez | Object pool (patrón derivado) | §8.6 |

---

## 1. Modelo de proyecto, escena y ciclo de vida

### 1.1 Escenas, nodos y árbol

Una escena es un árbol de nodos guardado como `PackedScene` (`.tscn`). Un nodo solo procesa, dibuja y recibe input cuando está dentro del *SceneTree*. Al ejecutar el juego, el nodo raíz de la escena principal se añade al `root` (un `Window`/`Viewport`).

- Crear una instancia en código: `PackedScene.instantiate()`; añadirla con `Node.add_child()`.
- Cambiar de escena principal: `get_tree().change_scene_to_file("res://...")` o `change_scene_to_packed()`.
- Precargar una escena fija con `preload()` es lo habitual en los tutoriales; `load()` queda para rutas dinámicas.

```gdscript
extends Node2D

const BULLET_SCENE: PackedScene = preload("res://bullet.tscn")

@export var bullet_scene: PackedScene

func shoot(at: Vector2, direction: float) -> void:
    var bullet := bullet_scene.instantiate()
    add_child(bullet)                 # aquí entra al árbol y se ejecuta su _ready()
    bullet.global_position = at
    bullet.rotation = direction
```

> **Fuente:** `tutorials/scripting/scene_tree.rst` (“Becoming active by entering the Scene Tree”, “Changing the current scene”); `tutorials/scripting/nodes_and_scene_instances.rst`; `classes/class_packedscene.rst` (`instantiate()`); `classes/class_node.rst` (`add_child()`).

### 1.2 Callbacks de ciclo de vida y procesamiento

| Callback | Cuándo se llama | Uso típico |
|---|---|---|
| `_enter_tree()` | Al entrar en el árbol, en orden **pre-order** (padre antes que hijos) | Registrar en grupos o inicializar referencias de árbol |
| `_ready()` | Una sola vez, cuando el nodo y todos sus hijos están listos; **post-order** (hijos antes que padre) | Obtener nodos hijos, conectar señales, iniciar estado |
| `_process(delta)` | Cada frame renderizado; frecuencia variable | Animaciones visuales, UI, lógica no física |
| `_physics_process(delta)` | Antes de cada paso de física; intervalo fijo (60 Hz por defecto) | Mover cuerpos, gravedad, salto, colisiones |
| `_input(event)` | Para cada evento, antes de la GUI; recorre el árbol en orden inverso de profundidad | Input global temprano, gestos |
| `_unhandled_input(event)` | Después de la GUI, si nadie consumió el evento | Input de gameplay (disparar, pausa, interactuar) |
| `_draw()` | Cuando el `CanvasItem` se dibuja por primera vez o tras `queue_redraw()` | Dibujo personalizado |
| `_exit_tree()` | Al salir del árbol; orden inverso al de entrada | Limpiar referencias externas |

Reglas prácticas:

- **`_ready()` de un padre ocurre después del de sus hijos.** Si un hijo necesita datos del padre en `_ready()`, no están listos todavía; usa `call_deferred()` o espera un frame.
- **`_process()` se ejecuta en orden de árbol (top-down)**; los nodos con `process_priority` menor se llaman antes.
- **`_process()` no está sincronizado con la física**; en juegos de un solo hilo suele ejecutarse después del paso de física.
- Los físicos usan un paso fijo. El valor por defecto de `physics/common/physics_ticks_per_second` es `60`; `physics/2d/default_gravity` es `980.0` px/s².
- `delta` es el tiempo en segundos desde la llamada anterior. Multiplica por `delta` toda velocidad expresada “por segundo” en `_process()` o en lógica no física.

```gdscript
extends CharacterBody2D

func _ready() -> void:
    pass

func _process(delta: float) -> void:
    pass  # frecuencia variable; usar delta si se mueve algo visualmente

func _physics_process(delta: float) -> void:
    pass  # paso fijo; aquí va move_and_slide() y la gravedad
```

> **Fuente:** `tutorials/scripting/scene_tree.rst` (“Tree order”, “Becoming active by entering the Scene Tree”); `tutorials/scripting/idle_and_physics_processing.rst`; `tutorials/physics/physics_introduction.rst` (“Physics process callback”); `classes/class_projectsettings.rst` (`physics/common/physics_ticks_per_second`, `physics/2d/default_gravity`).

### 1.3 `@onready`, `$`, nodos únicos de escena y `get_node()`

`@onready` retrasa la inicialización de un miembro hasta justo antes de `_ready()`. Es la forma recomendada de cachear nodos hijos:

```gdscript
extends CharacterBody2D

@onready var sprite: Sprite2D = $Sprite2D
@onready var hitbox: Area2D = $Hitbox
# También: @onready var sprite := get_node("Sprite2D")

func _ready() -> void:
    hitbox.body_entered.connect(_on_hitbox_body_entered)

func _on_hitbox_body_entered(body: Node2D) -> void:
    pass
```

- `$Ruta` es azúcar sintáctico de `get_node("Ruta")`.
- Un **nodo único de escena** se marca con `%Nombre` y se accede como `%Nombre` o `get_node("%Nombre")`. Solo funciona desde dentro de la **misma escena**: un nodo de una subescena instanciada no puede resolver el `%` de la escena padre.
- Evita `get_node()` dentro de bucles y de `_process()`/`_physics_process()`: guarda la referencia en `@onready` o asígnala en `_ready()`.
- `get_node_or_null()` es útil cuando el nodo puede no existir; devuelve `null` en vez de abortar.

> **Fuente:** `tutorials/scripting/gdscript/gdscript_basics.rst` (“`@onready` annotation”); `tutorials/scripting/nodes_and_scene_instances.rst`; `tutorials/scripting/scene_unique_nodes.rst` (“Same-scene limitation”); `classes/class_node.rst`.

### 1.4 Señales

Una señal es un mensaje que un objeto emite y otros conectan a un método (`Callable`). En Godot 4 se declara con `signal`, se emite con `.emit(...)` y se conecta con `.connect(...)`.

```gdscript
# character.gd
extends CharacterBody2D

signal health_changed(old_value: int, new_value: int)

var health: int = 100

func take_damage(amount: int) -> void:
    var old_health := health
    health = maxi(health - amount, 0)
    health_changed.emit(old_health, health)
```

```gdscript
# game.gd
extends Node

@onready var character: CharacterBody2D = $Character
@onready var lifebar: Control = $UI/Lifebar

func _ready() -> void:
    character.health_changed.connect(_on_character_health_changed)

func _on_character_health_changed(old_value: int, new_value: int) -> void:
    lifebar.set_health(new_value)
```

- Conectar desde el editor también es válido; el código anterior muestra la conexión programática.
- La señal desacopla al emisor del receptor. En el ejemplo de balas de `instancing_with_signals.rst`, el jugador emite `shoot` y la escena principal crea la bala, para que la bala no quede como hija del jugador.
- `Callable.bind()` permite añadir argumentos extra a la conexión.
- Si la señal va a cruzar escenas o necesitas que un nodo no conozca a su padre, prefiere señal + conexión en el ancestro común.

> **Fuente:** `tutorials/scripting/gdscript/gdscript_basics.rst` (“Signals”); `tutorials/scripting/instancing_with_signals.rst`; `classes/class_signal.rst` (referencia de `Signal.connect()`/`emit()`).

### 1.5 Grupos

Los grupos funcionan como etiquetas: un nodo puede pertenecer a varios. Se gestionan en el dock **Groups** o por código.

```gdscript
# player.gd
func _ready() -> void:
    add_to_group("player")

# enemy.gd
func _ready() -> void:
    add_to_group("guards")

# desde cualquier nodo
func _on_player_spotted() -> void:
    get_tree().call_group("guards", "enter_alert_mode")

func get_all_guards() -> Array[Node]:
    return get_tree().get_nodes_in_group("guards")
```

- `call_group()` invoca un método por nombre en todos los nodos del grupo.
- `get_nodes_in_group()` devuelve la lista; no la guardes si los nodos se liberan con frecuencia.
- `is_in_group("player")` sirve para filtrar en señales de colisión (por ejemplo, `body_entered`).
- El tutorial recomienda `snake_case` para nombres de grupos.

> **Fuente:** `tutorials/scripting/groups.rst`; `classes/class_node.rst` (`add_to_group()`, `is_in_group()`); `classes/class_scenetree.rst` (`call_group()`, `get_nodes_in_group()`).

### 1.6 Autoloads (singletons)

Un autoload es una escena o script que se carga siempre y se añade bajo `/root` antes que la escena principal. Se registra en **Project Settings > Globals > Autoload** con un nombre; si la columna **Enable** está marcada, se accede directamente por ese nombre.

```gdscript
# game_state.gd  → autoload con nombre "GameState"
extends Node

var score: int = 0
var lives: int = 3

func add_score(points: int) -> void:
    score += points
```

```gdscript
# desde cualquier script
func _on_coin_collected() -> void:
    GameState.add_score(10)
```

- Los autoloads se cargan antes que cualquier escena; su orden es el de la lista en Project Settings.
- Los cambios en runtime no se guardan en `project.godot`; si el juego permite reasignar teclas, guarda esa configuración aparte (por ejemplo en `user://`).
- No liberes un autoload con `queue_free()` en runtime.
- Para cambio de escena personalizado, el tutorial difiere el cambio con `call_deferred()` para no borrar la escena mientras su código sigue ejecutándose.

> **Fuente:** `tutorials/scripting/singletons_autoload.rst` (“Autoload”, “Custom scene switcher”); `tutorials/inputs/inputevent.rst` (“InputMap”: los cambios de InputMap no se guardan); `tutorials/scripting/scene_tree.rst`.

### 1.7 GDScript 4: tipado estático frente a dinámico

GDScript permite ambos estilos en el mismo proyecto. El tutorial recomienda **elegir uno y ser consistente**. El tipado estático detecta más errores antes de ejecutar, mejora autocompletado y documentación.

```gdscript
# Estilo dinámico
extends Node

var speed = 300
var target = null

func _ready():
    target = get_node("Target")

func _process(delta):
    pass
```

```gdscript
# Estilo estático
extends Node

var speed: float = 300.0
var target: Node2D = null

func _ready() -> void:
    target = $Target

func _process(delta: float) -> void:
    pass
```

- `var x: int = 0` fija el tipo; `var x := 0` infiere el tipo.
- `func f(a: float, b: float = 0.0) -> float:` declara parámetros y retorno.
- `Array[int]`, `Dictionary[String, int]` tipan colecciones.
- Para bajar de un tipo base a uno concreto, `var player := body as PlayerController`; si el objeto no es de ese tipo, `as` devuelve `null`. Comprueba `if player == null: return`.
- En señales y callbacks, tipar el parámetro ayuda a detectar errores (por ejemplo, `body_entered` entrega un `Node2D`).
- `const` infiere el tipo automáticamente; para arrays tipados puedes escribir `const A: Array[int] = [1, 2, 3]`.

> **Fuente:** `tutorials/scripting/gdscript/static_typing.rst` (“A brief look at static typing”, “How to use static typing”, “Specify the return type of a function”, “Type casting”, “Typed or dynamic: stick to one style”); `tutorials/scripting/gdscript/gdscript_basics.rst` (“Annotations”).

### 1.8 `CanvasLayer` y transformaciones 2D

Todo nodo 2D (`Node2D`, `Control`, luces, sprites) deriva de `CanvasItem`. Los nodos se dibujan en el canvas de su capa (por defecto, capa 0). `Camera2D` funciona cambiando el `canvas_transform` del viewport; por eso una `CanvasLayer` con su propio transform queda fija en pantalla y no le afectan cámara ni `CanvasModulate`.

- `CanvasLayer.layer` es un entero (por defecto `1`); un número mayor se dibuja **encima** de uno menor, independientemente del orden en el árbol.
- Usos típicos: UI en `CanvasLayer.layer = 10`; fondo/parallax en `layer = -1` o con `Parallax2D`.
- El orden de nodos del panel Scene sí importa dentro de una misma capa: el nodo **más arriba** se dibuja **detrás** del que está más abajo. Además existe `CanvasItem.z_index` para forzar orden.
- `position` es local al padre; `global_position` es mundial. La transformación del padre afecta a los hijos.
- `Node2D.to_local(global_point)` y `to_global(local_point)` convierten coordenadas. `get_global_transform()` devuelve la transformación local→mundo.
- En general trabaja en coordenadas de canvas/mundo y deja que el viewport escale; evita calcular posiciones de pantalla salvo que sea imprescindible.
- Para parallax, el tutorial recomienda **`Parallax2D`** antes que `ParallaxLayer`/`ParallaxBackground`; `scroll_scale` multiplica la velocidad de scroll respecto a la cámara (0.5 = más lejos; 2.0 = más cerca) y `repeat_size` repite la textura al hacer scroll.

```gdscript
extends Node2D

func _ready() -> void:
    var world_pos: Vector2 = global_position + Vector2(100, 0)
    var local_pos: Vector2 = to_local(world_pos)
    global_position = to_global(local_pos)
```

> **Fuente:** `tutorials/2d/canvas_layers.rst`; `tutorials/2d/2d_transforms.rst` (“Canvas transform”, “Transform functions”); `tutorials/2d/2d_parallax.rst` (“Scroll scale”); `classes/class_canvaslayer.rst` (`layer`); `classes/class_node2d.rst` (`to_local()`, `to_global()`).

### 1.9 Matrices y `Transform2D` (lo esencial)

Un `Transform2D` es una matriz 2D con tres vectores: `x` e `y` (los ejes de la base, que codifican rotación/escala/cizalladura) y `origin` (traslación). La identidad no tiene rotación, escala ni traslación.

```gdscript
# Base y traslación: x = (2, 0), y = (0, 1), origin = (100, 200).
var parent_t := Transform2D(Vector2(2, 0), Vector2(0, 1), Vector2(100, 200))
var child_t := Transform2D(Vector2(0.5, 0), Vector2(0, 0.5), Vector2(100, 100))

# El hijo hereda la transformación del padre: hijo_mundo = padre * hijo.
var child_world := parent_t * child_t

# Un punto local del padre, llevado a su espacio padre/mundo.
var p := parent_t * Vector2(10, 0)
# Volver atrás con la inversa afín.
var p_local := parent_t.affine_inverse() * p
```

- La multiplicación de transforms se compone en el orden `padre * hijo` (el hijo se aplica primero, luego el padre). Un hijo siempre es relativo al padre.
- `transform * vector` lleva un punto local al espacio del padre/mundo; `transform.affine_inverse() * vector` hace lo inverso. En nodos suele ser más cómodo `to_global()`/`to_local()` o `get_global_transform()`.
- `translated_local(offset)` traslada relativo a la orientación actual del objeto; `translated(offset)` traslada relativo al marco padre/global. De forma análoga existen `rotated()`/`rotated_local()` y `scaled()`/`scaled_local()`.
- En el movimiento “Asteroids” del tutorial, `transform.x` es el vector unitario que apunta hacia delante en el espacio local del cuerpo; de ahí `transform.x * input * speed`.
- Las transformaciones de los padres afectan a los hijos; no escales el padre de una forma de colisión si puedes evitarlo.

> **Fuente:** `tutorials/math/matrices_and_transforms.rst` (“Basis of the transformation matrix”, “Putting it all together”, “Converting positions between transforms”, “Moving an object relative to itself”, “Applying transforms onto transforms”, “Inverting a transformation matrix”); `classes/class_transform2d.rst` (`x`, `y`, `origin`, `affine_inverse()`, `translated()`, `translated_local()`, `rotated()`, `scaled()`); `tutorials/2d/2d_movement.rst` (“Rotation + movement”).

---

## 2. Movimiento 2D

### 2.1 Reglas que valen para todas las recetas

- Usa `CharacterBody2D` para personajes controlados por código. No lo mueve el motor: tú calculas la velocidad y llamas a `move_and_slide()` o `move_and_collide()`.
- No asignes `position` directamente al cuerpo para desplazarlo: usar `position += ...` atraviesa paredes porque no consulta colisiones. El tutorial lo desaconseja explícitamente.
- Haz el movimiento en `_physics_process(delta)`, no en `_process(delta)`.
- `velocity` está en **píxeles por segundo**. `move_and_slide()` usa `velocity` y el paso de física automáticamente; **no** multiplica tú `velocity` por `delta`.
- Para plataformas, el nodo necesita un `CollisionShape2D` hijo con una forma asignada. En los ejemplos: `CharacterBody2D` → `Sprite2D` + `CollisionShape2D`.
- La gravedad del proyecto se consulta con `get_gravity()` (heredado de `PhysicsBody2D`), que devuelve un `Vector2` e incluye overrides de `Area2D`. Por defecto, `Vector2(0, 980)`.
- Y crece hacia **abajo**; hacia arriba es negativo. En el ejemplo de plataformas, `jump_speed` es negativo.
- `rotation` está en radianes; `rotation_degrees` en grados. `look_at(punto)` orienta el eje local **+X** hacia el punto; por eso el tutorial usa `transform.x` como dirección frontal.

> **Fuente:** `tutorials/2d/2d_movement.rst` (“Setup”, “Rotation + movement”, “Rotation + movement (mouse)”); `tutorials/physics/using_character_body_2d.rst` (“Movement and collision”, “Platformer movement”); `classes/class_physicsbody2d.rst` (`get_gravity()`); `classes/class_node2d.rst` (`rotation`, `rotation_degrees`, `look_at()`).

### 2.2 Receta 1 — Movimiento en 8 direcciones

**Escena:** `CharacterBody2D` (script) con hijos `Sprite2D` y `CollisionShape2D` (con `RectangleShape2D` o `CircleShape2D` ajustada al sprite).

**Input Map:** acciones `left`, `right`, `up`, `down` (por ejemplo A/←, D/→, W/↑, S/↓). Se pueden crear a mano en Project Settings > Input Map o por código con la Receta 5.

```gdscript
extends CharacterBody2D

@export var speed: float = 400.0

func _physics_process(_delta: float) -> void:
    var input_direction := Input.get_vector("left", "right", "up", "down")
    velocity = input_direction * speed
    move_and_slide()
```

- `Input.get_vector()` devuelve un vector con longitud limitada a `1.0` y deadzone circular; por eso la diagonal no es más rápida.
- No hace falta normalizar el resultado.
- `move_and_slide()` no recibe argumentos y desliza por paredes/suelo; modifica `velocity` tras la colisión.

> **Fuente:** `tutorials/2d/2d_movement.rst` (“Setup”, “8-way movement”); `classes/class_input.rst` (`get_vector()`); `classes/class_characterbody2d.rst` (`move_and_slide()`).

### 2.3 Receta 2 — Plataformas con salto, gravedad y coyote time

La base mínima del tutorial (sin coyote time ni buffer) es:

```gdscript
extends CharacterBody2D

var speed: float = 300.0
var jump_speed: float = -400.0

func _physics_process(delta: float) -> void:
    # Añade la gravedad del proyecto (o de un Area2D que la sobrescriba).
    velocity += get_gravity() * delta

    # Salto: solo si está en el suelo.
    if Input.is_action_just_pressed("jump") and is_on_floor():
        velocity.y = jump_speed

    # Dirección horizontal.
    var direction := Input.get_axis("left", "right")
    velocity.x = direction * speed

    move_and_slide()
```

La siguiente versión añade **coyote time** (margen para saltar justo después de salir de una plataforma) y **jump buffer** (recordar un salto pulsado poco antes de aterrizar). Es una extensión propia sobre la base anterior, usando `is_on_floor()` y `_physics_process()` documentados.

```gdscript
extends CharacterBody2D

@export var speed: float = 300.0
@export var jump_speed: float = -400.0
@export var coyote_time: float = 0.10
@export var jump_buffer_time: float = 0.10

var _coyote_left: float = 0.0
var _jump_buffer_left: float = 0.0

func _physics_process(delta: float) -> void:
    # 1. Gravedad (respeta overrides de Area2D).
    velocity += get_gravity() * delta

    # 2. Coyote time: se recarga mientras toca suelo.
    if is_on_floor():
        _coyote_left = coyote_time
    else:
        _coyote_left = maxf(_coyote_left - delta, 0.0)

    # 3. Jump buffer: recuerda una pulsación reciente.
    if Input.is_action_just_pressed("jump"):
        _jump_buffer_left = jump_buffer_time
    else:
        _jump_buffer_left = maxf(_jump_buffer_left - delta, 0.0)

    # 4. Salto si hay coyote y buffer disponibles.
    if _jump_buffer_left > 0.0 and _coyote_left > 0.0:
        velocity.y = jump_speed
        _jump_buffer_left = 0.0
        _coyote_left = 0.0

    # 5. Salto variable: soltar antes corta el ascenso.
    if Input.is_action_just_released("jump") and velocity.y < 0.0:
        velocity.y *= 0.5

    # 6. Movimiento horizontal y resolución de colisiones.
    velocity.x = Input.get_axis("left", "right") * speed
    move_and_slide()
```

**Escena y física necesarias:**

- `CharacterBody2D` con `CollisionShape2D` (por ejemplo `RectangleShape2D` o `CapsuleShape2D`) y `Sprite2D`.
- El suelo/plataformas: `StaticBody2D` + `CollisionShape2D` (o `TileMapLayer` con colisión).
- `motion_mode` debe ser `MOTION_MODE_GROUNDED` (valor por defecto `0`) y `up_direction` `Vector2(0, -1)` (por defecto). Así `is_on_floor()` reconoce el suelo.
- `floor_max_angle` por defecto es `0.785398` rad (45°); `floor_stop_on_slope` es `true`; `floor_snap_length` es `1.0`.
- Acciones: `left`, `right`, `jump`.

> **Fuente:** `tutorials/physics/using_character_body_2d.rst` (“Platformer movement”); `tutorials/physics/kinematic_character_2d.rst` (“Physics process”); `tutorials/2d/2d_movement.rst` (“Setup”); `classes/class_characterbody2d.rst` (`motion_mode`, `up_direction`, `floor_max_angle`, `floor_stop_on_slope`, `floor_snap_length`, `is_on_floor()`); `classes/class_physicsbody2d.rst` (`get_gravity()`).

### 2.4 Receta 3 — Top-down con aceleración y fricción

Para un juego cenital usa `motion_mode = MOTION_MODE_FLOATING`: todas las colisiones se tratan como paredes y no hay concepto de suelo/techo.

**Variante A: `move_toward` (aceleración y frenado lineales, fáciles de ajustar).**

```gdscript
extends CharacterBody2D

@export var max_speed: float = 260.0
@export var acceleration: float = 1800.0   # px/s²
@export var friction: float = 2200.0       # px/s²

func _ready() -> void:
    motion_mode = CharacterBody2D.MOTION_MODE_FLOATING

func _physics_process(delta: float) -> void:
    var input_dir := Input.get_vector("left", "right", "up", "down")
    var target_velocity := input_dir * max_speed

    if input_dir != Vector2.ZERO:
        velocity = velocity.move_toward(target_velocity, acceleration * delta)
    else:
        velocity = velocity.move_toward(Vector2.ZERO, friction * delta)

    move_and_slide()
```

**Variante B: `lerp` con peso exponencial (arranque y frenado suaves, independiente del framerate).**

```gdscript
extends CharacterBody2D

@export var max_speed: float = 260.0
@export var response: float = 10.0   # mayor = responde más rápido

func _ready() -> void:
    motion_mode = CharacterBody2D.MOTION_MODE_FLOATING

func _physics_process(delta: float) -> void:
    var input_dir := Input.get_vector("left", "right", "up", "down")
    var weight := 1.0 - exp(-response * delta)
    velocity = velocity.lerp(input_dir * max_speed, weight)
    move_and_slide()
```

- `Vector2.move_toward(to, delta)` mueve el vector una cantidad fija sin pasarse del destino. Sirve para aceleración/frenado con respuesta lineal.
- `1.0 - exp(-k * delta)` convierte una constante de suavizado `k` en un peso de interpolación estable al cambiar el framerate. En `_process()` úsalo siempre que quieras suavizar con `lerp()`.
- `Input.get_vector()` ya limita la longitud a 1, así que la velocidad máxima se respeta también en diagonal.
- Si quieres un desplazamiento con tope de longitud para cualquier vector (no solo input), usa `vec.limit_length(max_length)`.

> **Fuente:** `tutorials/math/interpolation.rst` (“Smoothing motion”); `classes/class_vector2.rst` (`move_toward()`, `limit_length()`, `lerp()`); `classes/class_characterbody2d.rst` (`motion_mode`, `MOTION_MODE_FLOATING`); `classes/class_input.rst` (`get_vector()`). La combinación concreta top-down es una receta derivada, no un listado literal del tutorial.

### 2.5 Receta 4 — Cámara 2D que sigue con suavizado y límites

**Opción simple:** haz `Camera2D` hija del jugador. Hereda su transformación y lo sigue automáticamente. En el Inspector activa **Position Smoothing** (`position_smoothing_enabled = true`, `position_smoothing_speed` por defecto `5.0`), ajusta `zoom` (por defecto `Vector2(1, 1)`) y los límites `limit_left`, `limit_top`, `limit_right`, `limit_bottom`. `limit_enabled` está activo por defecto.

**Opción con cámara independiente** (útil si la cámara no debe heredar rotación/escala del jugador):

```gdscript
extends Camera2D

@export var target: Node2D
@export var smoothing_speed: float = 8.0

@export var limit_left_px: int = 0
@export var limit_top_px: int = 0
@export var limit_right_px: int = 4096
@export var limit_bottom_px: int = 2048

func _ready() -> void:
    position_smoothing_enabled = true
    position_smoothing_speed = smoothing_speed
    limit_enabled = true
    limit_left = limit_left_px
    limit_top = limit_top_px
    limit_right = limit_right_px
    limit_bottom = limit_bottom_px
    process_callback = Camera2D.CAMERA2D_PROCESS_PHYSICS

    make_current()
    if is_instance_valid(target):
        global_position = target.global_position
        reset_smoothing()

func _physics_process(_delta: float) -> void:
    if is_instance_valid(target):
        global_position = target.global_position
```

**Escena:** `Camera2D` como hermana del jugador (o hija de un nodo común) y `target` asignado al `CharacterBody2D` del jugador en el Inspector. El script de la cámara debe ejecutarse después del de movimiento; si colocas la cámara debajo del jugador en el árbol, se procesa después.

Notas:

- `make_current()` convierte esta cámara en la activa; requiere `enabled = true` (valor por defecto).
- `reset_smoothing()` coloca la cámara inmediatamente en su destino actual; úsalo al teletransportar al jugador para evitar un paneo largo.
- `process_callback` puede ser `CAMERA2D_PROCESS_IDLE` (`1`, por defecto) o `CAMERA2D_PROCESS_PHYSICS` (`0`). Ajusta `_physics_process` con `CAMERA2D_PROCESS_PHYSICS`.
- `limit_*` funciona en píxeles del mundo; `offset` puede empujar la vista más allá del límite.
- `drag_horizontal_enabled`/`drag_vertical_enabled` y sus márgenes permiten una zona muerta de seguimiento (la cámara no persigue hasta que el jugador se acerca al borde de la pantalla).

> **Fuente:** `classes/class_camera2d.rst` (`position_smoothing_enabled`, `position_smoothing_speed`, `limit_*`, `limit_enabled`, `zoom`, `offset`, `make_current()`, `reset_smoothing()`, `process_callback`, `CAMERA2D_PROCESS_PHYSICS`, `drag_*`); `tutorials/2d/canvas_layers.rst` (Camera2D cambia `canvas_transform`). Escena/script de seguimiento: patrón derivado con API documentada.

### 2.6 `delta`, independencia del framerate y límites

- **Velocidad constante:** `position += direction * speed * delta`.
- **Movimiento hasta un destino sin pasarse:** `position = position.move_toward(target, speed * delta)`.
- **Suavizado exponencial (recomendado en `_process`):**
  ```gdscript
  var weight := 1.0 - exp(-k * delta)
  value = value.lerp(target, weight)
  ```
  El peso `delta * k` que aparece en el tutorial para `_physics_process()` es aceptable porque el paso es fijo, pero en `_process()` es dependiente del framerate; la fórmula con `exp()` no lo es.
- **Escalares:** `clampf(valor, min, max)`, `clamp(valor, min, max)` (genérico), `move_toward(from, to, delta)`.
- **Vectores:** `vec.clamp(min_vec, max_vec)`, `vec.limit_length(max_len)`.
- **Rotación:** `lerp_angle(desde, hasta, peso)` interpola entre dos ángulos por el camino más corto.
- **`_process` vs `_physics_process`:** si el movimiento depende de colisiones, va en `_physics_process`; si es puramente visual (parallax, UI, cámara hija), `_process` está bien. No mezcles ambos para el mismo cuerpo.

> **Fuente:** `tutorials/scripting/idle_and_physics_processing.rst`; `tutorials/math/interpolation.rst` (“Smoothing motion”, nota sobre dependencia del framerate); `tutorials/math/vector_math.rst` (“Movement”); `classes/class_vector2.rst` (`limit_length()`, `move_toward()`, `lerp()`); `classes/class_globalscope.rst` (`clampf()`, `move_toward()`, `lerp_angle()`, `exp()`).

---

## 3. Input

### 3.1 Eventos frente a polling

- **Polling:** consultas el estado actual con el singleton `Input` (`Input.is_action_pressed()`, `Input.get_vector()`, etc.). Úsalo para acciones mantenidas: moverte, apuntar, acelerar.
- **Eventos:** recibes un `InputEvent` en `_input()` o `_unhandled_input()`. Úsalo para acciones puntuales: saltar, disparar, abrir pausa, interactuar.

```gdscript
func _unhandled_input(event: InputEvent) -> void:
    if event.is_action_pressed("jump"):
        jump()

func _physics_process(delta: float) -> void:
    if Input.is_action_pressed("move_right"):
        position.x += speed * delta
```

> **Fuente:** `tutorials/inputs/input_examples.rst` (“Events versus polling”); `tutorials/inputs/inputevent.rst`.

### 3.2 Orden de propagación de un `InputEvent`

El tutorial de `InputEvent` describe este orden para el viewport raíz:

1. Si el viewport gestiona ventanas embebidas, primero intenta usarlo como window manager.
2. Si hay una ventana embebida enfocada, el evento va a esa ventana; si no, a los nodos del viewport actual.
3. `Node._input()` en los nodos que lo implementen. Si se consume con `get_viewport().set_input_as_handled()`, no sigue. Es el sitio para filtrar antes de la GUI.
4. GUI: el `Control` bajo el evento recibe `_gui_input()` y la señal `gui_input`; puede consumir con `accept_event()`. `mouse_filter` decide si recibe eventos de ratón.
5. `Node._shortcut_input()` para `InputEventKey`, `InputEventShortcut` y `InputEventJoypadButton`.
6. `Node._unhandled_key_input()` para eventos de teclado.
7. `Node._unhandled_input()` para el resto del gameplay.
8. Object picking (si está activado), que puede llamar a `CollisionObject2D._input_event()` en 2D.

Consecuencias:

- Para gameplay usa `_unhandled_input()`: así un botón o menú puede interceptar el evento antes.
- Para menús/controles usa `_gui_input()` o conecta las señales del `Control`.
- El recorrido entre nodos es en sentido inverso al orden del árbol (empieza por el nodo más profundo y termina en la raíz), salvo para `_gui_input()`.
- El tutorial recomienda `_input()` para un filtro temprano, no para lógica de juego normal.

> **Fuente:** `tutorials/inputs/inputevent.rst` (“How does it work?”, “Anatomy of an InputEvent”, “Input actions”).

### 3.3 InputMap y mapa de acciones

`InputMap` asocia nombres de acción a uno o varios eventos (teclas, botones de ratón, ejes/ botones de mando). Se edita en **Project Settings > InputMap**.

- Usa acciones en lugar de comparar códigos de tecla en el código: permite reasignar, usar mando y cambiar de plataforma sin tocar la lógica.
- Convención recomendada: `snake_case` (`move_left`, `jump`, `shoot`).
- Godot incluye acciones integradas para UI: `ui_left`, `ui_right`, `ui_up`, `ui_down`, `ui_accept`, `ui_cancel`, `ui_select`, `ui_focus_next`, `ui_focus_prev`, etc. En el diálogo InputMap activa **Show Built-in Actions** para verlas.
- Para input de UI, los `Control` reaccionan a estas acciones integradas; usa `ui_accept`/`ui_cancel` para confirmar/cancelar y `ui_left`/`ui_right`/`ui_up`/`ui_down` para navegación.
- En `_input()`/`_unhandled_input()` se consulta el evento con `event.is_action_pressed("jump")`; en `_physics_process()`/`_process()` se consulta el estado con el singleton.

| API | Firma / valor por defecto | Devuelve |
|---|---|---|
| `Input.is_action_pressed(action, exact_match = false)` | `StringName`, `bool` | `true` mientras la acción está mantenida |
| `Input.is_action_just_pressed(action, exact_match = false)` | `StringName`, `bool` | `true` solo en el frame/tick en que empezó a pulsarse |
| `Input.is_action_just_released(action, exact_match = false)` | `StringName`, `bool` | `true` solo en el frame/tick en que se soltó |
| `Input.get_axis(negative_action, positive_action)` | dos `StringName` | `float` en `[-1, 1]` |
| `Input.get_vector(neg_x, pos_x, neg_y, pos_y, deadzone = -1.0)` | cuatro `StringName`, `float` | `Vector2` de longitud ≤ 1, con deadzone circular |
| `Input.is_action_pressed("ui_right")` | ejemplo del tutorial | `true` si se mantiene la acción integrada |

- `get_vector()` calcula la deadzone automáticamente como promedio de las deadzones de las acciones si se deja `-1.0`; puedes pasar un valor entre `0.0` y `1.0`.
- `is_action_just_pressed()` devuelve `true` también si la acción se pulsó y soltó entre dos consultas; no implica que siga pulsada.
- Durante el manejo de eventos (`_input()`), usa `event.is_action_pressed()` en lugar de `Input.is_action_just_pressed()` para consultar el evento actual.

> **Fuente:** `tutorials/inputs/input_examples.rst` (“InputMap”, “Capturing actions”); `tutorials/inputs/inputevent.rst` (“Input actions”, “InputMap”); `tutorials/ui/gui_navigation.rst`; `classes/class_input.rst` (`get_vector()`, `get_axis()`, `is_action_pressed()`, `is_action_just_pressed()`); `classes/class_inputmap.rst`; `classes/class_projectsettings.rst` (`input/ui_accept`, `input/ui_cancel`, `input/ui_left`, `input/ui_right`, `input/ui_up`, `input/ui_down`, `input/ui_select`).

### 3.4 Receta 5 — Definir acciones por código con `InputMap`

`InputMap.add_action(action, deadzone = 0.2)` crea una acción vacía; `InputMap.action_add_event(action, event)` le añade un evento. Los eventos de teclado para un mapa deben configurar **solo uno** de `keycode`, `physical_keycode` o `unicode`; usar `physical_keycode` hace el mapa independiente de la distribución del teclado.

```gdscript
# input_setup.gd — asígnalo como Autoload para que exista antes de las escenas.
extends Node

const KEYMAP := {
    "left":  [KEY_A, KEY_LEFT],
    "right": [KEY_D, KEY_RIGHT],
    "up":    [KEY_W, KEY_UP],
    "down":  [KEY_S, KEY_DOWN],
    "jump":  [KEY_SPACE],
}

func _ready() -> void:
    for action in KEYMAP:
        if not InputMap.has_action(action):
            InputMap.add_action(action, 0.2)
        InputMap.action_erase_events(action)
        for keycode in KEYMAP[action]:
            var ev := InputEventKey.new()
            ev.physical_keycode = keycode
            InputMap.action_add_event(action, ev)
```

- `InputMap.action_erase_events(action)` borra eventos anteriores de esa acción; útil para fijar los valores por defecto al arrancar.
- `InputMap.has_action()` evita el error de añadir una acción existente (o puedes llamar a `InputMap.erase_action()` antes).
- Los cambios de `InputMap` en runtime **no se guardan** en `project.godot`; si haces un menú de controles, guarda la configuración con `ConfigFile` o similar.
- Para mapear un botón de ratón, crea un `InputEventMouseButton` y asigna `button_index = MOUSE_BUTTON_LEFT`; para un mando, `InputEventJoypadButton`/`InputEventJoypadMotion`.

> **Fuente:** `classes/class_inputmap.rst` (`add_action(action, deadzone = 0.2)`, `action_add_event()`, `action_erase_events()`, `has_action()`); `classes/class_inputeventkey.rst` (nota sobre `keycode`/`physical_keycode`/`unicode`); `tutorials/inputs/inputevent.rst` (“InputMap”); `classes/class_projectsettings.rst` (persistencia del proyecto).

### 3.5 Input táctil

`InputEventScreenTouch` representa pulsar/soltar un dedo y `InputEventScreenDrag` el arrastre. Ambos tienen `index` (identificador del dedo, para multitouch) y `position`; el drag añade `relative`, `velocity`, etc.

```gdscript
extends Node

var _touches: Dictionary = {}

func _input(event: InputEvent) -> void:
    if event is InputEventScreenTouch:
        if event.pressed:
            _touches[event.index] = event.position
        else:
            _touches.erase(event.index)
    elif event is InputEventScreenDrag:
        _touches[event.index] = event.position
```

- `InputEventScreenTouch.pressed` y `.position`; `.index` por defecto `0`; `.canceled`, `.double_tap` también existen.
- Para probar en escritorio, activa **Project Settings > Input Devices > Pointing > Emulate Touch From Mouse**: las pulsaciones y el movimiento del ratón se convierten en eventos táctiles.
- Para botones táctiles de UI suele ser más cómodo usar `TouchScreenButton` o `Control` con `gui_input`; para gestos de gameplay, los eventos anteriores.

> **Fuente:** `tutorials/inputs/input_examples.rst` (“Touch events”); `tutorials/inputs/inputevent.rst` (tabla de tipos); `classes/class_inputeventscreentouch.rst`; `classes/class_inputeventscreendrag.rst`.

### 3.6 Simular acciones desde código

`InputEventAction` representa una acción abstracta; `Input.parse_input_event()` la inyecta en el sistema.

```gdscript
func simulate_left_press() -> void:
    var ev := InputEventAction.new()
    ev.action = "ui_left"
    ev.pressed = true
    Input.parse_input_event(ev)
```

> **Fuente:** `tutorials/inputs/inputevent.rst` (“Input actions”); `classes/class_inputeventaction.rst`; `classes/class_input.rst` (`parse_input_event()`).

---

## 4. Física y colisiones 2D

### 4.1 Tipos de cuerpo y detección

Godot tiene cuatro objetos de colisión principales en 2D (todos derivan de `CollisionObject2D`; los tres últimos son `PhysicsBody2D`):

| Nodo | Comportamiento | Uso típico |
|---|---|---|
| `Area2D` | Detecta solapamientos y puede influir en gravedad/amortiguación. No bloquea. | Monedas, hitboxes, triggers, zonas de gravedad, cámaras de seguridad |
| `StaticBody2D` | No lo mueve la física; participa en colisiones. Puede impartir movimiento con `constant_linear_velocity`. | Paredes, suelo, plataformas, cintas transportadoras |
| `RigidBody2D` | Simulado por la física; se controla con fuerzas/impulsos. | Cajas, escombros, objetos que caen y rebotan |
| `CharacterBody2D` | Detección de colisiones y respuesta de deslizamiento implementada en código; no le afectan gravedad/fricción automáticamente. | Jugador, enemigos, plataformas móviles, proyectiles controlados |

- Los tutoriales advierten que la física de Godot **no es determinista** entre ejecuciones/plataformas; no dependas de que dos simulaciones “idénticas” den el mismo resultado.
- `StaticBody2D` y `RigidBody2D` pueden usar `PhysicsMaterial` para fricción, rebote, absorbencia y rugosidad.
- Un `RigidBody2D` dormido no calcula fuerzas hasta que algo lo despierta.

> **Fuente:** `tutorials/physics/physics_introduction.rst` (“Collision objects”, “Physics material”, “StaticBody2D”, “RigidBody2D”); `tutorials/physics/using_character_body_2d.rst` (“What is a character body?”).

### 4.2 Formas de colisión

- Los `CollisionShape2D` y `CollisionPolygon2D` deben ser **hijos directos** del cuerpo; los nietos se ignoran.
- Debe haber al menos una forma `Shape2D` asignada para que haya colisión.
- Primitivas 2D: `RectangleShape2D`, `CircleShape2D`, `CapsuleShape2D`, `SegmentShape2D`, `SeparationRayShape2D` (pensada para personajes) y `WorldBoundaryShape2D` (plano infinito).
- Formas complejas: convexas (`ConvexPolygonShape2D`) y cóncavas/trimesh (`ConcavePolygonShape2D`). Las cóncavas son las más precisas pero las más lentas y **solo se pueden usar en `StaticBody2D`** (salvo que un `RigidBody2D` esté en modo Static).
- **No escales el nodo de colisión** (`scale` debe quedar en `(1, 1)`): ajusta el tamaño/radio de la forma. Escalar una forma puede dar colisiones imprevisibles.
- En un mismo cuerpo puedes tener varias formas; no colisionan entre sí, pero cuantas más haya, peor rendimiento. Para dinámicos, prefiere pocas primitivas.
- Puedes generar un `CollisionPolygon2D` desde un `Sprite2D` con el menú **Sprite2D > Create CollisionPolygon2D Sibling**; ajusta simplificación, shrink y grow. Para colisiones de luz, **Create LightOccluder2D Sibling**.

> **Fuente:** `tutorials/physics/collision_shapes_2d.rst` (“Primitive collision shapes”, “Concave or trimesh collision shapes”, “Generating collision shapes from images”, “Performance caveats”); `tutorials/physics/physics_introduction.rst` (“Collision shapes”); `tutorials/physics/kinematic_character_2d.rst` (“Scene setup”: no escalar formas).

### 4.3 `move_and_collide()` frente a `move_and_slide()`: reglas de movimiento

| Aspecto | `move_and_collide(motion)` | `move_and_slide()` |
|---|---|---|
| Argumento | `Vector2` de **desplazamiento** en píxeles (normalmente `velocity * delta`) | Ninguno: usa la propiedad `velocity` |
| Unidades | Píxeles totales del paso | `velocity` en píxeles por segundo; el método aplica el `delta` físico |
| Respuesta | Se detiene en la primera colisión; devuelve `KinematicCollision2D` o `null` | Desliza por la superficie; modifica `velocity`; devuelve `bool` si hubo colisión |
| Colisiones | Una por llamada | Puede resolver varias; se consultan con `get_slide_collision_count()`/`get_slide_collision(i)` |
| Uso típico | Balas que rebotan, movimiento con respuesta manual | Plataformas, top-down, personajes que deben deslizar por paredes |

**Reglas clave:**

- `move_and_slide()` **debe** llamarse en `_physics_process()` (o desde una función invocada por él); usa el `delta` del paso físico automáticamente. Si lo llamas en `_process()` la velocidad será incorrecta.
- **No** pongas `velocity * delta` en `velocity` antes de `move_and_slide()`: `velocity` es px/s, no un desplazamiento. Un error común es asignar a `velocity` el vector ya multiplicado por `delta`.
- `move_and_collide()` sí necesita que tú multipliques por `delta` y no desliza solo.
- `move_and_slide()` puede considerarse un caso particular de `move_and_collide()`: el tutorial demuestra que `move_and_collide(velocity * delta)` seguido de `velocity = velocity.slide(collision.get_normal())` produce la misma respuesta que `move_and_slide()` para una colisión.
- `get_slide_collision_count()` solo cuenta las colisiones en las que el cuerpo **cambió de dirección**.
- `get_slide_collision()` devuelve un `KinematicCollision2D` con `get_collider()`, `get_normal()`, `get_position()`, `get_remainder()`, `get_travel()`, `get_collider_velocity()`, etc.
- Tras `move_and_slide()`, `velocity` se recalcula para reflejar la colisión (por ejemplo, ponerse a cero en vertical al caer sobre suelo). Por eso no acumulas velocidad vertical mientras estás en el suelo.

Con `move_and_collide()` (rebote de bala):

```gdscript
func _physics_process(delta: float) -> void:
    var collision := move_and_collide(velocity * delta)
    if collision:
        velocity = velocity.bounce(collision.get_normal())
        var other := collision.get_collider()
        if other.has_method("hit"):
            other.hit()
```

Con `move_and_slide()` (deslizamiento y consulta de colisiones):

```gdscript
func _physics_process(_delta: float) -> void:
    velocity = Vector2(300, 0)  # px/s, sin multiplicar por delta
    move_and_slide()
    for i in get_slide_collision_count():
        var collision := get_slide_collision(i)
        print("Choqué con: ", collision.get_collider())
```

> **Fuente:** `tutorials/physics/using_character_body_2d.rst` (“move_and_collide”, “move_and_slide”, “Detecting collisions”, “Which movement method to use?”, “Bouncing/reflecting”); `classes/class_characterbody2d.rst` (`move_and_slide()`, `velocity`, `get_slide_collision()`, `get_slide_collision_count()`); `classes/class_physicsbody2d.rst` (`move_and_collide()`); `classes/class_kinematiccollision2d.rst`.

### 4.4 Ajustes de `CharacterBody2D` que cambian el movimiento

| Propiedad | Valor por defecto | Efecto |
|---|---|---|
| `velocity` | `Vector2(0, 0)` | Velocidad actual en px/s; `move_and_slide()` la usa y la modifica |
| `motion_mode` | `MOTION_MODE_GROUNDED` (`0`) | Modo plataformas: distingue suelo/pared/techo e interactúa con pendientes. `MOTION_MODE_FLOATING` (`1`): todo es pared, ideal top-down |
| `up_direction` | `Vector2(0, -1)` | Dirección que define qué es “suelo”; debe ser un vector no nulo |
| `floor_max_angle` | `0.7853982` rad (45°) | Ángulo máximo para considerar una superficie suelo |
| `floor_stop_on_slope` | `true` | Evita deslizar hacia abajo en pendientes cuando está quieto |
| `floor_snap_length` | `1.0` | Distancia para “pegarse” al suelo al bajar pendientes |
| `wall_min_slide_angle` | `0.2617994` rad (15°) | Ángulo mínimo para deslizar contra una pared (modo floating) |
| `max_slides` | `4` | Número máximo de colisiones resueltas por llamada a `move_and_slide()` |
| `safe_margin` | `0.08` | Margen de seguridad de la forma |

- `is_on_floor()`, `is_on_wall()`, `is_on_ceiling()` y sus variantes `*_only()` dependen de `up_direction` y `motion_mode`.
- En modo `GROUNDED`, el techo es lo opuesto a `up_direction`; en `FLOATING` no hay suelo ni techo.
- `floor_constant_speed`, `floor_block_on_wall`, `platform_floor_layers` y `platform_on_leave` permiten afinar plataformas móviles.

> **Fuente:** `classes/class_characterbody2d.rst` (tabla de propiedades y descripciones); `tutorials/physics/using_character_body_2d.rst` (“move_and_slide”: lista de propiedades y valores por defecto); `tutorials/physics/kinematic_character_2d.rst`.

### 4.5 Raycast: `RayCast2D` y consulta directa

**RayCast2D** es un nodo que actualiza el resultado en cada paso de física (salvo que uses `force_raycast_update()`). Propiedades clave:

- `enabled` (`true`), `target_position` (`Vector2(0, 50)`, en coordenadas locales del nodo), `collision_mask` (`1`), `exclude_parent` (`true`), `collide_with_bodies` (`true`), `collide_with_areas` (`false`), `hit_from_inside` (`false`).
- Métodos: `is_colliding()`, `get_collider()`, `get_collision_point()`, `get_collision_normal()`, `force_raycast_update()`, `add_exception()`, `clear_exceptions()`.
- `get_collider()` no garantiza un `CollisionObject2D`: si el rayo golpea un `TileMapLayer`, devuelve ese nodo.

**Consulta directa** (útil para rayos puntuales, múltiples rayos o formas):

```gdscript
func _physics_process(_delta: float) -> void:
    # El espacio físico solo se puede consultar de forma segura durante _physics_process().
    var space_state := get_world_2d().direct_space_state

    # from, to, collision_mask, exclude (RIDs)
    var query := PhysicsRayQueryParameters2D.create(
        global_position,
        global_position + Vector2(200, 0),
        collision_mask,
        [get_rid()]
    )
    var hit: Dictionary = space_state.intersect_ray(query)
    if not hit.is_empty():
        print("Impacto en ", hit.position, " contra ", hit.collider)
```

El diccionario de resultado contiene `position`, `normal`, `collider`, `collider_id`, `rid`, `shape` y `metadata`. Si no hay impacto, está vacío. Para incluir áreas, pon `query.collide_with_areas = true`.

> **Fuente:** `tutorials/physics/ray-casting.rst` (“Space”, “Accessing space”, “Raycast query”, “Collision exceptions”, “Collision Mask”); `classes/class_raycast2d.rst`; `classes/class_physicsrayqueryparameters2d.rst` (`create()`, `exclude`); `classes/class_physicsdirectspacestate2d.rst` (`intersect_ray()`).

### 4.6 Receta 6 — Línea de visión con `RayCast2D`

**Escena:** `Enemy` (`CharacterBody2D` con `CollisionShape2D` y `Sprite2D`) con un hijo directo `RayCast2D` llamado `SightRay`. Asigna `target` al jugador (`CharacterBody2D`). El `collision_mask` del rayo debe incluir la capa del jugador y la de las paredes; `exclude_parent = true` (por defecto) evita que el rayo choque con el propio enemigo.

```gdscript
extends CharacterBody2D

@export var target: Node2D
@export var sight_range: float = 300.0
@onready var sight_ray: RayCast2D = $SightRay

func _ready() -> void:
    sight_ray.enabled = true

func _physics_process(_delta: float) -> void:
    if not is_instance_valid(target):
        return

    # target_position es local al RayCast2D.
    sight_ray.target_position = sight_ray.to_local(target.global_position).limit_length(sight_range)
    sight_ray.force_raycast_update()

    if sight_ray.is_colliding() and sight_ray.get_collider() == target:
        print("Objetivo visible en: ", sight_ray.get_collision_point())
```

- Si el rayo choca primero con una pared, `get_collider()` será la pared, no el objetivo; la condición no se cumple.
- `force_raycast_update()` permite consultar el resultado en el mismo paso de física sin esperar a la siguiente actualización automática.
- Para rayos que deben atravesar varios objetos, usa `intersect_ray()`/`intersect_shape()` en bucle o `RayCast2D` con máscaras separadas; no hay un “penetrate” integrado en `RayCast2D`.

> **Fuente:** `classes/class_raycast2d.rst` (`target_position`, `force_raycast_update()`, `get_collider()`, `get_collision_point()`, `exclude_parent`, `collision_mask`); `tutorials/physics/ray-casting.rst`; `classes/class_node2d.rst` (`to_local()`).

### 4.7 Receta 7 — Recoger un objeto con `Area2D`

**Escena:** `Coin` (`Area2D`) con `CollisionShape2D` (por ejemplo `CircleShape2D`) y `Sprite2D`. El jugador debe estar en el grupo `player`. La `collision_mask` del área debe incluir la capa del cuerpo del jugador; `monitoring` debe estar en `true` (por defecto).

```gdscript
extends Area2D

signal collected(points: int)

@export var points: int = 1

func _ready() -> void:
    body_entered.connect(_on_body_entered)

func _on_body_entered(body: Node2D) -> void:
    if body.is_in_group("player"):
        collected.emit(points)
        queue_free()
```

- `body_entered(body: Node2D)` se emite cuando un `PhysicsBody2D` o un `TileMapLayer` con colisión entra en el área; requiere `monitoring = true`.
- Si el jugador fuera otra `Area2D`, usarías `area_entered`; `monitorable` controla si otras áreas pueden detectar esta.
- `Area2D` no bloquea el movimiento; para una plataforma o pared usa un cuerpo físico.
- Las áreas también pueden sobrescribir gravedad, dirección de gravedad, amortiguación lineal/angular y gravedad puntual mediante `gravity_space_override` y propiedades relacionadas.

> **Fuente:** `tutorials/physics/using_area_2d.rst` (“Overlap detection”, “Area influence”, “Point gravity”); `classes/class_area2d.rst` (`body_entered`, `monitoring`, `monitorable`, `gravity_space_override`); `tutorials/physics/physics_introduction.rst` (“Area2D”).

### 4.8 Capas y máscaras de colisión

Cada `CollisionObject2D` tiene 32 capas de física:

- `collision_layer`: capas en las que **está** el objeto (por defecto, capa 1).
- `collision_mask`: capas que el objeto **escanea** para colisionar (por defecto, capa 1).

Para que un objeto A detecte a B, la capa de B debe estar en la máscara de A; si esperas bloqueo mutuo entre dos cuerpos, revisa que ambas máscaras incluyan la capa del otro. Asigna nombres en **Project Settings > Layer Names > 2D Physics** para no perderte.

```gdscript
func _ready() -> void:
    # Estar en la capa 2 (jugador)
    set_collision_layer_value(2, true)
    # Detectar capas 1 (mundo) y 3 (enemigos)
    set_collision_mask_value(1, true)
    set_collision_mask_value(3, true)
```

Equivalencia con bits: la capa 1 es el bit 0, la capa 2 el bit 1, etc. `(1 << (n - 1))` activa la capa `n`. Ejemplo: capas 1, 3 y 4 → `0b1101` = `0xD` = `13`.

```gdscript
# Exportar una máscara editable en el Inspector
@export_flags_2d_physics var physics_layers: int
```

- Los raycasts y consultas usan su propia `collision_mask`; no heredan automáticamente la del cuerpo salvo que la pases explícitamente.
- La máscara de un `Area2D` decide qué cuerpos/áreas detecta.

> **Fuente:** `tutorials/physics/physics_introduction.rst` (“Collision layers and masks”, “Code example”); `classes/class_projectsettings.rst` (`physics/2d/default_gravity`); `classes/class_collisionobject2d.rst` (`set_collision_layer_value()`, `set_collision_mask_value()`).

### 4.9 Colisiones one-way y `TileMapLayer`

**Plataforma one-way (se atraviesa desde un lado):** activa `one_way_collision` en el `CollisionShape2D` de la plataforma (`StaticBody2D`). No tiene efecto si el `CollisionShape2D` es hijo de un `Area2D`.

```gdscript
extends StaticBody2D

@onready var shape: CollisionShape2D = $CollisionShape2D

func _ready() -> void:
    shape.one_way_collision = true
    # Por defecto: one_way_collision_direction = Vector2(0, 1)
    # y one_way_collision_margin = 1.0
```

**TileMapLayer** (el nodo recomendado; `TileMap` está deprecado y `TileMapLayer` tiene una sola capa de tiles):

1. Crea un `TileSet` y guárdalo como recurso externo para reutilizarlo entre niveles.
2. En el `TileSet`, añade una **Physics Layer**; luego, en el editor de tiles, dibuja la forma de colisión de cada tile (o pulsa `F` para un rectángulo).
3. En el `TileMapLayer`, deja **Collision Enabled** en `true` (valor por defecto) y pinta el nivel.
4. Usa varias `TileMapLayer` para separar fondo, primer plano y colisiones; el orden en el árbol decide el dibujo.
5. Si vas a mover la `TileMapLayer` (plataformas móviles), activa `use_kinematic_bodies` para que sus formas se instancien como cuerpos cinemáticos.

```gdscript
# API de pintado en runtime (coordenadas de celda)
@onready var layer: TileMapLayer = $TileMapLayer

func place_tile(cell: Vector2i, source_id: int, atlas_coords: Vector2i) -> void:
    layer.set_cell(cell, source_id, atlas_coords, 0)

func remove_tile(cell: Vector2i) -> void:
    layer.erase_cell(cell)

func cell_to_world(cell: Vector2i) -> Vector2:
    return layer.map_to_local(cell)

func world_to_cell(world_pos: Vector2) -> Vector2i:
    return layer.local_to_map(layer.to_local(world_pos))
```

- `set_cell(coords, source_id = -1, atlas_coords = Vector2i(-1, -1), alternative_tile = 0)`; si `source_id` es `-1`, `atlas_coords` es `Vector2i(-1, -1)` o `alternative_tile` es `-1`, la celda se borra.
- `TileMapLayer` actualiza los tiles en lote al final del frame; si necesitas forzar actualización antes, llama a `update_internals()`.
- `collision_enabled` está en `true` por defecto; `use_kinematic_bodies` en `false`.
- Para luces, añade una **Occlusion Layer** al `TileSet` y dibuja el polígono de oclusión de los tiles sólidos.

> **Fuente:** `tutorials/physics/physics_introduction.rst`; `classes/class_collisionshape2d.rst` (`one_way_collision`, `one_way_collision_direction`, `one_way_collision_margin`); `tutorials/2d/using_tilemaps.rst` (“Multiple TileMapLayers and settings”: Physics, Rendering); `tutorials/2d/using_tilesets.rst` (“Adding collision, navigation and occlusion to the TileSet”); `classes/class_tilemaplayer.rst` (`set_cell()`, `erase_cell()`, `local_to_map()`, `map_to_local()`, `collision_enabled`, `use_kinematic_bodies`).

---

## 5. Luz y sombras 2D

### 5.1 Por qué funciona así: ambiente + luces (no hay “multiply” en `Light2D`)

Por defecto, una escena 2D de Godot está **sin iluminar**: se dibuja tal cual. Para iluminación real en tiempo real se combinan:

1. **`CanvasModulate`**: tiñe/oscurece todo el canvas con un color ambiente. Es el color final de las zonas no alcanzadas por ninguna luz. Sin `CanvasModulate`, la escena se ve demasiado brillante porque las luces solo añaden sobre una apariencia ya “totalmente iluminada”.
2. **Luces (`PointLight2D`, `DirectionalLight2D`)**: aportan color/intensidad y, en `PointLight2D`, una textura que define la forma y el alcance de la luz. Se calculan en el pase de dibujo normal; Godot 4 no redibuja cada objeto por luz.
3. **Oclusores (`LightOccluder2D` + `OccluderPolygon2D`)**: indican qué polígonos bloquean la luz y proyectan sombras.

**Modos de mezcla de `Light2D` (exactos):**

| Constante | Valor | Significado |
|---|---|---|
| `Light2D.BLEND_MODE_ADD` | `0` | Suma los valores de la luz a los píxeles de debajo. Es el modo por defecto y el habitual. |
| `Light2D.BLEND_MODE_SUB` | `1` | Resta valores; luces “negativas”/efectos especiales. |
| `Light2D.BLEND_MODE_MIX` | `2` | Interpola linealmente entre el color de la textura de luz y el píxel de debajo. |

> **Aclaración importante:** la referencia actual de `Light2D` **no tiene** `BLEND_MODE_MULTIPLY`. El aspecto “multiplicativo” del ambiente se consigue oscureciendo la base con `CanvasModulate`; la luz por defecto es **aditiva** (`ADD`). No inventes una constante `MULTIPLY`: no existe en `classes/class_light2d.rst`.

- `CanvasModulate` tiñe **todo el canvas**; solo puede haber uno por canvas. Los nodos dentro de un `CanvasLayer` (por ejemplo, la UI) quedan fuera de ese canvas y no se oscurecen. Para que la UI no se vea afectada por la noche, ponla en un `CanvasLayer`.
- El **color de fondo del viewport no recibe iluminación**. Si quieres que el fondo se ilumine, dibújalo con un `Sprite2D` (Region + Texture Repeat) o un `TileMapLayer`.
- Luces y sombras se calculan en la resolución de píxeles del **viewport**, no en la resolución de la textura del sprite. En pixel art, `Nearest` no basta para pixelar luces: usa el shader de la Receta 9.
- Alternativa de rendimiento: un `Sprite2D` con `CanvasItemMaterial` en modo **Add** es más barato que una luz real, pero no proyecta sombras, no respeta normal/specular maps y su fórmula de mezcla es menos precisa. Útil para balas/explosiones de corta vida.

> **Fuente:** `tutorials/2d/2d_lights_and_shadows.rst` (“Introduction”, “Nodes”, “Common light properties”, “Using additive sprites as a faster alternative to 2D lights”); `classes/class_light2d.rst` (`BlendMode`, constantes y `blend_mode`); `classes/class_canvasmodulate.rst`.

### 5.2 Nodos y propiedades principales

**`PointLight2D`** (luz omnidireccional o foco):
- `texture` (`Texture2D`): su tamaño define el tamaño de la luz. Puede llevar alfa (útil en `MIX`; no es obligatoria en `ADD`/`SUB`).
- `texture_scale` (`1.0`): multiplica el tamaño; luces más grandes afectan más píxeles y cuestan más.
- `offset` (`Vector2(0, 0)`): desplaza la textura sin mover las sombras.
- `height` (`0.0`): altura virtual para normal mapping (en píxeles).
- `GradientTexture2D`: textura procedural para luces; en **Fill** usa `FILL_RADIAL`, `fill_from = Vector2(0.5, 0.5)`, `fill_to = Vector2(1.0, 0.5)`, degradado de blanco opaco a blanco transparente.

**`DirectionalLight2D`** (sol/luna; rayos paralelos):
- `height` (`0.0`): de `0.0` (paralelo a la superficie) a `1.0` (perpendicular); solo afecta al normal mapping.
- `max_distance` (`10000.0`): distancia máxima desde el centro de la cámara antes de descartar sombras; no tiene en cuenta el zoom de `Camera2D`.
- Las sombras direccionales son siempre infinitamente largas; para sombras finitas hay que usar un shader personalizado con el SDF 2D generado a partir de los oclusores.

**Propiedades comunes de `Light2D`** (ambas luces heredan de ella):
- `enabled` (`true`), `editor_only` (`false`), `color` (`Color(1, 1, 1, 1)`), `energy` (`1.0`), `blend_mode` (`ADD`).
- `range_z_min` (`-1024`), `range_z_max` (`1024`), `range_layer_min` (`0`), `range_layer_max` (`0`), `range_item_cull_mask` (`1`): limitan qué objetos/capas reciben la luz.
- `shadow_enabled` (`false`), `shadow_color`, `shadow_filter` (`SHADOW_FILTER_NONE = 0`), `shadow_filter_smooth` (`0.0`), `shadow_item_cull_mask`.
- `SHADOW_FILTER_NONE` (`0`) es el más rápido y el más adecuado para pixel art; `SHADOW_FILTER_PCF5` (`1`) da sombras suaves; `SHADOW_FILTER_PCF13` (`2`) es aún más suave y el más caro (úsalo en pocas luces). `shadow_filter_smooth` solo actúa con PCF5/PCF13 y un valor alto puede producir bandas/estrías.
- Los oclusores (`LightOccluder2D`) tienen `occluder` (`OccluderPolygon2D`), `occluder_light_mask` y `sdf_collision` (`true` por defecto). `OccluderPolygon2D` tiene `polygon`, `closed` (`true` = bloquea desde cualquier dirección) y `cull_mode`. Las sombras solo aparecen dentro del alcance de la luz y su dirección depende del centro de la luz.

> **Fuente:** `tutorials/2d/2d_lights_and_shadows.rst` (“Point lights”, “Directional light”, “Common light properties”, “Setting up shadows”); `classes/class_pointlight2d.rst`; `classes/class_directionallight2d.rst`; `classes/class_light2d.rst`; `classes/class_lightoccluder2d.rst`; `classes/class_occluderpolygon2d.rst`; `classes/class_gradienttexture2d.rst`; `classes/class_gradient.rst`.

### 5.3 Montar una escena de luz 2D paso a paso

1. **Fondo:** añade un `Sprite2D` o `TileMapLayer` que cubra la zona visible. El color de fondo del viewport no se ilumina. Si usas un `Sprite2D` repetido, activa **Region** y **Texture > Repeat**.
2. **Ambiente:** añade un `CanvasModulate` y pon un color oscuro, por ejemplo `Color(0.18, 0.20, 0.30)`. Esto define la oscuridad de las zonas sin luz.
3. **Luz:** añade un `PointLight2D` en la posición de la antorcha/lámpara. Asígnale una textura:
   - desde el Inspector: **Texture > New GradientTexture2D**, `fill = FILL_RADIAL`, `gradient` de blanco opaco a blanco transparente, `fill_from` en el centro; o
   - por código con el script de la Receta 8.
4. **Ajuste:** sube `energy` (por ejemplo `1.2`–`1.5`), `texture_scale` y da color cálido. Si la luz es demasiado grande, recuerda que afecta a más píxeles y cuesta más.
5. **Sombras (opcional):** activa `shadow_enabled` en la luz. Añade un `LightOccluder2D` con un `OccluderPolygon2D` que siga el contorno de la pared/objeto. Puedes generarlo automáticamente: selecciona el `Sprite2D` de la pared → menú **Sprite2D > Create LightOccluder2D Sibling**; o crea un `LightOccluder2D`, pulsa “+” en el editor 2D y dibuja el polígono. Ajusta `shadow_filter`: `None` para pixel art, `PCF5`/`PCF13` para sombras suaves.
6. **UI:** si la UI no debe oscurecerse, ponla en un `CanvasLayer`; `CanvasModulate` solo tiñe su canvas.
7. **Botones de mando:** si quieres un foco direccional, usa `DirectionalLight2D`; si quieres un sprite aditivo barato para un efecto breve, usa `Sprite2D` + `CanvasItemMaterial` con blend **Add**.

**Por qué funciona:** `CanvasModulate` fija la base oscura (el “ambiente”); la luz añade (o resta/mezcla) su contribución en el pase de iluminación, y los oclusores recortan esa contribución generando sombras. Al ser iluminación real, respeta los normal/specular maps y permite sombras; un sprite aditivo no.

### 5.4 Receta 8 — Luz 2D parpadeante con textura radial procedural

**Escena:** `Torch` (`PointLight2D`, script) dentro del mundo, con `CanvasModulate` en el mismo canvas. Para ver sombras, añade `LightOccluder2D` a los sólidos. El script genera su propia `GradientTexture2D` y no depende de una imagen externa.

```gdscript
extends PointLight2D

@export var base_energy: float = 1.35
@export var flicker_amount: float = 0.18
@export var flicker_speed: float = 10.0

var _time: float = 0.0

func _ready() -> void:
    # Gradiente radial: centro opaco -> borde transparente.
    var gradient := Gradient.new()
    gradient.set_color(0, Color(1.0, 1.0, 1.0, 1.0))
    gradient.set_color(1, Color(1.0, 1.0, 1.0, 0.0))
    gradient.add_point(0.55, Color(1.0, 1.0, 1.0, 0.75))

    var tex := GradientTexture2D.new()
    tex.gradient = gradient
    tex.fill = GradientTexture2D.FILL_RADIAL
    tex.fill_from = Vector2(0.5, 0.5)
    tex.fill_to = Vector2(1.0, 0.5)
    tex.width = 256
    tex.height = 256

    texture = tex
    texture_scale = 3.0
    color = Color(1.0, 0.72, 0.35)
    energy = base_energy

func _process(delta: float) -> void:
    _time += delta * flicker_speed
    var n := 0.6 * sin(_time) + 0.4 * sin(_time * 2.3 + 1.7)
    energy = base_energy + n * flicker_amount
```

- `energy` es el multiplicador de intensidad; `color` tiñe la luz; `texture_scale` agranda la textura.
- El parpadeo con suma de senos es determinista y barato; no necesita `randf()` cada frame.
- Para sombras, activa `shadow_enabled = true` y crea oclusores como se explicó; el precio de PCF13 es alto, así que reserva PCF5/PCF13 para pocas luces.

> **Fuente:** `tutorials/2d/2d_lights_and_shadows.rst` (“Point lights”, “Setting up shadows”); `classes/class_light2d.rst` (`energy`, `color`, `shadow_*`); `classes/class_gradienttexture2d.rst` (`FILL_RADIAL`, `fill_from`, `fill_to`, `width`, `height`); `classes/class_gradient.rst` (`set_color()`, `add_point()`). La receta concreta de parpadeo es una composición propia con APIs documentadas.

### 5.5 Receta 9 — Shader oficial para luces y sombras “pixeladas”

Aplícalo como material del **objeto iluminado** (por ejemplo, el `Sprite2D` del jugador o el `TileMapLayer`), no de la luz. El tutorial lo propone para pixel art porque la iluminación se calcula a la resolución del viewport.

```glsl
shader_type canvas_item;

uniform float pixel_size = 4.0;

void fragment() {
    // Snap de la posición de muestreo de luz/sombra a la rejilla de píxeles.
    LIGHT_VERTEX.xy = floor(LIGHT_VERTEX.xy / pixel_size) * pixel_size;
    SHADOW_VERTEX = floor(SHADOW_VERTEX / pixel_size) * pixel_size;

    // Render normal.
    COLOR = texture(TEXTURE, UV);
}
```

- `LIGHT_VERTEX` y `SHADOW_VERTEX` son built-ins de `fragment()` en `canvas_item_shader.rst`.
- El shader oficial escribe `COLOR = texture(TEXTURE, UV)`; si necesitas conservar `modulate`, pásalo como varying desde `vertex()` (ver §6.3) o multiplica con cuidado. No uses `Nearest` esperando que eso pixele la luz: solo afecta al muestreo de texturas.
- `pixel_size` mayor = bloques más gruesos.

> **Fuente:** `tutorials/2d/2d_lights_and_shadows.rst` (“Lighting and shadow resolution in pixel-art games”); `tutorials/shaders/shader_reference/canvas_item_shader.rst` (`LIGHT_VERTEX`, `SHADOW_VERTEX`).

### 5.6 HDR 2D y glow (cuando realmente hace falta)

- El renderizador **Compatibility** no soporta HDR 2D; **Forward+** y **Mobile** sí. El efecto glow existe en los tres renderizadores, pero el glow 2D que aprovecha valores HDR se apoya en HDR 2D.
- `rendering/viewport/hdr_2d` está en `false` por defecto. Si lo activas, el viewport raíz usa un framebuffer HDR (`RGBA16`), los valores lineales no se limitan a `0–1` y se habilitan efectos que necesitan alto rango dinámico, como el glow 2D.
- Para glow 2D con HDR: activa `rendering/viewport/hdr_2d`, coloca un `WorldEnvironment` con un `Environment` cuyo `glow_enabled = true`, y haz que algunos píxeles superen `1.0` (por ejemplo `Color(2.0, 1.5, 1.0)` en un `modulate`/color o un `Light2D` con energía alta). Ajusta `glow_hdr_threshold`, `glow_intensity` y `glow_blend_mode` según el resultado.
- La salida HDR a pantallas HDR es otra función distinta (`HDR output`): requiere ajustes de renderizador/driver y `Request HDR Output`; no es necesaria para ver glow en SDR.

> **Fuente:** `tutorials/rendering/hdr_output.rst` (“Enabling HDR output in your project”); `classes/class_projectsettings.rst` (`rendering/viewport/hdr_2d`); `classes/class_viewport.rst` (`use_hdr_2d`); `classes/class_environment.rst` (`glow_enabled`, `glow_hdr_threshold`, `glow_intensity`, `glow_blend_mode`); `tutorials/rendering/renderers.rst` (tabla comparativa).

---

## 6. Shaders en 2D (`canvas_item`)

### 6.1 Estructura y funciones de procesador

Un shader de 2D empieza obligatoriamente con:

```glsl
shader_type canvas_item;
```

Funciones de procesador en `canvas_item`:

- `vertex()`: por vértice; modifica `VERTEX` (coordenadas locales), `UV`, `COLOR` y puede escribir varyings.
- `fragment()`: por píxel cubierto; calcula `COLOR` final (RGBA) y puede leer `TEXTURE`, `UV`, `TIME`, `SCREEN_UV`, etc.
- `light()`: por píxel y por luz; sustituye la función de luz incorporada si se define. Recibe `NORMAL`, `LIGHT_DIRECTION`, `LIGHT_COLOR`, `LIGHT_ENERGY`, `COLOR`; escribe `LIGHT`.

Modos de render (`render_mode`) útiles en 2D (segunda línea, opcional): `blend_mix` (por defecto), `blend_add`, `blend_sub`, `blend_mul`, `blend_premul_alpha`, `blend_disabled`, `unshaded`, `light_only`, `skip_vertex_transform`, `world_vertex_coords`.

- `unshaded`: ignora la iluminación (el `light()` no se ejecuta).
- `light_only`: solo se dibuja en el pase de luz; útil para que un objeto aparezca solo donde recibe luz.
- `blend_add`, `blend_sub`, `blend_mul`: modos de mezcla del material; no confundir con `Light2D.blend_mode`.

> **Fuente:** `tutorials/shaders/your_first_shader/your_first_2d_shader.rst` (“Your first CanvasItem shader”, “Your first fragment function”, “Uniform input”, “Your first vertex function”); `tutorials/shaders/introduction_to_shaders.rst` (“Shader types”, “Render modes”, “Vertex processor”, “Fragment processor”, “Light processor”); `tutorials/shaders/shader_reference/canvas_item_shader.rst` (“Render modes”, “Built-ins”).

### 6.2 Built-ins esenciales de `canvas_item`

| Built-in | Etapa | Significado |
|---|---|---|
| `TIME` | global | Tiempo desde que arrancó el motor, en segundos; se repite cada 3600 s (configurable) y le afecta `Engine.time_scale`, no la pausa |
| `UV` | vertex/fragment | Coordenadas de textura normalizadas en `[0, 1]` |
| `TEXTURE` | fragment | Textura por defecto del `CanvasItem`; se muestrea con `texture(TEXTURE, UV)` |
| `COLOR` | vertex/fragment | En `vertex`: color del vértice × `modulate` × `self_modulate`. En `fragment`: entrada = ese color × color de `TEXTURE`; salida = color final |
| `VERTEX` | vertex/fragment | En `vertex`, posición local en píxeles. En `fragment`, posición en pantalla (modificable) |
| `TEXTURE_PIXEL_SIZE` | vertex/fragment | Tamaño normalizado de un píxel de `TEXTURE` (útil para outlines/offsets) |
| `SCREEN_UV` | fragment | UV relativa a la pantalla para el píxel actual |
| `FRAGCOORD` | fragment | Coordenada de pantalla del píxel; origen arriba-izquierda |
| `LIGHT_VERTEX`, `SHADOW_VERTEX` | fragment | Posiciones usadas para muestrear luz/sombra; se pueden reescribir (pixelado) |
| `LIGHT_COLOR`, `LIGHT_ENERGY`, `LIGHT_DIRECTION`, `LIGHT` | light | Color (en PointLight2D multiplicado por su textura), energía, dirección y salida de luz |

- Para leer solo la textura sin el color del vértice: `COLOR = texture(TEXTURE, UV);`.
- Para conservar el `COLOR` del vértice (modulate) en `fragment()` cuando reemplazas la lectura de textura, pásalo como varying desde `vertex()`: es el único momento en que `COLOR` contiene el color del vértice sin multiplicar por la textura.
- `COLOR` es a la vez entrada y salida en `fragment()`: si lo reasignas, parte del valor de entrada puede perderse; guárdalo antes si lo necesitas.

> **Fuente:** `tutorials/shaders/shader_reference/canvas_item_shader.rst` (“Global built-ins”, “Vertex built-ins”, “COLOR and TEXTURE”, “Fragment built-ins”, “Light built-ins”); `tutorials/shaders/your_first_shader/your_first_2d_shader.rst` (“Using TEXTURE built-in”, “Your first vertex function”).

### 6.3 Uniforms, varyings y parámetros desde código

- Un **uniform** se declara en el ámbito global del shader; no se puede escribir desde dentro del shader. Aparece en el Inspector del material como parámetro editable.
- Hints útiles: `source_color` (colores en espacio sRGB), `hint_range(min, max[, step])`, `hint_enum(...)`, y para samplers `hint_screen_texture`, `hint_normal`, etc. Los valores por defecto van después del hint: `uniform float amount : hint_range(0.0, 1.0) = 0.0;`.
- Un **varying** transfiere un valor interpolado desde `vertex()` a `fragment()` (o `light()`): `varying vec4 vertex_color;`.
- Los uniforms tienen un límite de tamaño: en escritorio suele ser 65536 bytes (4096 `vec4`); en móvil, 16384 bytes (1024 `vec4`). Los `vec2`/`vec3` se empaquetan como `vec4`; los arrays cuentan por su contenido. Si necesitas más datos, empaquétalos en una textura.

```glsl
shader_type canvas_item;

uniform vec4 tint : source_color = vec4(1.0, 0.8, 0.2, 1.0);
uniform float strength : hint_range(0.0, 1.0) = 0.5;

void fragment() {
    vec4 c = texture(TEXTURE, UV);
    COLOR = vec4(mix(c.rgb, tint.rgb, strength), c.a);
}
```

Aplicar el shader a un `CanvasItem` (Sprite2D, TileMapLayer, Control, etc.):

1. En el Inspector, sección **CanvasItem > Material**, elige **New ShaderMaterial**.
2. En el `ShaderMaterial`, elige **Shader > New Shader** y pega el código (o asigna un `.gdshader` existente).
3. Ajusta los uniforms en **Shader Parameters** o por código:

```gdscript
@onready var mat: ShaderMaterial = material as ShaderMaterial

func set_tint(color: Color) -> void:
    mat.set_shader_parameter("tint", color)
```

- El nombre del parámetro en `set_shader_parameter()` debe coincidir **exactamente** (mayúsculas incluidas) con el uniform del shader.
- Un `ShaderMaterial` compartido afecta a todas las instancias que lo usan. Para variar el valor por instancia sin duplicar material, el documento recomienda **per-instance uniforms** (`instance uniform` + `CanvasItem.set_instance_shader_parameter()`); si duplicas, usa `Resource.duplicate()`.
- `ShaderMaterial.set_shader_parameter(param, value)` es el método oficial; también puedes usar `CanvasItem.material` para asignar el material desde código.

> **Fuente:** `tutorials/shaders/shader_reference/shading_language.rst` (“Varyings”, “Uniforms”, “Uniform hints”, “Uniform limits”, “Setting uniforms from code”); `tutorials/shaders/your_first_shader/your_first_2d_shader.rst` (“Interacting with shaders from code”); `classes/class_shadermaterial.rst` (`shader`, `set_shader_parameter()`); `classes/class_shader.rst` (`code`); `classes/class_canvasitem.rst` (`material`).

### 6.4 Receta 10 — Shader de flash de daño + disparo desde GDScript

**Shader (`res://flash.gdshader`):**

```glsl
shader_type canvas_item;

uniform vec4 flash_color : source_color = vec4(1.0, 1.0, 1.0, 1.0);
uniform float flash_amount : hint_range(0.0, 1.0) = 0.0;

varying vec4 vertex_color;

void vertex() {
    // COLOR en vertex incluye modulate/self_modulate del CanvasItem.
    vertex_color = COLOR;
}

void fragment() {
    vec4 tex = texture(TEXTURE, UV);
    vec3 rgb = mix(tex.rgb, flash_color.rgb, flash_amount);
    // Conserva el alfa de la textura y el tinte del CanvasItem.
    COLOR = vec4(rgb, tex.a) * vertex_color;
}
```

**Aplicación:** en el `Sprite2D` (o `AnimatedSprite2D`) del personaje, crea un `ShaderMaterial`, asígnale `flash.gdshader` y deja `flash_amount = 0.0` en el Inspector. El script va en ese nodo visual (no en el `CharacterBody2D`, que no es un `CanvasItem`):

```gdscript
extends Sprite2D

@export var flash_duration: float = 0.15
@onready var _flash_material: ShaderMaterial = material as ShaderMaterial
var _flash_tween: Tween

func flash() -> void:
    if _flash_material == null:
        return
    if _flash_tween and _flash_tween.is_valid():
        _flash_tween.kill()

    _flash_material.set_shader_parameter("flash_amount", 1.0)
    _flash_tween = create_tween()
    _flash_tween.tween_method(_set_flash_amount, 1.0, 0.0, flash_duration)

func _set_flash_amount(value: float) -> void:
    _flash_material.set_shader_parameter("flash_amount", value)
```

- `flash_amount = 1.0` pinta el sprite con `flash_color`; el tween lo lleva a `0.0` en `flash_duration` segundos.
- `tween_method(Callable, from, to, duration)` llama a `_set_flash_amount` con valores interpolados; es una forma segura de animar un shader sin depender de rutas de propiedad internas.
- `create_tween()` de un `Node` queda ligado a ese nodo y se elimina si el nodo se libera.
- Si llamas a `flash()` dos veces seguidas, se mata el tween anterior para no tener dos animaciones compitiendo por el mismo uniform.
- Para daño permanente (no flash), anima otro uniform como `tint` o `dissolve`; para parpadeo de invulnerabilidad, alterna `flash_amount` con un `Tween` en bucle o `set_loops()`.

> **Fuente:** `tutorials/shaders/your_first_shader/your_first_2d_shader.rst` (“Uniform input”, “Interacting with shaders from code”); `tutorials/shaders/shader_reference/shading_language.rst` (“Varyings”, “Uniform hints”, “Setting uniforms from code”); `tutorials/shaders/shader_reference/canvas_item_shader.rst` (“COLOR and TEXTURE”); `classes/class_shadermaterial.rst` (`set_shader_parameter()`); `classes/class_tween.rst` (`tween_method()`, `kill()`, `is_valid()`); `classes/class_node.rst` (`create_tween()`).

### 6.5 Receta 11 — Post-proceso leyendo la pantalla (brightness/contrast/saturation)

**Escena:**

```
Main
└─ PostProcess (CanvasLayer, layer = 10)
   └─ ColorRect (Full Rect, Color = white, mouse_filter = Ignore)
      └─ ShaderMaterial (screen_post.gdshader)
```

En el `ColorRect`, usa el preset de anclas **Full Rect** y un `ColorRect` blanco. `mouse_filter = Control.MOUSE_FILTER_IGNORE` evita que bloquee clics del juego.

**Shader (`res://screen_post.gdshader`):**

```glsl
shader_type canvas_item;

uniform sampler2D screen_texture : hint_screen_texture, repeat_disable, filter_nearest;
uniform float brightness : hint_range(0.0, 2.0) = 1.0;
uniform float contrast : hint_range(0.0, 2.0) = 1.0;
uniform float saturation : hint_range(0.0, 2.0) = 1.0;

void fragment() {
    vec3 c = textureLod(screen_texture, SCREEN_UV, 0.0).rgb;

    c = mix(vec3(0.0), c, brightness);
    c = mix(vec3(0.5), c, contrast);
    c = mix(vec3(dot(vec3(1.0), c) * 0.33333), c, saturation);

    COLOR.rgb = c;
}
```

- `hint_screen_texture` + `SCREEN_UV` permiten leer lo ya dibujado en pantalla.
- En 2D, la primera vez que aparece `hint_screen_texture` en un nodo que se va a dibujar, Godot copia toda la pantalla a un back-buffer. Los nodos posteriores que también usen screen texture **no** ven el resultado de los anteriores; si dos shaders de pantalla se solapan, el segundo no incluye el efecto del primero. Para corregirlo, coloca un nodo **`BackBufferCopy`** entre ambos (puede copiar toda la pantalla o una región; si copias solo una región, no leas fuera de ella).
- La alternativa de post-proceso de un solo pase es exactamente esta: `CanvasLayer` + `ColorRect` Full Rect + `ShaderMaterial`.
- Para desenfoque, el tutorial usa dos pases (dos `ColorRect` en `CanvasLayer` apilados): uno desenfoca en X y otro en Y. Cada pase toma como entrada el resultado del anterior.
- `textureLod(..., 0.0)` lee el nivel 0; si quieres mipmaps, el filtro debe incluir `mipmap` en el nombre (por ejemplo `filter_nearest_mipmap`).

> **Fuente:** `tutorials/shaders/screen-reading_shaders.rst` (“Screen texture”, “Screen texture example”, “Behind the scenes”, “Back-buffer logic”); `tutorials/shaders/custom_postprocessing.rst` (“Single pass post-processing”, “Multi-pass post-processing”); `classes/class_control.rst` (`mouse_filter`).

### 6.6 `light()` personalizado y shader de luz

La referencia de `canvas_item` incluye un ejemplo de función `light()` que tiene en cuenta el normal map:

```glsl
void light() {
    float cNdotL = max(0.0, dot(NORMAL, LIGHT_DIRECTION));
    LIGHT = vec4(LIGHT_COLOR.rgb * COLOR.rgb * LIGHT_ENERGY * cNdotL, LIGHT_COLOR.a);
}
```

- Definir `light()` reemplaza la función de luz incorporada, aunque esté vacía.
- `LIGHT` es la salida de color para esa luz; `LIGHT_COLOR` ya viene multiplicado por la textura si es un `PointLight2D`; `LIGHT_ENERGY` es la energía.
- Si no quieres que un objeto reciba luz, usa `render_mode unshaded`.
- No se encontró un tutorial específico de *dither* en los tutoriales revisados; el shader de luz pixelada de la Receta 9 es el ejemplo oficial más cercano para pixel art. Para efectos de luz personalizados, `light()` es el punto de entrada.

> **Fuente:** `tutorials/shaders/shader_reference/canvas_item_shader.rst` (“Light built-ins”); `tutorials/2d/2d_lights_and_shadows.rst` (shader de pixelado).

---

## 7. Animación y tweening

### 7.1 `Tween`: cuándo y cómo

`Tween` es un objeto ligero para interpolar propiedades numéricas cuando no conoces el valor final de antemano o quieres animar por código. Es más ligero que un `AnimationPlayer` y se usa “dispara y olvida”.

- Se crea con `create_tween()` (método de `Node`, queda ligado al nodo) o `get_tree().create_tween()` (no ligado; puede sobrevivir al nodo). **No** uses `Tween.new()` para animar: los creados manualmente son inválidos.
- Las animaciones se construyen encadenando `tween_property()`, `tween_method()`, `tween_callback()`, `tween_interval()` o `tween_subtween()`.
- Por defecto los tweeners se ejecutan **secuencialmente**. `.parallel()` o `set_parallel(true)` los hacen paralelos; `chain()` vuelve a encadenar después de un bloque paralelo.
- Por defecto: transición `TRANS_LINEAR`, ease `EASE_IN_OUT`, procesamiento en `_process` (`TWEEN_PROCESS_IDLE`) y pausa `TWEEN_PAUSE_BOUND`.
- Un `Tween` **no se reutiliza**: crea uno nuevo para cada reproducción. Si quieres interrumpir y reiniciar, guarda el tween y llama a `kill()`.
- No uses más de un tween sobre la misma propiedad del mismo objeto a la vez: el último creado gana.
- `set_loops(n)` repite `n` veces; `set_loops()` sin argumentos = infinito hasta `kill()` o liberación del nodo.
- `set_process_mode(Tween.TWEEN_PROCESS_PHYSICS)` lo hace correr tras pasos físicos en vez de frames de proceso.
- `set_pause_mode(Tween.TWEEN_PAUSE_BOUND / STOP / PROCESS)` controla la pausa.

**Transiciones:** `TRANS_LINEAR`, `TRANS_SINE`, `TRANS_QUINT`, `TRANS_QUART`, `TRANS_QUAD`, `TRANS_EXPO`, `TRANS_ELASTIC`, `TRANS_CUBIC`, `TRANS_CIRC`, `TRANS_BOUNCE`, `TRANS_BACK`, `TRANS_SPRING`.

**Eases:** `EASE_IN`, `EASE_OUT`, `EASE_IN_OUT`, `EASE_OUT_IN`.

```gdscript
# Ejemplo oficial de secuencia: rojo -> encoger -> liberar
var tween := get_tree().create_tween()
tween.tween_property($Sprite, "modulate", Color.RED, 1.0)
tween.tween_property($Sprite, "scale", Vector2.ZERO, 1.0)
tween.tween_callback($Sprite.queue_free)
```

```gdscript
# Secuencia con easing por tweener
var tween := create_tween()
tween.tween_property($Sprite, "modulate", Color.RED, 1.0).set_trans(Tween.TRANS_SINE)
tween.tween_property($Sprite, "scale", Vector2.ZERO, 1.0).set_trans(Tween.TRANS_BOUNCE)
tween.tween_callback($Sprite.queue_free)
```

- `tween_property(object, property, final_val, duration)`; `duration` en segundos.
- `PropertyTweener` encadena `set_trans()`, `set_ease()`, `set_delay()`, `from()`, `from_current()`, `as_relative()`.
- `set_ease`/`set_trans` a nivel de `Tween` afectan a los tweeners **añadidos después**, no a los anteriores.
- `tween_property(self, "scale", ...)` usa el nombre de la propiedad como string; para subpropiedades se usa la ruta de propiedad.

> **Fuente:** `classes/class_tween.rst` (descripción, “Methods”, constantes `TRANS_*`, `EASE_*`, `TWEEN_PROCESS_*`, `TWEEN_PAUSE_*`); `classes/class_scenetree.rst` (`create_tween()`); `classes/class_propertytweener.rst`.

### 7.2 Receta 12 — Tween de recogida (flotar + fade) y golpe (punch)

**Recogida con `Area2D`** (continúa la Receta 7; el `queue_free()` se retrasa hasta terminar el tween):

```gdscript
extends Area2D

var _taken: bool = false

func _ready() -> void:
    body_entered.connect(_on_body_entered)

func _on_body_entered(body: Node2D) -> void:
    if _taken or not body.is_in_group("player"):
        return
    _taken = true
    set_deferred("monitoring", false)  # no modificar el estado físico dentro del callback
    _play_pickup()

func _play_pickup() -> void:
    var tween := create_tween().set_parallel(true)

    var move := tween.tween_property(self, "position", position + Vector2(0.0, -24.0), 0.25)
    move.set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
    tween.tween_property(self, "modulate", Color(1.0, 1.0, 1.0, 0.0), 0.25)

    tween.chain().tween_callback(queue_free)
```

**Punch de golpe** en el nodo **visual** (`Sprite2D` o `Node2D` visual), nunca en el `CharacterBody2D` cuya forma de colisión no debe escalarse:

```gdscript
extends Node2D

var _punch_tween: Tween

func punch() -> void:
    if _punch_tween and _punch_tween.is_valid():
        _punch_tween.kill()
    scale = Vector2.ONE
    _punch_tween = create_tween()
    _punch_tween.set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
    _punch_tween.tween_property(self, "scale", Vector2(1.2, 0.85), 0.08)
    _punch_tween.tween_property(self, "scale", Vector2.ONE, 0.12)
```

- `set_parallel(true)` hace que posición y modulación se animen a la vez; `chain()` devuelve a la secuencia para liberar al final.
- `set_deferred("monitoring", false)` es importante: cambiar el estado de monitorización dentro de la señal `body_entered` puede dar error de física; diferirlo lo hace seguro.
- `queue_free` se pasa como `Callable`; el tween lo llama cuando terminan las animaciones paralelas.
- `punch()` reinicia la escala antes de animar para evitar acumulación de transformaciones.

> **Fuente:** `classes/class_tween.rst` (`set_parallel()`, `chain()`, `tween_property()`, `tween_callback()`, `kill()`, `is_valid()`); `classes/class_propertytweener.rst` (`set_trans()`, `set_ease()`); `tutorials/scripting/instancing_with_signals.rst` (uso de `queue_free()`); `tutorials/physics/using_area_2d.rst`. La combinación de efectos es una receta derivada con APIs documentadas.

### 7.3 `AnimationPlayer` básico

`AnimationPlayer` es el contenedor de animaciones con keyframes; un nodo puede tener muchas animaciones y transiciones. Se edita en el panel inferior: crea animaciones, añade pistas de propiedad (`position`, `modulate`, `frame`, etc.), keyframes y longitud.

- `AnimationPlayer` **hereda de `Node`, no de `Node2D`/`Node3D`**. No pongas nodos 2D/3D como hijos de él: no heredarán la transformación. Colócalo como hermano del `Sprite2D` o hijo del nodo raíz.
- `autoplay` (`StringName`, por defecto `&""`): nombre de la animación que se reproduce al cargar la escena; también se activa con **Autoplay on Load** en el editor.
- Las animaciones en bucle (loop) **no emiten** `animation_finished`; la señal viene de `AnimationMixer`.
- `play(name = &"", custom_blend = -1, custom_speed = 1.0, from_end = false)`, `play_backwards()`, `stop(keep_state = false)`, `pause()`, `seek(seconds, update = false, update_only = false)`.
- `current_animation` es de solo lectura en la práctica; para cambiarla, llama a `play()`.
- `speed_scale` acelera/ralentiza la reproducción.

### 7.4 Receta 13 — Controlar `AnimationPlayer` desde código

**Escena:** `Player` (`CharacterBody2D`) con hijos `Sprite2D`, `CollisionShape2D` y `AnimationPlayer` (hermano del sprite). Crea las animaciones `idle` (en bucle) y `attack` (sin bucle) con pistas sobre `Sprite2D`.

```gdscript
extends CharacterBody2D

@onready var anim: AnimationPlayer = $AnimationPlayer

func _ready() -> void:
    anim.animation_finished.connect(_on_animation_finished)
    anim.play("idle")

func attack() -> void:
    anim.play("attack")

func _on_animation_finished(anim_name: StringName) -> void:
    if anim_name == &"attack":
        anim.play("idle")
```

- `&"attack"` es un literal `StringName`; también puedes usar `"attack"` (se convierte).
- El orden típico es reproducir `idle` en `_ready()` o dejar `autoplay = "idle"` en el Inspector.
- Para animaciones de UI/partículas, `AnimationPlayer` puede animar cualquier propiedad; para animaciones procedurales dependientes de valores dinámicos, prefiere `Tween`.
- Si quieres transición suave entre animaciones, pasa `custom_blend` (segundos) a `play()`.

> **Fuente:** `tutorials/animation/introduction.rst` (“Create an AnimationPlayer node”, “Tutorial: Creating a simple animation”, “Autoplay on load”, “Animation Markers”); `classes/class_animationplayer.rst` (`play()`, `play_backwards()`, `stop()`, `pause()`, `seek()`, `autoplay`, `current_animation`, `speed_scale`); `classes/class_animationmixer.rst` (`animation_finished`).

---

## 8. Rendimiento y buenas prácticas

### 8.1 Medir primero, optimizar el cuello real

- La optimización debe basarse en mediciones: profiler integrado, profilers externos de CPU/GPU, monitor de FPS, binaria/búsqueda binaria para localizar qué consume.
- CPU y GPU trabajan en paralelo; el tiempo de frame lo determina el más lento. Optimizar la CPU cuando el cuello es la GPU no mejora el FPS.
- Godot no hace milagros con código GDScript pesado: el tutorial de optimización de CPU señala que GDScript prioriza facilidad de uso sobre rendimiento; si hay cálculos muy pesados, considera C#, C++ o hilos.
- No optimices a ciegas: el propio tutorial cita a Knuth y recomienda diseño performante sin micro-optimizaciones que compliquen el mantenimiento.

> **Fuente:** `tutorials/performance/general_optimization.rst` (“Measuring performance”, “Limitations”, “Principles”, “Appendix: Bottleneck math”); `tutorials/performance/cpu_optimization.rst` (“Languages”); `tutorials/performance/gpu_optimization.rst` (“Introduction”).

### 8.2 Nodos, `SceneTree` y acceso a nodos

- Cada nodo cuesta: `_process()` y `_physics_process()` se propagan por el árbol. El tutorial estima que el coste se nota en rangos de miles a decenas de miles de nodos, según plataforma; mide en tus plataformas objetivo.
- **Cachea nodos** con `@onready` y `$`/`%` en lugar de llamar a `get_node()` en `_process()`/`_physics_process()` o en bucles.
- Para muchos objetos simples (rejillas, tableros, barras, trails), **dibuja con `_draw()`** en un solo nodo en vez de crear cientos de nodos.
- Si un nodo no se usa temporalmente, considera **quitarlo del árbol** con `remove_child()` y reinsertarlo con `add_child()` en vez de solo ocultarlo o pausarlo: el tutorial señala que a veces da mucho mejor rendimiento. No se libera; conserva tu referencia.
- Reutiliza escenas y materiales; instancia y libera solo lo necesario.

> **Fuente:** `tutorials/performance/cpu_optimization.rst` (“SceneTree”); `tutorials/2d/custom_drawing_in_2d.rst` (“Introduction”); `tutorials/performance/gpu_optimization.rst` (“Reuse shaders and materials”).

### 8.3 `_process` vs `_physics_process`, `process_mode` y pausa

- `_process()`: frecuencia variable; úsalo para lógica visual/UI no física.
- `_physics_process()`: paso fijo; úsalo para cuerpos, raycasts, colisiones, movimiento con `move_and_slide()`.
- No ejecutes lógica pesada en ambos; si un nodo no necesita procesar, desactívalo con `set_process(false)` / `set_physics_process(false)` o `process_mode = Node.PROCESS_MODE_DISABLED`.
- `process_mode` enum: `PROCESS_MODE_INHERIT` (0, por defecto: hereda del padre; si nadie decide, usa el estado de pausa del `SceneTree`), `PROCESS_MODE_PAUSABLE` (1), `PROCESS_MODE_WHEN_PAUSED` (2), `PROCESS_MODE_ALWAYS` (3), `PROCESS_MODE_DISABLED` (4).
- Cuando `get_tree().paused = true`, los nodos pausables dejan de recibir `_process`, `_physics_process`, `_input` y `_input_event`, pero **las señales siguen funcionando**. La física se detiene; los servidores físicos pueden reactivarse con `set_active()`.
- Un menú de pausa debe tener `process_mode = PROCESS_MODE_ALWAYS` o `WHEN_PAUSED`; el juego, `PAUSABLE`.

```gdscript
extends Node

func _ready() -> void:
    process_mode = Node.PROCESS_MODE_ALWAYS

func _unhandled_input(event: InputEvent) -> void:
    if event.is_action_pressed("ui_cancel"):
        var tree := get_tree()
        tree.paused = not tree.paused
        get_viewport().set_input_as_handled()
```

> **Fuente:** `tutorials/scripting/idle_and_physics_processing.rst`; `tutorials/scripting/pausing_games.rst` (“Process Mode”, “Pause menu example”); `classes/class_node.rst` (`process_mode`, `PROCESS_MODE_*`, `set_process()`, `set_physics_process()`); `tutorials/inputs/inputevent.rst` (`ui_cancel`).

### 8.4 Límites y costes de CPU/GPU que conviene conocer

**Física**
- Tick por defecto: 60 Hz. `physics_ticks_per_second` controla cada cuánto se ejecuta `_physics_process()`; el coste de CPU escala aproximadamente con el tick. Por debajo de 30 Hz la física puede degradarse y el input se siente más lento. Si subes el tick, sube también `max_physics_steps_per_frame` o el juego se ralentizará al no poder simular todos los pasos.
- Formas simples y pocas por cuerpo; no escales formas; usa mallas/geometría simplificada para colisión; retira o reutiliza objetos fuera de vista; `TileMapLayer` está optimizado para muchos tiles.
- El tutorial recomienda mantener 60 Hz en juegos con movimiento en tiempo real; si hay jitter entre física y render, usa interpolación de física.

**GPU 2D**
- **Batching 2D:** el renderer agrupa elementos similares en una sola draw call; minimiza cambios de textura/material. Reutiliza materiales y shaders: menos materiales distintos = más rápido. Con miles de objetos, usa atlas de texturas.
- **Fill rate / transparencia:** los píxeles transparentes y el blending cuestan; cuanto más solapamiento transparente, peor, sobre todo en móvil. Reduce áreas transparentes y evita capas translúcidas innecesarias.
- **Luces y sombras:** luces más grandes iluminan más píxeles y cuestan más; `shadow_enabled` es caro; apaga sombras en luces/objetos que no las necesiten; `PCF13` es el filtro más caro y debe usarse en pocas luces; `PCF5` es intermedio; `NONE` es el más rápido. `DirectionalLight2D.max_distance` reduce sombras fuera de cámara.
- **Post-proceso** también es fill rate; actívalo con medida.
- **Partículas:** `GPUParticles2D` es la opción recomendada; `CPUParticles2D` puede ir mejor en equipos de gama baja o cuando la GPU es el cuello. Ajusta cantidad, `lifetime`, `fixed_fps` y visibilidad antes de multiplicar sistemas.
- **Renderers:** Forward+ es el de escritorio; Mobile para móviles; Compatibility para equipos antiguos/web. HDR 2D solo está en Forward+/Mobile; el glow 2D de alta calidad se apoya en HDR 2D. Algunas características (MSAA 2D, HDR) no están en Compatibility.
- **Uniformes de shader:** límite típico de 4096 `vec4` en escritorio y 1024 `vec4` en móvil; compacta datos en texturas si superas el límite.

> **Fuente:** `classes/class_projectsettings.rst` (`physics/common/physics_ticks_per_second`, `physics/common/max_physics_steps_per_frame`); `tutorials/performance/cpu_optimization.rst` (“Physics”, “SceneTree”); `tutorials/performance/gpu_optimization.rst` (“2D batching”, “Reuse shaders and materials”, “Post-processing and shadows”, “Transparency and blending”); `tutorials/2d/2d_lights_and_shadows.rst` (“Point lights”, “Setting up shadows”); `tutorials/2d/particle_systems_2d.rst` (“Particle nodes”); `tutorials/rendering/renderers.rst` (tabla comparativa); `tutorials/shaders/shader_reference/shading_language.rst` (“Uniform limits”).

### 8.5 Dibujo personalizado, partículas, tilemaps y parallax

**Dibujo personalizado (`CanvasItem._draw`)**

- `_draw()` se llama una sola vez; los comandos quedan cacheados. Si cambias un dato, llama a `queue_redraw()` en el mismo nodo para que se vuelva a llamar.
- Si necesitas redibujar cada frame, llama a `queue_redraw()` desde `_process(delta)`.
- Los comandos usan coordenadas locales del `CanvasItem`; puedes aplicar una transformación extra con `draw_set_transform()` o `draw_set_transform_matrix()`.
- Comandos comunes: `draw_texture()`, `draw_line()`, `draw_rect()`, `draw_circle()`, `draw_arc()`, `draw_polygon()`, `draw_colored_polygon()`, `draw_polyline()`, `draw_string()`.
- Cuando el ancho de una línea es impar (1, 3, …), el tutorial recomienda desplazar los puntos 0.5 píxeles para que la línea quede centrada; lo mismo aplica a `draw_rect()` con `filled = false`.

**Partículas 2D**

- `GPUParticles2D` se configura con `ParticleProcessMaterial`; `CPUParticles2D` tiene propiedades equivalentes en el nodo y se recomienda solo si hay una razón (gama baja/GPU limitada).
- `texture` acepta una textura simple o un flipbook (para flipbook, crea `CanvasItemMaterial`, activa **Particle Animation** y define H/Frames).
- `one_shot`: emite todas las partículas una vez y deja de emitir. `explosiveness` (0–1): 0 = intervalo regular, 1 = todas a la vez. `preprocess` simula segundos antes de dibujar (útil para llamas/humo al cargar escena). `randomness` se aplica como `initial_value = param_value + param_value * randomness`.
- `fixed_fps = 0` simula cada frame; un valor mayor reduce coste pero puede necesitar `interpolate`. `local_coords` decide si las partículas ya emitidas siguen al nodo.

**TileMaps**

- `TileMapLayer` está optimizado para dibujar gran cantidad de tiles; usa varias capas para fondo/foreground/colisión.
- La propiedad `rendering_quadrant_size` agrupa tiles en un `CanvasItem` para optimizar; no aplica si `y_sort_enabled` está activo (los tiles se agrupan por Y).
- `y_sort_enabled` + `y_sort_origin` permiten ordenar por Y en juegos top-down; el origen Y es el desplazamiento vertical del punto de ordenación.
- La navegación integrada del TileMap tiene limitaciones; el tutorial recomienda hornear una `NavigationRegion2D` para pathfinding de calidad.

**Parallax**

- Usa `Parallax2D` (recomendado sobre `ParallaxLayer`/`ParallaxBackground`), con `scroll_scale` por eje y `repeat_size` para repetición infinita. Coloca las texturas con su esquina superior izquierda en `(0, 0)` y ajusta el tamaño antes de fijar `repeat_size`.

> **Fuente:** `tutorials/2d/custom_drawing_in_2d.rst` (“Drawing”, “Updating”, “Coordinates and line width alignment”); `tutorials/2d/particle_systems_2d.rst` (“Particle nodes”, “Texture”, “Time parameters”, “Randomness”, “Fixed FPS”, “Local Coords”); `tutorials/2d/using_tilemaps.rst` (“Multiple TileMapLayers and settings”, “Rendering”, “Navigation”); `tutorials/2d/2d_parallax.rst` (“Getting started”, “Scroll scale”, “Infinite repeat”).

### 8.6 Receta 14 — Object pool de balas (patrón derivado)

El manual oficial menciona el *object pooling* como técnica (en C# para evitar pausas de GC y, en física, reutilizar objetos en vez de crearlos/destruirlos), pero no trae una receta completa de pool 2D. El siguiente patrón usa solo APIs documentadas: instancia una vez, desactiva/oculta y reutiliza. Úsalo solo si mediste que instanciar/liberar proyectiles es un cuello de botella.

**Escena `Bullet` (`bullet.tscn`):** `CharacterBody2D` con script `pooled_bullet.gd`, hijo `CollisionShape2D` y (opcional) `Sprite2D`. La bala debe tener `collision_mask` para chocar con paredes/enemigos.

```gdscript
# pooled_bullet.gd
extends CharacterBody2D
class_name PooledBullet

@export var speed: float = 900.0

@onready var _shape: CollisionShape2D = $CollisionShape2D

func _ready() -> void:
    deactivate()

func launch(start: Vector2, direction: Vector2) -> void:
    global_position = start
    rotation = direction.angle()
    velocity = direction.normalized() * speed
    visible = true
    _shape.set_deferred("disabled", false)
    set_physics_process(true)

func deactivate() -> void:
    velocity = Vector2.ZERO
    visible = false
    set_physics_process(false)
    _shape.set_deferred("disabled", true)

func _physics_process(delta: float) -> void:
    var collision := move_and_collide(velocity * delta)
    if collision:
        deactivate()
```

**Pool manager** (nodo en la escena principal; asigna `bullet_scene = bullet.tscn` en el Inspector):

```gdscript
# bullet_pool.gd
extends Node2D

@export var bullet_scene: PackedScene
@export var pool_size: int = 32

var _pool: Array[PooledBullet] = []
var _next: int = 0

func _ready() -> void:
    if bullet_scene == null:
        push_error("Asigna bullet_scene en el Inspector")
        return
    for i in pool_size:
        var bullet := bullet_scene.instantiate() as PooledBullet
        add_child(bullet)       # su _ready() llama a deactivate()
        _pool.append(bullet)

func spawn_bullet(start: Vector2, direction: Vector2) -> void:
    if _pool.is_empty():
        return
    var bullet := _pool[_next]
    _next = (_next + 1) % _pool.size()
    bullet.launch(start, direction)
```

- `deactivate()` desactiva el procesamiento físico y la forma de colisión (diferida para no modificarla durante el paso de física), y oculta el nodo.
- `launch()` reactiva la forma, el procesamiento, la visibilidad y la velocidad.
- El pool es un ring buffer: si todos están activos, reutiliza el más antiguo. Si necesitas balas que duren más que el pool, aumenta `pool_size` o comprueba si están activas antes de reutilizar.
- No liberes las balas con `queue_free()` mientras estén en el pool; se reutilizan hasta que se libera el manager.
- `queue_free()` sigue siendo correcto para objetos únicos (monedas, enemigos, efectos de un solo uso): encola la eliminación al final del frame, es seguro llamarlo varias veces y el nodo sigue accesible hasta que se libera.

> **Fuente:** `tutorials/performance/cpu_optimization.rst` (menciones a *object pooling* y reutilización de objetos físicos); `classes/class_node.rst` (`queue_free()`, `set_physics_process()`, `set_deferred()`); `classes/class_collisionshape2d.rst` (`disabled`); `classes/class_characterbody2d.rst` (`move_and_collide()`). El código completo del pool es un patrón derivado, no una receta textual del manual.

### 8.7 Receta 15 — Barra de vida con `_draw()` y `queue_redraw()`

**Escena:** un `Node2D` (o `Control`) con el script; colócalo como hijo del jugador o en un `CanvasLayer` de UI. Si lo usas como hijo del jugador, recuerda que `_draw()` usa coordenadas locales.

```gdscript
extends Node2D

@export var max_health: float = 100.0
@export var health: float = 100.0:
    set(value):
        health = clampf(value, 0.0, max_health)
        queue_redraw()

func _draw() -> void:
    var bar_size := Vector2(80.0, 8.0)
    draw_rect(Rect2(Vector2.ZERO, bar_size), Color(0.08, 0.08, 0.08, 0.85))

    var ratio := health / max_health if max_health > 0.0 else 0.0
    var fill_rect := Rect2(Vector2.ZERO, Vector2(bar_size.x * ratio, bar_size.y))
    draw_rect(fill_rect, Color(0.9, 0.2, 0.2))
```

- `_draw()` solo se ejecuta cuando hace falta; el setter de `health` llama a `queue_redraw()` para pedir un redibujado cuando cambia.
- `draw_rect(Rect2, Color, filled = true, width = -1.0, antialiased = false)`; la llamada con dos argumentos dibuja un rectángulo relleno.
- Si la barra va sobre el mundo y no debe girar con el jugador, ponla en un `CanvasLayer` o desactiva la herencia de transformación con un nodo separado.

> **Fuente:** `tutorials/2d/custom_drawing_in_2d.rst` (“Drawing”, “Updating”, “Coordinates and line width alignment”); `classes/class_canvasitem.rst` (`queue_redraw()`, `draw_rect()`). Receta derivada con API documentada.

---

## 9. Gotchas típicos (lista final)

1. **`_ready()` no es de padre a hijo.** Los hijos reciben `_ready()` antes que el padre (post-order). No leas datos inicializados por el padre desde `_ready()` del hijo; usa `call_deferred()` o espera un frame.
2. **`_process()` sí es de arriba a abajo** en el árbol (pre-order), con `process_priority` como override. No confundas ambos órdenes.
3. **`move_and_slide()` no acepta argumentos.** Usa `velocity` en px/s y el `delta` físico por su cuenta; llamarlo con `velocity * delta` como velocidad hace que el personaje se mueva 60 veces más lento (o más, según el tick).
4. **`move_and_collide()` sí necesita `velocity * delta`** y no desliza automáticamente; si no aplicas respuesta, los objetos se “pegan” a las paredes.
5. **Llamar `move_and_slide()` en `_process()`** produce velocidad incorrecta; hazlo en `_physics_process()`. En `_physics_process()` el `delta` es fijo (≈1/60 s por defecto), no el delta variable del render.
6. **Mover un `CharacterBody2D` con `position += ...`** ignora colisiones y puede atravesar paredes. Usa `velocity` + `move_and_slide()`/`move_and_collide()`.
7. **Poner `velocity = input * speed * delta`** antes de `move_and_slide()` es un error de unidades: `velocity` es px/s. El `delta` ya lo aplica `move_and_slide()`.
8. **Y crece hacia abajo.** Un salto hacia arriba es `velocity.y` negativo; `up_direction` por defecto es `Vector2(0, -1)`.
9. **`rotation` está en radianes.** Para grados usa `rotation_degrees` o `deg_to_rad()`/`rad_to_deg()`. `look_at()` apunta el eje +X local hacia el objetivo.
10. **`lerp(a, b, delta * k)` no es independiente del framerate en `_process()`.** Usa `weight = 1.0 - exp(-k * delta)` o `move_toward()` para velocidad constante. En `_physics_process()` el paso fijo hace aceptable `delta * k`, aunque la fórmula exponencial también sirve.
11. **`Input.get_vector()` ya limita la longitud a 1 y aplica una deadzone circular.** No sumes ejes a mano; la diagonal ya está limitada a longitud 1 y no hace falta normalizar el resultado.
12. **`Input.is_action_just_pressed()` frente a `event.is_action_pressed()`.** En `_input()`/`_unhandled_input()` consulta el evento; en `_physics_process()`/`_process()` consulta `Input`. `is_action_just_pressed()` puede devolver `true` aunque la tecla ya se haya soltado.
13. **`is_on_floor()` solo funciona si el cuerpo tiene colisión y `motion_mode = GROUNDED`** (por defecto). En top-down usa `MOTION_MODE_FLOATING`; allí no hay “suelo”.
14. **No escales formas de colisión.** Ajusta `size`, `radius` o `height` de la `Shape2D`; escalar el `CollisionShape2D` o el cuerpo puede dar resultados imprevisibles.
15. **Capas y máscaras no son lo mismo.** `collision_layer` = dónde estoy; `collision_mask` = qué escaneo. Si un área o rayo no detecta al jugador, revisa la máscara del detector y la capa del jugador.
16. **`get_slide_collision_count()` solo cuenta colisiones que cambiaron la dirección.** No esperes que enumere cada contacto o roce.
17. **Los `Area2D` no bloquean.** Si necesitas que el jugador se apoye o choque, usa `StaticBody2D`/`CharacterBody2D`/`TileMapLayer`; el área es para detección o modificación de física.
18. **Un `LightOccluder2D` sin `OccluderPolygon2D` no hace nada.** Activar `shadow_enabled` en la luz no basta; hay que añadir un oclusor con polígono. Las sombras solo aparecen dentro del alcance de la luz.
19. **No existe `Light2D.BLEND_MODE_MULTIPLY`.** Los modos son `ADD`, `SUB` y `MIX`. El oscurecimiento ambiental se logra con `CanvasModulate`.
20. **El fondo del viewport no se ilumina.** Si necesitas fondo iluminado, dibújalo con `Sprite2D`/`TileMapLayer`; si la UI no debe oscurecerse, ponla en un `CanvasLayer`.
21. **Las luces se calculan a la resolución del viewport; `Nearest` no las pixela.** Para pixel art, usa el shader de snap de `LIGHT_VERTEX`/`SHADOW_VERTEX`.
22. **`set_shader_parameter()` es sensible a mayúsculas y al nombre exacto del uniform.** Un material compartido cambia en todas las instancias que lo usan; para variar por instancia, usa `instance uniform`/`set_instance_shader_parameter()` o duplica el material.
23. **Los shaders con `hint_screen_texture` no se ven entre sí si se solapan.** El primer nodo copia la pantalla al back-buffer; los siguientes reutilizan esa copia. Usa `BackBufferCopy` entre ellos si necesitas encadenar efectos.
24. **`Tween.new()` no sirve para animar.** Crea tweens con `create_tween()` o `get_tree().create_tween()`. Un tween no se reutiliza; si relanzas, crea uno nuevo. No tengas dos tweens sobre la misma propiedad.
25. **`AnimationPlayer` es un `Node`, no un `Node2D`.** No pongas sprites/nodos 2D como hijos suyos; no heredarán la transformación. Las animaciones en bucle no emiten `animation_finished`.
26. **`queue_free()` no libera en el acto.** El nodo se borra al final del frame y sigue accesible hasta entonces; es seguro llamarlo varias veces. Para saber si ya está en cola, `is_queued_for_deletion()`. No liberes autoloads.
27. **`monitoring`/`disabled` no se cambian a pelo dentro de un callback de física.** Usa `set_deferred()` (como en las recetas de recogida y pool) para evitar errores de “physics space locked” o de modificación durante el flush de consultas.
28. **`randf()`, `randf_range()` y `randi_range()` tienen límites inclusivos, y el RNG se aleatoriza automáticamente al ejecutar el proyecto.** Para resultados reproducibles, llama a `seed(12345)` al inicio; para un generador independiente, usa `RandomNumberGenerator`. `randi()` devuelve `[0, 2^32 - 1]` y suele acotarse con `%`, pero `randi_range(from, to)` es más directo.
29. **`move_and_slide()` no es 100 % determinista entre máquinas/ejecuciones** (física de Godot); no bases la lógica de red o replays en que dos simulaciones coincidan exactamente.
30. **No llames a `get_gravity()` esperando la gravedad del proyecto si estás dentro de un `Area2D` que la sobrescribe sin querer:** el método devuelve la gravedad calculada de todas las fuentes, incluidas áreas. Es lo correcto en la mayoría de casos, pero tenlo en cuenta al depurar.

> **Fuentes:** los gotchas derivan de `tutorials/2d/2d_movement.rst`, `tutorials/physics/using_character_body_2d.rst`, `tutorials/physics/physics_introduction.rst`, `tutorials/physics/kinematic_character_2d.rst`, `tutorials/scripting/scene_tree.rst`, `tutorials/scripting/idle_and_physics_processing.rst`, `tutorials/2d/2d_lights_and_shadows.rst`, `tutorials/shaders/screen-reading_shaders.rst`, `classes/class_tween.rst`, `classes/class_animationplayer.rst`, `classes/class_globalscope.rst` y las referencias de clase citadas en cada sección.

---

## 10. Fuentes consultadas

Todas las rutas son del repositorio `godotengine/godot-docs`, rama `master` (consulta 2026-12-25):

**Tutoriales**
- `tutorials/2d/2d_movement.rst`
- `tutorials/2d/2d_lights_and_shadows.rst`
- `tutorials/2d/canvas_layers.rst`
- `tutorials/2d/2d_transforms.rst`
- `tutorials/2d/2d_parallax.rst`
- `tutorials/2d/custom_drawing_in_2d.rst`
- `tutorials/2d/particle_systems_2d.rst`
- `tutorials/2d/using_tilemaps.rst`
- `tutorials/2d/using_tilesets.rst`
- `tutorials/inputs/input_examples.rst`
- `tutorials/inputs/inputevent.rst`
- `tutorials/physics/physics_introduction.rst`
- `tutorials/physics/collision_shapes_2d.rst`
- `tutorials/physics/using_character_body_2d.rst`
- `tutorials/physics/kinematic_character_2d.rst`
- `tutorials/physics/ray-casting.rst`
- `tutorials/physics/using_area_2d.rst`
- `tutorials/shaders/your_first_shader/your_first_2d_shader.rst`
- `tutorials/shaders/introduction_to_shaders.rst`
- `tutorials/shaders/screen-reading_shaders.rst`
- `tutorials/shaders/custom_postprocessing.rst`
- `tutorials/shaders/shader_reference/canvas_item_shader.rst`
- `tutorials/shaders/shader_reference/shading_language.rst`
- `tutorials/math/vector_math.rst`
- `tutorials/math/matrices_and_transforms.rst`
- `tutorials/math/interpolation.rst`
- `tutorials/math/random_number_generation.rst`
- `tutorials/animation/introduction.rst`
- `tutorials/rendering/renderers.rst`
- `tutorials/rendering/hdr_output.rst`
- `tutorials/scripting/gdscript/static_typing.rst`
- `tutorials/scripting/gdscript/gdscript_basics.rst`
- `tutorials/scripting/idle_and_physics_processing.rst`
- `tutorials/scripting/scene_tree.rst`
- `tutorials/scripting/nodes_and_scene_instances.rst`
- `tutorials/scripting/scene_unique_nodes.rst`
- `tutorials/scripting/groups.rst`
- `tutorials/scripting/instancing_with_signals.rst`
- `tutorials/scripting/singletons_autoload.rst`
- `tutorials/scripting/pausing_games.rst`
- `tutorials/performance/general_optimization.rst`
- `tutorials/performance/cpu_optimization.rst`
- `tutorials/performance/gpu_optimization.rst`
- `tutorials/ui/gui_navigation.rst`

**Referencia de clases (firmas y valores por defecto)**
- `classes/class_input.rst`, `classes/class_inputmap.rst`, `classes/class_inputevent.rst`, `classes/class_inputeventkey.rst`, `classes/class_inputeventscreentouch.rst`, `classes/class_inputeventscreendrag.rst`
- `classes/class_characterbody2d.rst`, `classes/class_physicsbody2d.rst`, `classes/class_collisionshape2d.rst`, `classes/class_area2d.rst`, `classes/class_kinematiccollision2d.rst`, `classes/class_physicsrayqueryparameters2d.rst`, `classes/class_raycast2d.rst`, `classes/class_tilemaplayer.rst`
- `classes/class_camera2d.rst`, `classes/class_canvaslayer.rst`, `classes/class_node2d.rst`, `classes/class_canvasitem.rst`, `classes/class_node.rst`, `classes/class_scenetree.rst`, `classes/class_packedscene.rst`
- `classes/class_light2d.rst`, `classes/class_pointlight2d.rst`, `classes/class_directionallight2d.rst`, `classes/class_canvasmodulate.rst`, `classes/class_lightoccluder2d.rst`, `classes/class_occluderpolygon2d.rst`, `classes/class_gradienttexture2d.rst`, `classes/class_gradient.rst`
- `classes/class_shader.rst`, `classes/class_shadermaterial.rst`
- `classes/class_tween.rst`, `classes/class_propertytweener.rst`, `classes/class_animationplayer.rst`, `classes/class_animationmixer.rst`
- `classes/class_vector2.rst`, `classes/class_transform2d.rst`, `classes/class_globalscope.rst`, `classes/class_projectsettings.rst`, `classes/class_environment.rst`, `classes/class_viewport.rst`

**Aclaraciones de alcance**
- `Light2D.BLEND_MODE_MULTIPLY` no existe en la referencia actual: solo `ADD`, `SUB` y `MIX`. Se documenta explícitamente en §5.1 para evitar el error.
- El tutorial de luces 2D incluye el shader de pixelado de luz (Receta 9); no se encontró un tutorial dedicado a *dither* en los archivos revisados.
- Las recetas marcadas como “derivadas” (coyote time/jump buffer, top-down con aceleración, cámara independiente, InputMap por código, parpadeo procedural, flash, tween de recogida, barra de vida, object pool) usan únicamente clases, métodos y propiedades documentadas en los archivos citados; no introducen APIs de Godot 3.
