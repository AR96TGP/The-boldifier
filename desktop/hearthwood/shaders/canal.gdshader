shader_type spatial;
render_mode depth_draw_opaque, cull_back;
// The same water, between straight walls of stone
#define CANAL
#include "water_body.gdshaderinc"
