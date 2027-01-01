class_name Sound
extends Node
# Everything you hear: small sounds, the places around you, and music that belongs to where you are.
const LOUD := {"b_wine": .55, "b_glass": .5, "b_stage": .5, "b_flow": .5, "b_book": .6, "b_orange": .5, "b_clock": .5, "b_mug": .55, "b_fair": .42, "b_bath": .5, "b_bread": .55, "b_wings": .45, "b_sing": .42, "b_pump": .5, "empire": .9, "marble": .7, "slab": .8, "tap": .7, "stair": .7, "level": .4, "brick": .35, "done": .5, "sand": .6, "chisel": .6, "vine": .6, "fire": .5, "heavy": .7, "tiles": .55,
	"click": .45, "page": .6, "turn": .5, "pick": .6, "nope": .5, "melt": .55, "coins": .6, "goal": .55, "rank": .8, "road": .8, "chop": .7, "garden": .7, "bell": .35, "rooster": .16, "demolish": .7, "drop_light": .7, "drop_mid": .9, "drop_heavy": 1.0, "join": .95, "story": .8,
	"b_home": .42, "b_farm": .5, "b_craft": .42, "b_water": .5, "b_folk": .3, "deco": .5, "demolish_big": .85, "block": .95, "brush": .5, "law": .5, "gift": .5, "full": .6, "found": .55, "unlock": .7, "riser": .62, "knock": .5, "letter": .55, "sail": .55, "horn": .3, "cart": .42, "star": .5, "shutter": .6, "acorns": .6,
	"clouds": .8, "newland": .8, "note": .6, "pony": .6, "giant": .8, "tickle": .6, "pour": .55, "buzz": .45, "chime": .55, "whistle": .4, "dig": .7, "hammer": .55, "rock": .65, "seeds": .6, "spring": .65, "timber": .75, "card": .75, "flip": .55, "tuck": .55, "herald": .75, "sit": .5, "shake": .7, "dice_1": .85, "dice_2": .85, "die": .5, "roof": .8, "fox": .4, "foxes": .6, "lantern": .7, "gust": .7, "helper": .3, "caught": .5, "bowl": .6, "laugh": .4, "win": .8, "lose": .6, "friends": .7, "wonder": .8}
const HELLO := {"vineyard": "b_wine", "wineestate": "b_wine", "winecellar": "b_wine", "glass": "b_glass", "lanternhouse": "b_glass", "lampbazaar": "b_glass", "theatre": "b_stage", "aqueduct": "b_flow", "library": "b_book", "scholar": "b_book", "healing": "b_book", "orchard": "b_orange", "orangecourt": "b_orange", "marmalade": "b_orange", "clockmaker": "b_clock", "brewery": "b_mug", "fairground": "b_fair", "greatbaths": "b_bath", "rockbaths": "b_bath", "breadhall": "b_bread", "cakehouse": "b_bread", "granary": "b_farm", "butterflies": "b_wings", "musichall": "b_sing", "windpump": "b_pump", "millhouse": "b_farm"} # the buildings of the empire say something of their own
const PUT := {"firebowl": "fire", "mosaic": "tiles", "marblecolumn": "heavy", "marblebench": "heavy", "goldhorse": "heavy", "victoryarch": "heavy"} # and so do its decorations
const LOOPS := {"city": .5, "falls": .7, "river": .9, "birds": .5, "crickets": .55, "village": .55, "tavern": .8, "feast": .6, "wind": .9}
const QUIET := {"rank": 3.6, "empire": 6.0, "marble": 3.0, "win": 5.0, "lose": 4.5, "friends": 5.0, "wonder": 7.5, "riser": 2.3, "herald": 3.2, "clouds": 2.5, "newland": 4.0, "note": 1.2} # while these play, the music steps back
const TOP := 2.1 # seconds until the riser is at its top
const PAUSE := {"title": 14.0, "tavern": 2.5, "feast": 1.5} # and the village has long pauses
const STEPS := [0.0, .35, .7, 1.0] # off, quiet, normal and loud, from before there were sliders
const LIFE := ["bell", "rooster", "sail", "horn", "cart", "buzz", "gust", "fox", "foxes", "pony", "laugh", "giant", "helper"] # what belongs to nature and the village, and not to what you do yourself
static func loud(opt: Dictionary, k: String) -> float: # 0 to 1, with the slider for everything
	var was: String = "music" if k == "v_music" else "sounds"; return float(opt.get(k, STEPS[clampi(int(opt.get(was, 2)), 0, 3)] * 100.0)) * float(opt.get("all", 100.0)) / 10000.0
