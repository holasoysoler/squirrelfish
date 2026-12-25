--more on tables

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
 if (e.x<0 or e.x>119 
  or e.y<0 or e.y>119) then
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