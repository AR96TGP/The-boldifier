# shot.sh <godot> <picture.png> [UI=1 SIZE=...]
G=$1; O=$2; shift 2; H=$(cd "$(dirname "$0")" && pwd); D=$(mktemp -d); env "$@" OUT=$O XDG_DATA_HOME=$D timeout 170 xvfb-run -a -s "-screen 0 1920x1200x24" $G --rendering-method forward_plus --audio-driver Dummy --path $H/../../hearthwood -s $H/tavern.gd 2>&1 | grep -E "SCRIPT|ERROR|saved|SHADER| at: " | head -12; rm -rf $D
