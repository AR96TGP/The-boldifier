# New land: a first picture, not in the game yet
Clay clouds lie over every piece you don't own (24 by 24 squares, 12 pieces around the village). They drift away when you earn a piece, and behind them is something to find.
`bigger-land.diff` makes the land 108 wide in a copy of the game, `big.gd` takes the pictures (`PART=1 SIZE=36 SHOTS=folder`). The copy also needs `limits/global_shader_variables/buffer_size=524288`. Before this goes into the game it has to be tested for speed.
