# The test version for the owner's laptop (never part of the real game)
A copy of the game named "Hearthwood Detail Test" (own save folder), with `gauge.gd` as an autoload: pictures a second, old or new models, and a speed test of about 45 seconds.
In the copy: the baked models of 0.10.2 in `models/old/` and their shader as `shaders/clay_old.gdshader`; `View.before` picks the folder in `baked()` and goes into the key of `_mesh`; `review/1..4.json` (villages 1, 2, 3, 5 of the 0.10.1 review build) are copied to `user://villages` on the first start; `opt.film` starts true.
