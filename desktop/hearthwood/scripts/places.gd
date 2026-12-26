class_name Places
extends Node3D
# Life in the places behind the clouds: the person who asked you, animals, and everybody who comes to visit.
const AT := { # where they stand while they wait for help, and afterwards. x and z from the middle, y above the ground
	"oak": [Vector3(-.62, 0, 1.22), Vector3(-.62, 0, 1.22)], "stones": [Vector3(-.24, .05, .24), Vector3(-.24, .05, .24)], "spring": [Vector3(.62, 0, 1.18), Vector3(.62, 0, 1.18)], "glow": [Vector3(.30, 0, 1.38), Vector3(0, .04, .05)],
	"bees": [Vector3(.50, 0, .06), Vector3(.50, 0, .06)], "tower": [Vector3(.58, 0, 1.16), Vector3(0, 1.97, 0)], "stage": [Vector3(0, .36, -.34), Vector3(0, .36, -.34)], "ponies": [Vector3(0, 0, 1.38), Vector3(.10, 0, .62)],
	"orchard": [Vector3(-.28, 0, .30), Vector3(-.28, 0, .30)], "crystals": [Vector3(.30, 0, 1.05), Vector3(.30, 0, 1.05)], "giant": [Vector3(0, 0, 1.38), Vector3(-.20, .74, -.36)], "balloon": [Vector3(.72, 0, .98), Vector3(0, .22, .06)]}
const HERD := [Vector3(-.75, 0, .55), Vector3(.2, 0, .1), Vector3(-.6, 0, -.6), Vector3(.45, 0, .95)]
const STAYS := {"stage": [Vector2(-.58, .72), Vector2(.58, .72), Vector2(-.32, .72), Vector2(.32, .72), Vector2(-.58, 1.09), Vector2(.58, 1.09), Vector2(-.32, 1.09), Vector2(.32, 1.09)], "spring": [Vector2(-.30, .22), Vector2(.18, .12), Vector2(-.05, -.28), Vector2(-.48, -.12), Vector2(.98, -.72)]} # on the benches, and in the warm water
const DAY := {"ponies": [Vector2(-.75, 1.44), Vector2(.80, 1.44), Vector2(1.44, .30)], "stage": [Vector2(-.58, .72), Vector2(.32, .72), Vector2(.58, 1.09)], "bees": [Vector2(-1.30, .55), Vector2(1.36, .30), Vector2(.95, 1.10)], "orchard": [Vector2(-1.25, .75), Vector2(1.30, .55), Vector2(.10, 1.40)]}
const LAMP := {"oak": Vector3(0, .55, .75), "spring": Vector3(-.9, .45, .9), "tower": Vector3(-.58, .45, .9), "stage": Vector3(-.98, .45, .2), "crystals": Vector3(-1, .45, .8), "balloon": Vector3(.8, .45, .7)} # only where a lantern or a window really shines
const PACE := .85; const ROUND := 1.47
var view: View; var who := {}; var bees: MultiMesh; var birds: MultiMesh; var motes: MultiMesh; var _ways := {}; var _herd := {}; var _t := 0.0; var _m := 0; var glow: OmniLight3D; var shown := 0
func _init(w: View) -> void: view = w
func _ready() -> void:
	bees = view.many(view.model("bee"), 26, false, 1).multimesh; birds = view.many(view.model("bird"), 5, true, 1).multimesh; bees.visible_instance_count = 0; birds.visible_instance_count = 0
	var q := SphereMesh.new(); q.radius = .026; q.height = .052; q.radial_segments = 6; q.rings = 3; var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.vertex_color_use_as_albedo = true; q.material = m
	motes = MultiMesh.new(); motes.transform_format = MultiMesh.TRANSFORM_3D; motes.use_colors = true; motes.mesh = q; motes.instance_count = 110; motes.visible_instance_count = 0; var mi := MultiMeshInstance3D.new(); mi.multimesh = motes; mi.layers = 1; mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; mi.custom_aabb = AABB(Vector3(-60, -1, -60), Vector3(120, 9, 120)); add_child(mi)
	glow = OmniLight3D.new(); glow.light_color = Color(1, .82, .45); glow.omni_range = 1.5; glow.light_energy = 0; glow.visible = false; add_child(glow)
