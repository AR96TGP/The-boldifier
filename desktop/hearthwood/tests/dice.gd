extends SceneTree
# Plays thousands of games of Five Roofs: is it fair, and how long does it take? godot --headless --path . -s tests/dice.gd
var bad := 0
func ok(c: bool, t: String) -> void: if not c: bad += 1; print("WRONG: ", t)
func one(who: String, s: int, mine: Array, clumsy := 0.0) -> Array: # [winner, turns, rolls]
	var g := Roofs.new(who, 10, mine, s); var turns := 0; var rolls := 0; var guard := 0
	while not g.over and guard < 900:
		guard += 1; if g.turn == 1 and g.rolls == 0: g.trick()
		var q := g.think()
		if g.turn == 0 and clumsy > 0 and q.do == "roll" and g.r.randf() < clumsy: q.keep = q.keep.filter(func(_i): return g.r.randf() > .4)
		if q.do == "stop": turns += 1
		if q.do == "roll": rolls += 1
		var before: Array = g.houses.duplicate(); g.act(q); ok(g.houses[0] <= 5 and g.houses[1] <= 5 and g.dice.size() in [4, 5, 6] and g.houses[0] >= before[0] - 1, "never more than five houses")
	ok(guard < 900, "every game ends"); return [g.winner, turns, rolls]
func _init() -> void:
	ok(Roofs.built([1, 1, 0, 1, 0, 3]) == 1 and Roofs.built([2, 2, 0, 2, 0, 0]) == 2 and Roofs.built([1, 1, 2, 0, 1, 1]) == 1 and Roofs.built([1, 1, 1, 0, 1, 2]) == 0 and Roofs.built([1, 1, 1, 0, 1, 2], true) == 1 and Roofs.built([0, 0, 6, 0, 0, 0]) == 1 and Roofs.built([0, 0, 6, 0, 0, 0], true) == 2 and Roofs.built([1, 1, 4, 0, 0, 0]) == 1, "what makes a house")
	var c := [0, 0, 0, 0, 0, 0]; var t := Roofs.new("fiddler", 10, [], 5)
	for i in 20000: t.rolls = 1; t.dice = [{"face": -1, "keep": false}]; t.roll(); c[t.dice[0].face] += 1
	ok(c.min() > 3100 and c.max() < 3560, "every face has the same chance: %s" % [c])
	var g := Roofs.new("ilse", 10, ["farmer"], 3); g.turn = 0; g.foxes[0] = 2; g.begin(); ok(g.dice.size() == 4 and g.can_help("farmer") == "", "two foxes take two dice"); g.help("farmer"); ok(g.dice.size() == 6 and g.can_help("farmer") != "", "the dog brings them back, once"); g.foxes[0] = 1; g.lantern[0] = true; g.begin(); ok(g.dice.size() == 6 and not g.lantern[0], "a lantern keeps a fox away, once")
	var N := 260; var part_ := int(OS.get_environment("PART")) if OS.has_environment("PART") else -1
	for who in Roofs.ORDER if part_ < 0 else [Roofs.ORDER[part_]]:
		for h in [["none", [], 0.0], ["three helpers", ["carpenter", "stonecutter", "baker"], 0.0], ["a beginner", ["carpenter"], .55]]:
			var n := [0, 0]; var turns := 0; var rolls := 0; var long := 0; for i in N: var q := one(who, i * 7 + 1, h[1], h[2]); n[q[0]] += 1; turns += q[1]; rolls += q[2]; long = maxi(long, q[1])
			var part: float = 100.0 * n[0] / N; print("%-12s %-14s you win %2d%%, %.1f turns, %.1f rolls, the longest %d turns" % [who, h[0], part, turns / float(N), rolls / float(N), long]); ok(part > 16 and part < 80, "nobody always wins against " + who)
	print("ALL GOOD" if bad == 0 else "%d WRONG" % bad); quit(1 if bad else 0)
