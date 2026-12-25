--game states

function _init() menu_init() end

function menu_init()
 _update=menu_update
 _draw=menu_draw
end

function menu_update()
 if (btnp(�)) game_init() --play the game
end

function menu_draw()
 print("menu!") --menu draw code
end
-->8
function game_init()
 _update=game_update
 _draw=game_draw
end

function game_update()
 if (btnp(�)) gameover_init() --game over
end

function game_draw()
 print ("game!") --game draw code
end
-->8
function gameover_init()
 _update=gameover_update
 _draw=gameover_draw
end

function gameover_update()
 if (btnp(�)) menu_init() --back to menu
end

function gameover_draw()
 print("game over!") --game over code
end