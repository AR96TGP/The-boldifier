class_name Sound
extends Node
# Everything you hear: small sounds, the river and the birds around you, and calm music with long pauses.
const LOUD := {"click": .45, "page": .6, "turn": .5, "pick": .6, "nope": .5, "melt": .55, "coins": .6, "goal": .55, "rank": .8, "road": .8, "chop": .7, "garden": .7, "bell": .35, "rooster": .16, "demolish": .7, "drop_light": .7, "drop_mid": .9, "drop_heavy": 1.0, "join": .95, "story": .8}
const LOOPS := {"river": .9, "birds": .5, "crickets": .55, "village": .55}
const STEPS := [0.0, .35, .7, 1.0]; const STEP_NAMES := ["Off", "Quiet", "Normal", "Loud"]
var music := 2; var sounds := 2; var _pool: Array[AudioStreamPlayer] = []; var _loops := {}; var _song: AudioStreamPlayer; var _wait := 5.0; var _last := ""; var _clock := .3; var log := []
func _ready() -> void:
	for i in 12: var p := AudioStreamPlayer.new(); add_child(p); _pool.append(p)
	for k in LOOPS: var p := AudioStreamPlayer.new(); var s: AudioStreamOggVorbis = load("res://sounds/%s.ogg" % k); s.loop = true; p.stream = s; p.volume_linear = 0; add_child(p); _loops[k] = p
	_song = AudioStreamPlayer.new(); _song.finished.connect(func(): _wait = randf_range(25, 55)); add_child(_song)
func play(k: String, loud := 1.0, pitch := 1.0) -> void:
	log.append(k); if log.size() > 60: log.pop_front()
	if sounds == 0: return
	for p in _pool:
		if not p.playing: p.stream = load("res://sounds/%s.ogg" % k); p.volume_linear = LOUD.get(k, .8) * loud * STEPS[sounds]; p.pitch_scale = pitch * randf_range(.96, 1.04); p.play(); return
func drop(weight: float) -> void: play("drop_light" if weight < .32 else ("drop_mid" if weight < .74 else "drop_heavy"), .6 + weight * .4, 1.12 - weight * .2)
func frame(dt: float, v: Village, view: View, calm: bool) -> void: # calm: a page is open, or the game waits
	var near := 0.0; var n := 0 # how much water you see
	for z in range(-3, 4): for x in range(-3, 4): n += 1; if v.land.at(v.land.d, view.at.x + x * view.size * .16, view.at.z + z * view.size * .16) < 0: near += 1
	var close := clampf(1.25 - view.size / 19.0, .3, 1.0); var night := view.night; var want := {"river": sqrt(near / n) * close, "birds": (1 - night) * (.55 + .45 * close), "crickets": night, "village": minf(1, v.pop / 60.0) * close * (1.35 if v.feast.get("on", false) else 1 - .75 * night)}
	for k in _loops:
		var p: AudioStreamPlayer = _loops[k]; var to: float = want[k] * LOOPS[k] * STEPS[sounds] * (.45 if calm else 1.0); p.volume_linear = move_toward(p.volume_linear, to, dt * .5)
		if p.volume_linear > .002 and not p.playing: p.play(randf() * 15)
		elif p.volume_linear <= .002 and p.playing: p.stop()
	if _clock < .74 and v.clock >= .74 and v.clock < .8 and v.pop > 0: play("bell")
	if _clock > .9 and v.clock < .1 and v.pop > 0: play("rooster")
	_clock = v.clock
	if music == 0: if _song.playing: _song.stop(); _wait = 2
	if music == 0: return
	_song.volume_linear = move_toward(_song.volume_linear, .5 * STEPS[music], dt * .4)
	if not _song.playing:
		_wait -= dt
		if _wait <= 0: var k := "music_night" if v.clock > .74 and v.clock < .97 else ("music_morning" if _last != "music_morning" else "music_afternoon"); _last = k; _song.stream = load("res://sounds/%s.ogg" % k); _song.volume_linear = 0; _song.play(); _wait = 30
