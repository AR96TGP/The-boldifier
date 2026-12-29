# tests/quick.sh <godot> <script> : the same test without drawing anything, much faster
D=$(mktemp -d); XDG_DATA_HOME=$D timeout ${LIM:-60} "$1" --headless --fixed-fps 30 --path "$(dirname "$0")/.." -s "$2" 2>&1 | grep -vE "^Godot|^$|PagedAllocator|never freed|Leaked|leaked|still in use|USER|cleanup|clear \(" | head -${LINES_MAX:-40}; rm -rf "$D"