func near(c: Vector3) -> bool: return Vector2(c.x - view.at.x, c.z - view.at.z).length() < view.size * 1.35 + 3 # can you see it?
func _mote(p: Vector3, s: float, c: Color) -> void:
	if _m < motes.instance_count: motes.set_instance_transform(_m, Transform3D(Basis().scaled(Vector3.ONE * maxf(s, .001)), p)); motes.set_instance_color(_m, c); _m += 1
func frame(dt: float, go: float) -> void: # dt: always, go: stands still while the village does
	_t += go; _m = 0; var nb := 0; var nd := 0; var t := view.t; var lit := false; shown = 0
	for k in view.v.land.finds:
		var i: int = view.v.land.finds[k][0]; if view.v.mine[i] == 0: continue
		var o: Dictionary = view.v.the("find_" + k); if o.is_empty() or not view.nodes.has(o.id): continue
		var c := View.middle(o); var n: Node3D = view.nodes[o.id]; if not who.has(k): var p := Node3D.new(); add_child(p); view._mi("who_" + k, p); p.scale = Vector3.ONE * (1.05 if k == "giant" else 1.35); who[k] = p
		who[k].visible = n.visible and near(c); if not who[k].visible: continue
		shown += 1; var helped: bool = view.v.mine[i] > 1; _person(k, who[k], c, helped, t); var night := view.night
		match k:
			"oak":
				var s: Node3D = n.get_node_or_null("swing"); if s: s.rotation.z = sin(t * 1.7) * (.34 if s.has_node("kid") and s.get_node("kid").visible else .07); _kid(s, helped and view.v.mine[i] == 3 and view.v.clock > .07 and view.v.clock < .74)
				for j in 5: # they live up there
					var a := t * (.55 + .06 * j) + j * 1.9; var r := 1.15 + .45 * sin(t * .21 + j * 2.3); var flap := sin(t * 13 + j * 2) * (.5 + .5 * sin(t * .8 + j)); var up := smoothstep(.75, .35, night); birds.set_instance_transform(nd, Transform3D(Basis(Vector3.UP, -a + PI) * Basis(Vector3.BACK, -.3) * Basis.from_scale(Vector3(1.15 * (1 - .18 * absf(flap)), 1.15 * (1 + 2.2 * maxf(0, flap)), 1.15) * maxf(up, .001)), c + Vector3(cos(a) * r, 2.75 + .5 * sin(t * .4 + j * 1.7), sin(a) * r))); nd += 1
			"bees":
				for j in 26: var a := t * (1.1 + .13 * (j % 5)) + j * 2.4; var h := Vector3([-.45, .15, .75, 0.0][j % 4], .55, [-.5, -.72, -.45, .6][j % 4]); var r := .22 + .25 * absf(sin(t * .37 + j)); bees.set_instance_transform(nb, Transform3D(Basis(Vector3.UP, -a + PI).scaled(Vector3.ONE * maxf(.001, 1.5 * (1 - smoothstep(.2, .6, night)))), c + h + Vector3(cos(a) * r, .12 * sin(t * 3 + j * 1.3), sin(a) * r))); nb += 1
			"giant": var b: Node3D = n.get_child(0); var s := sin(t * (1.5 if helped else .9)); b.scale = Vector3(1 + .004 * s, 1 + .03 * s, 1 + .004 * s); if helped: who[k].position.y = .74 * (1 + .03 * s) + absf(sin(t * 5)) * .05 * float(sin(t * .7) > .2)
			"balloon": var s: Node3D = n.get_node_or_null("air"); if s: s.rotation = Vector3(.018 * sin(t * .5), 0, .022 * sin(t * .37 + 1)); if helped: who[k].transform = Transform3D(Basis(Vector3.UP, sin(t * .3) * 1.3).scaled(Vector3.ONE * 1.2), c + s.basis * AT.balloon[1])
			"ponies": if helped: _ponies(n, go)
			"glow": for j in 26: var f := fmod(t * .07 + j * .173, 1.0); var a := j * 2.4 + t * .1; _mote(c + Vector3(cos(a) * (.3 + 1.25 * fmod(j * .618, 1.0)), .1 + f * 1.3, sin(a) * (.3 + 1.25 * fmod(j * .618, 1.0))), 1.3 * night * sin(f * PI), [Color(.25, 1.15, .95), Color(.35, .50, 1.35), Color(1.25, .38, .80)][j % 3])
			"crystals": for j in 9: var f := fmod(t * .45 + j * .37, 1.0); var p: Vector3 = [Vector3(0, 1.4, -.25), Vector3(.36, 1.0, -.2), Vector3(-.36, 1.05, -.18), Vector3(.05, .7, .1), Vector3(-.2, .8, -.55), Vector3(.3, .85, -.6), Vector3(-.75, .5, .15), Vector3(.88, .55, 0), Vector3(-.7, .5, -.6)][(j + int(t * .45 + j * .37) * 4) % 9]; _mote(c + p + Vector3(.03 * j - .12, .05, .08), (.9 + .7 * night) * pow(sin(f * PI), 6), Color(.75, .95, 1.5))
			"orchard": if helped: for j in 18: var f := fmod(t * (.06 + .01 * (j % 4)) + j * .137, 1.0); var a := j * 2.4 + f; _mote(c + Vector3(cos(a) * (.5 + .8 * fmod(j * .618, 1.0)) + f * .5, 1.15 * (1 - f) + .03, sin(a) * (.5 + .8 * fmod(j * .618, 1.0)) + sin(t + j) * .06), 1.1 * smoothstep(0, .08, f) * (1 - smoothstep(.92, 1, f)), Color(1, .93, .94) * lerpf(1.0, .5, night))
			"stones": # in the evening one after the other lights up, as if somebody played on them
				var e := smoothstep(.66, .68, view.v.clock) * (1 - smoothstep(.90, .92, view.v.clock)); if view.v.mine[i] == 3 and e > 0 and view.v.clock > .6: var beat := t / .72; var f := fmod(beat, 1.0); var s := (int(beat) * 3 + int(beat / 7) * 2) % 7; glow.position = view.stone_at(s) + (view.cam.position - view.at).normalized() * .35 + Vector3(0, .55, 0); glow.light_energy = 1.15 * e * sin(f * PI); lit = true; for j in 10: var g := fmod(beat * .25 + j * .1, 1.0); var q := view.stone_at((s + j * 2) % 7); _mote(q + Vector3(sin(j + t) * .1, 1.1 + g * .9, cos(j * 2 + t) * .1), e * sin(g * PI), Color(1.35, .85, .22))
	glow.visible = lit; bees.visible_instance_count = nb; birds.visible_instance_count = nd; motes.visible_instance_count = _m