func tune_to(opt: Dictionary) -> void: music = loud(opt, "v_music"); nature = loud(opt, "v_nature"); work = loud(opt, "v_work")
var music := .7; var nature := .7; var work := .7; var at := "title"; var _pool: Array[AudioStreamPlayer] = []; var _loops := {}; var _song: AudioStreamPlayer; var _wait := 1.0; var _last := ""; var _clock := .3; var _hush := 0.0; var _later := []; var _said := {}; var _now := 0.0; var log := []; var breeze := 0.0 # how hard the wind blows around your pinwheel
func _ready() -> void:
	for i in 20: var p := AudioStreamPlayer.new(); add_child(p); _pool.append(p)
	for k in LOOPS: var p := AudioStreamPlayer.new(); var s: AudioStreamOggVorbis = load("res://sounds/%s.ogg" % k); s.loop = true; p.stream = s; p.volume_linear = 0; add_child(p); _loops[k] = p
	_song = AudioStreamPlayer.new(); _song.finished.connect(func(): _wait = PAUSE.get(at, randf_range(25, 55))); add_child(_song)
func play(k: String, loud_ := 1.0, pitch := 1.0) -> void:
	log.append(k); if log.size() > 60: log.pop_front()
	var most := nature if k in LIFE else work; if most <= 0: return
	_hush = maxf(_hush, QUIET.get(k, 0.0))
	for p in _pool:
		if not p.playing: p.stream = load("res://sounds/%s.ogg" % k); p.volume_linear = LOUD.get(k, .8) * loud_ * most; p.pitch_scale = pitch if QUIET.has(k) else pitch * randf_range(.96, 1.04); p.play(); return
func later(t: float, f: Callable) -> void: _later.append([t, f])
func soon(t: float, k: String, loud := 1.0, pitch := 1.0) -> void: later(t, func(): play(k, loud, pitch))
func rise(k: String, f: Callable) -> void: # it builds up, and at the top comes what you waited for
	play("riser"); later(TOP, func(): play(k); f.call())
func rarely(k: String, t: float, loud := 1.0) -> void: # ten houses in a row don't ring ten times
	if _now - _said.get(k, -99.0) < t: return
	_said[k] = _now; soon(.42, k, loud)
func forget() -> void: _later.clear() # another village
func drop(weight: float) -> void: play("drop_light" if weight < .32 else ("drop_mid" if weight < .74 else "drop_heavy"), .6 + weight * .4, 1.12 - weight * .2)
func voice(o: Dictionary) -> void: # a new building says what it is
	var b: Dictionary = Defs.B[o.type]; var c: String = b.get("cat", ""); var k := "b_folk" if b.get("joy", 0) >= 3 or b.has("smile") or b.has("eve") or b.has("morn") else ""
	if HELLO.has(o.type): k = HELLO[o.type]
	elif o.type == "house": k = "b_home"
	elif o.type in ["well", "fishing", "port"]: k = "b_water"
	elif c in ["food", "crafts"]: k = "b_farm" if c == "food" else "b_craft"
	if k != "": rarely(k, 2.6)
