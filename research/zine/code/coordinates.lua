--pico-8 coordinates

function _init()
	col=1
end

function _update()

end

function _draw()
 cls()
 spr(2,0,0)
 spr(3,120,120)
	print("0,0",2,2,7)
	print("127,127",99,121,7)

	print("x=40      ",44,2,11)
	print("      y=40",44,2,12)

 print(" , ",34,32,7)
 print("x  ",34,32,11)
 print("  y",34,32,12)
	spr(1,40,40)

 print("x+32",60,37,11)
	spr(1,88,40)


	line (51,43,84,43,7)
	line (83,42,83,44,7)
	line (82,41,82,45,7)

	spr(1,40,88)
	spr(4,35,60,1,2)
	line (43,51,43,84,7)
	line (42,83,44,83,7)
	line (41,82,45,82,7)

end