func _person(k: String, p: Node3D, c: Vector3, helped: bool, t: float) -> void:
	var at: Vector3 = AT[k][int(helped)]; var hop := absf(sin(t * 6)) * .07 * float(fmod(t + AT.keys().find(k) * .7, 3.4) < 1.05) if not helped else absf(sin(t * 3.2)) * .012; var yaw := PI / 4 - view.yaw * float(not helped) + sin(t * .6) * .25; var lean := sin(t * 6) * .10 * float(hop > .012) if not helped else sin(t * 1.3) * .03
	if helped:
		match k:
			"tower": var a := t * .22; at += Vector3(cos(a) * .34, 0, sin(a) * .34); yaw = PI / 2 - a # he keeps watch on all sides
			"stage": at.x = .5 * sin(t * .55); yaw = sin(t * .9) * .6; lean = .16 * sin(t * 2.6) # tonight, as always, he dies three times
			"stones", "glow": yaw = t * .35
			"crystals": lean = 0.0; p.rotation = Vector3(-.12 + .22 * absf(sin(t * 3.4)), PI, 0); p.position = c + at; return # tap, tap, tap
	p.position = c + at + Vector3(0, hop, 0); p.rotation = Vector3(0, yaw, lean)
func _kid(s: Node3D, there: bool) -> void: # somebody is always on the swing
	if not s.has_node("kid"): var n := Node3D.new(); n.name = "kid"; s.add_child(n); view._mi("villager_3", n); n.position = Vector3(0, -1.39, 0); n.rotation.y = PI / 2; n.scale = Vector3.ONE * .8
	s.get_node("kid").visible = there
