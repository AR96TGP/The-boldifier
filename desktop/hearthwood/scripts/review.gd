class_name Review
# Only for the review build, a copy of the game with ready villages in res://review/ (see look-test/review/README.md). Without that folder nothing here ever happens.
const LIST := "res://review/list.json"
const LOTS := 9999999.0 # so much of everything while the switch is on
const OWN := 5 # places for villages of your own, after the ready ones
static var _ready_ = null
static func ready_ones() -> Array: # [name, what it is good for, picture]
	if _ready_ == null: var l = JSON.parse_string(FileAccess.get_file_as_string(LIST)) if FileAccess.file_exists(LIST) else []; _ready_ = l if l is Array else []
	return _ready_
static func on() -> bool: return not ready_ones().is_empty()
static func first_own() -> int: return ready_ones().size() + 1
static func places() -> int: return ready_ones().size() + OWN
static func fresh(i: int) -> String: return "res://review/%d.json" % i # as it was made. It is never written to: what you do in it is saved beside your own villages
# ---- the switch: everything you can count is there, and when you switch it off you have exactly what you had before
static func lots(v: Village) -> bool: return not v.before.is_empty()
static func flip(v: Village) -> void:
	if lots(v):
		for k in v.before.res: v.res[k] = v.before.res[k]
		for k in v.before.safe: v.safe[k] = v.before.safe[k]
		for k in v.before.treasure: v.treasure[k] = int(v.before.treasure[k])
		v.acorns = int(v.before.acorns); v.before = {}
	else: v.before = {"res": v.res.duplicate(), "safe": v.safe.duplicate(), "treasure": v.treasure.duplicate(), "acorns": v.acorns}; fill(v)
	v._after()
static func fill(v: Village) -> void: # again after everything you do
	for k in v.res: v.res[k] = LOTS
	for k in v.safe: v.safe[k] = LOTS
	for k in v.treasure: v.treasure[k] = 99
	v.acorns = 999