func _tune(v: Village) -> String: # what is played here, at this time of day
	if at != "village": return "music_" + at
	if v.phase >= 9: # an empire has its own songs, and in the morning sometimes an old one from the village
		if v.clock > .74 and v.clock < .97: return "music_empire_night"
		if v.clock > .58 and v.clock <= .74: return "music_empire_evening"
		return {"music_empire_day": "music_empire_noon", "music_empire_noon": "music_morning"}.get(_last, "music_empire_day")
	if v.clock > .74 and v.clock < .97: return "music_night"
	if v.clock > .58 and v.clock <= .74: return "music_evening"
	return "music_morning" if _last != "music_morning" else "music_afternoon"
func frame(dt: float, v: Village, view: View, calm: bool, where := "village") -> void: # calm: a page is open, or the game waits
	_now += dt; var due := _later.filter(func(q): q[0] -= dt; return q[0] <= 0)
	if not due.is_empty():
		_later = _later.filter(func(q): return q[0] > 0)
		for q in due: q[1].call()
	if where == "village" and v.feast.get("on", false): where = "feast"
	if where != at: at = where; _wait = .4 if at != "village" else 9.0 # the old song fades out, the new one begins
	var inside := at == "tavern"; var near := 0.0; var n := 0 # how much water you see
	for z in range(-3, 4): for x in range(-3, 4): n += 1; if v.land.at(v.land.d, view.at.x + x * view.size * .16, view.at.z + z * view.size * .16) < 0: near += 1
	var close := clampf(1.25 - view.size / 19.0, .3, 1.0); var night := view.night; var want := {"river": sqrt(near / n) * close, "birds": (1 - night) * (.55 + .45 * close), "crickets": night, "village": minf(1, v.pop / 60.0) * close * (1 - .75 * night) * (.5 if v.phase >= 9 else 1.0), "city": minf(1, v.pop / 1200.0) * close * (1 - .7 * night) if v.phase >= 9 else 0.0, "falls": _falls(v, view) * close, "feast": .55 + .45 * close if at == "feast" else 0.0, "tavern": 0.0, "wind": breeze}
	if inside: for k in want: want[k] = 1.0 if k == "tavern" else 0.0
	for k in _loops:
		var p: AudioStreamPlayer = _loops[k]; var to: float = want[k] * LOOPS[k] * nature * (.45 if calm and not inside else 1.0); p.volume_linear = move_toward(p.volume_linear, to, dt * .5)
		if p.volume_linear > .002 and not p.playing: p.play(randf() * 15)
		elif p.volume_linear <= .002 and p.playing: p.stop()
	if _clock < .74 and v.clock >= .74 and v.clock < .8 and v.pop > 0: play("bell", .5 if inside else 1.0)
	if _clock > .9 and v.clock < .1 and v.pop > 0: play("rooster", .5 if inside else 1.0)
	_clock = v.clock; _hush = maxf(0, _hush - dt)
	if music <= 0:
		if _song.playing: _song.stop()
		_wait = 2; return
	var gone := _song.playing and not _fits(_last); var full: float = .5 * music
	_song.volume_linear = move_toward(_song.volume_linear, 0.0 if gone else (full * .18 if _hush > 0 else full), dt * (.45 if gone or _hush > 0 else .3))
	if gone and _song.volume_linear <= .001: _song.stop() # stop() does not say "finished"
	if not _song.playing:
		_wait -= dt
		if _wait <= 0: _last = _tune(v); _song.stream = load("res://sounds/%s.ogg" % _last); _song.volume_linear = 0; _song.play(); _wait = 30
func _falls(v: Village, view: View) -> float: # how near a canal falls down from a floor
	var most := 0.0; if v.lofts == 0: return most
	for q in view.ways.drops: most = maxf(most, 1.0 - Vector2(q.x - view.at.x, q.z - view.at.z).length() / maxf(5.0, view.size * .7))
	return most
func _fits(k: String) -> bool: return k == "music_" + at or (at == "village" and not k.trim_prefix("music_") in PAUSE)