func _ponies(n: Node3D, go: float) -> void: # a few steps, a bite of grass, a few steps
	for i in 4:
		var p: Node3D = n.get_node_or_null("pony%d" % i); if p == null: continue
		var s: Array = _herd.get(i, [HERD[i], 2.0 + i * 2.3]); var to: Vector3 = s[0]; var way := to - p.position
		if way.length() > .05: var step := minf(way.length(), go * .34); p.position += way.normalized() * step; p.rotation.y = lerp_angle(p.rotation.y, atan2(way.x, way.z), minf(1, go * 5)); p.position.y = absf(sin(_t * 9 + i)) * .025; p.rotation.x = 0
		else:
			s[1] -= go; p.position.y = 0; p.rotation.x = .16 * smoothstep(-.2, .6, sin(_t * .8 + i * 2)) # the head goes down
			if s[1] <= 0: for tries in 12: var q := Vector3(randf_range(-1.02, 1.02), 0, randf_range(-1.0, 1.0)); if (q.z > -.15 or q.x < -.25) and not (q.x > .5 and q.z > .35) and (q - AT.ponies[1]).length() > .4 and not range(4).any(func(j): return j != i and (_herd.get(j, [HERD[j]])[0] - q).length() < .5): s = [q, randf_range(3, 9)]; break
		_herd[i] = s
# ---- visitors: they come over the grass from the village, walk around the place to their spot, stay, and go home again
func ring(k: String, a: float) -> Vector2: var r := ROUND if k != "ponies" else 1.45 / maxf(absf(cos(a)), absf(sin(a))); return Vector2(cos(a), sin(a)) * r
func _way(k: String, o: Dictionary) -> Array: # from which side they come, and from how far: [angle, distance]
	if _ways.has(k) and _t - _ways[k][2] < 4 and _t >= _ways[k][2]: return _ways[k]
	var v := view.v; var c := View.middle(o); var home := Vector2(v.land.start.x - c.x, v.land.start.y - c.z).normalized(); var best := [0.0, 0.0, _t]; var top := -99.0
	for i in 16:
		var a := TAU * i / 16; var d := Vector2(cos(a), sin(a)); var far := 1.6; var score := home.dot(d) * 1.6
		while far < 6.2:
			var x := floori(c.x + d.x * far + Defs.MID); var y := floori(c.z + d.y * far + Defs.MID)
			if not Village.inside(x, y) or v.is_water(x, y) or v.mine[Land.piece(x, y)] != 3 or v.bld[y * Defs.MAP + x] and v.bld[y * Defs.MAP + x] != o.id or view.wild_at(x, y) in ["tree", "rock"]: break
			if v.road[y * Defs.MAP + x]: score += 1.2; far += .4; break # up to the next road
			far += .4
		score += far * .8; if top < score: top = score; best = [a, far, _t]
	_ways[k] = best; return best
func _along(k: String, w: Array, to: Vector2, s: float, side: float) -> Array: # where you are after s steps on the way in: [place, how long the way is]
	var a: float = w[0]; var b := atan2(to.y, to.x); var turn := wrapf(b - a, -PI, PI); var out := Vector2(cos(a), sin(a)); var l1 := maxf(0, w[1] - ROUND); var l2 := absf(turn) * ROUND; var e := ring(k, b); var l3 := (to - e).length()
	if s < l1: return [out * (w[1] - s) + out.orthogonal() * side * minf(1, s) * clampf(l1 - s, 0, 1), l1 + l2 + l3]
	if s < l1 + l2: return [ring(k, a + turn * (s - l1) / l2), l1 + l2 + l3]
	return [e.lerp(to, clampf((s - l1 - l2) / maxf(l3, .001), 0, 1)), l1 + l2 + l3]
