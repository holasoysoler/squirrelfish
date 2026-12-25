--lander
--step 2

function _init()
 g=0.025 --gravity
 make_player()
end

function _update()
 move_player()
end

function _draw()
 cls()
 draw_player()
end

function make_player()
 p={}
 p.x=60        --position
 p.y=8
 p.dx=0        --movement
 p.dy=0
 p.sprite=1
 p.alive=true
 p.thrust=0.075
end

function draw_player()
 spr(p.sprite,p.x,p.y)
end

function move_player()
 p.dy+=g --add gravity
	
 p.x+=p.dx --actually move
 p.y+=p.dy --the player
end