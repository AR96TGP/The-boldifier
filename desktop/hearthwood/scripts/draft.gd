class_name Draft extends RefCounted
# What you draw with rectangles: a big house, a floor in the air, or the blocks you take off a house. Click a corner, move the mouse, click the other corner.
const MOST := 40 # so many tiles a side for one rectangle
var g: Node; var v: Village; var kind := "big"; var cells := {}; var turns := []; var corner := Vector2i(-99, -99); var tall := 1; var open := false; var of := {}; var over := Vector2i(-99, -99)
const NOWHERE := Vector2i(-99, -99)
func _init(main: Node, k: String, o := {}) -> void:
	g = main; v = g.v; kind = k; of = o; if k == "big": tall = o.get("lv", mini(2, v.rank + 1))
func at_mouse(p: Vector2) -> Vector2i: # once you have begun, it stays on this height
	return g.view.tile_on(p, Blocks.band(corner.y)) if corner != NOWHERE else g.view.tile(p)
func good(q: Vector2i) -> bool: # does something happen on this tile?
	if not Village.inside(q.x, q.y): return false
	match kind:
		"deck": return Blocks.why_no_deck(v, q) == ""
		"trim": return v.bld[Blocks.at(q)] == of.id
	var o: Dictionary = v.b.get(v.bld[Blocks.at(q)], {}); return o.get("type", "") == "house" and not o.has("todo") or Blocks.why_no_block(v, q, tall, tall - 1 if open else 0) == ""
func rect(q: Vector2i) -> Array:
	if corner == NOWHERE or q == NOWHERE or Blocks.band(q.y) != Blocks.band(corner.y): return []
	var to := corner + (q - corner).clamp(Vector2i.ONE * -MOST, Vector2i.ONE * MOST); var l := []
	for y in range(mini(corner.y, to.y), maxi(corner.y, to.y) + 1): for x in range(mini(corner.x, to.x), maxi(corner.x, to.x) + 1): if good(Vector2i(x, y)): l.append(Vector2i(x, y))
	return l
func may_begin(q: Vector2i) -> bool: return good(q) or kind == "deck" and Village.inside(q.x, q.y) and q.y >= Blocks.PITCH and v.stone[Blocks.at(q)] > 0
func tap(q: Vector2i) -> String: # "" when it went well
	if corner == NOWHERE:
		if not may_begin(q): return {"deck": "Begin on a floor, at its edge", "trim": "Click a block of this house"}.get(kind, _why(q))
		corner = q; return ""
	var l := rect(q).filter(func(p): return not cells.has(p)); corner = NOWHERE
	if l.is_empty(): return "Nothing fits here"
	for p in l: cells[p] = true
	turns.append(l); return ""
func _why(q: Vector2i) -> String: return "This is outside your land" if not Village.inside(q.x, q.y) else Blocks.why_no_block(v, q, tall, tall - 1 if open else 0)
func undo() -> void:
	if corner != NOWHERE: corner = NOWHERE; return
	if turns.is_empty(): return
	for p in turns.pop_back(): cells.erase(p)
func again() -> void: for p in cells.keys(): if not good(p): cells.erase(p) # after another height some tiles may not fit any more
func with_mouse() -> Dictionary:
	var d := cells.duplicate(); for q in rect(over): d[q] = true
	return d
func list() -> Array: return cells.keys() + (v.house_tiles(of) if adds() else [])
func adds() -> bool: return kind == "big" and not of.is_empty() # you clicked Add blocks: whatever you draw becomes a part of that house
func clear_() -> int: return tall - 1 if open else 0
func fresh() -> int: return Blocks.unbuilt(v, cells.keys()).size()
const APART := "All blocks have to touch"
func why() -> String: # why it can't be made like this
	if cells.is_empty(): return ""
	match kind:
		"deck": return Blocks.why_no_decks(v, list())
		"trim": return Blocks.why_no_off(v, of, list())
	var w := Blocks.why_no_plan(v, list(), tall, clear_()); return "These blocks don't touch your house yet" if adds() and w == APART else w
func cost() -> Dictionary:
	if cells.is_empty() or kind == "trim": return {}
	return Blocks.deck_cost(list()) if kind == "deck" else Blocks.plan_cost(v, list(), tall)
func make() -> String: # "" when it is done
	var w := why(); if w != "" or cells.is_empty(): return w if w != "" else "Draw something first"
	match kind:
		"deck": Blocks.deck(v, list())
		"trim": Blocks.take_off(v, of, list())
		_: of = Blocks.plan(v, list(), tall, clear_())
	return ""
func hint() -> String:
	var n := rect(over).size()
	if corner != NOWHERE: return "%d %s. Click the opposite corner." % [n, "tile" if n == 1 else "tiles"] if n else "Move the mouse, and click the opposite corner."
	if not cells.is_empty(): return why() + "." if why() != "" else {"deck": "This piece holds. Press Build, or draw some more.", "trim": "Press Take off, or choose more blocks."}.get(kind, "Press Build, and it all becomes one house." if adds() else "Press Build, or draw another corner. Your builders make it block by block.")
	return {"deck": "Click the edge of a stone floor, then a tile on the floor across the gap.", "trim": "Click a corner of the blocks you want to take off."}.get(kind, "Draw right beside the glowing house: click a corner, then the opposite one. What touches it becomes a part of it." if adds() else "Click a corner, move the mouse, and click the opposite corner. Draw over a house of yours to make it bigger.")