func people(n: Array) -> void: # n: how many of every kind walk about already
	var v := view.v; if v.pop < 1: return
	for k in v.land.finds:
		if v.mine[v.land.finds[k][0]] != 3: continue
		var o: Dictionary = v.the("find_" + k); if o.is_empty(): continue
		var c := View.middle(o); if not near(c): continue
		var f: Dictionary = Defs.B[o.type]; var w := _way(k, o); var now := v.clock
		if f.has("eve") or f.has("morn"):
			var from := .655 if f.has("eve") else .045; var till := .885 if f.has("eve") else .222; var l: Array = STAYS.get(k, []); var many := mini(l.size() if not l.is_empty() else (10 if k == "glow" else 7), ceili(v.pop / 10.0))
			for i in many:
				var to: Vector2 = l[i] if not l.is_empty() else Vector2.from_angle(TAU * i / 7.0 + .25 + PI / 7) * 1.32; if k == "glow": to = Vector2.from_angle(TAU * i / many + view.t * .22) * 1.42
				var way: float = _along(k, w, to, 0, 0)[1]; var come := (now - from - i * .0028) * Defs.DAY_SECONDS * PACE; var go := way - (now - till - i * .0022) * Defs.DAY_SECONDS * PACE; _one(n, k, o, c, w, to, minf(come, go), way, i, k, go < way)
		var day := smoothstep(.075, .10, now) * (1 - smoothstep(.60, .64, now)); if day <= 0: continue
		for i in mini(3, ceili(v.pop / 25.0)): # by day somebody drops by now and then
			var to: Vector2 = DAY[k][i] if DAY.has(k) else Vector2.from_angle(.75 + i * .82) * 1.40; var way: float = _along(k, w, to, 0, 0)[1]; var there := 24.0 + 9 * i; var all := way * 2 / PACE + there + 14 + 11 * i; var s := fmod(v.played + o.id * 13.7 + i * 31, all); _one(n, k, o, c, w, to, minf(s * PACE, way * 2 + there * PACE - s * PACE), way, i + 4, "", s * PACE > way + there * PACE, day)
func _one(n: Array, k: String, o: Dictionary, c: Vector3, w: Array, to: Vector2, s: float, way: float, i: int, party: String, home := false, size := 1.0) -> void:
	if s <= 0: return
	var kind: int = (i * 3 + o.id) % 8; if n[kind] >= 40: return
	var side := .16 * float(i % 3 - 1); var p: Vector2 = _along(k, w, to, s, side)[0]; var y := 0.0; var yaw := atan2(-p.x, -p.y); var lean := 0.0; var t := view.t; var there := s >= way
	if not there: var q: Vector2 = _along(k, w, to, s + .08, side)[0]; var d := (q - p) * (-1.0 if home else 1.0); yaw = atan2(d.x, d.y); y = absf(sin(s * 13)) * .025; lean = sin(s * 13) * .09
	elif party == "glow": yaw += PI / 2 + .3 * sin(t * 2 + i); y = absf(sin(t * 5.4 + i * .5)) * .07; lean = sin(t * 5.4 + i) * .13
	elif party == "stones": y = absf(sin(t * 2.2 + i)) * .015; lean = sin(t * 2.18) * .10
	elif party == "stage": yaw = PI; y = absf(sin(t * 7 + i)) * .05 * float(sin(t * .6 + i * .4) > .55) # they clap
	elif party == "spring": yaw += sin(t * .4 + i) * .8
	else: yaw += sin(t * .5 + i * 2) * .5; y = absf(sin(t * 5 + i)) * .03 * float(sin(t * .45 + i * 2) > .75)
	if party == "spring" and Vector2(to.x + .08, to.y - .04).length() < .7: y -= .115 * clampf(1 - (p - to).length() * 3, 0, 1) - .012 * sin(t * 1.6 + i) # up to the shoulders
	view.crowd[kind].set_instance_transform(n[kind], Transform3D((Basis(Vector3.UP, yaw) * Basis(Vector3.BACK, lean)).scaled(Vector3.ONE * maxf(.001, clampf(s * 3, 0, 1) * size * (.72 if i % 4 == 2 else 1.0))), c + Vector3(p.x, y, p.y))); n[kind] += 1
