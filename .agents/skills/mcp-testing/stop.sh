#!/usr/bin/env bash
# stop.sh — Stop everything started by the mcp-testing skill.
# Reads the session file in this user's private state directory (see
# MCP_STATE_DIR below) to determine what to kill.
# Safe to run even if nothing is running.

set -euo pipefail

# Must match the private, per-user directory start.sh creates (0700, owned by
# this uid). A fixed /tmp/mcp-testing-session path was world-writable, so a
# local attacker could pre-create it and control which mode this script acts on.
MCP_STATE_DIR="${XDG_RUNTIME_DIR:-${TMPDIR:-/tmp}}/mcp-testing-$(id -u)"
STATE="$MCP_STATE_DIR/session"
WATCH_LOG="$MCP_STATE_DIR/pnpm-watch.log"
WATCH_PID_FILE="$MCP_STATE_DIR/pnpm-watch.pid"
DEV_PORT=9223

# Print every descendant of PID $1, deepest first. Keep in sync with start.sh.
list_descendants() {
  local child
  for child in $(pgrep -P "$1" 2>/dev/null || true); do
    list_descendants "$child"
    echo "$child"
  done
}

# Stop the pnpm watch with PID $1 and start time $2, and everything it
# spawned, and nothing else: SIGTERM, up to 10s grace, then SIGKILL. pnpm does
# not forward SIGTERM to the script it runs, and scripts/watch.mjs starts
# Electron and the package watchers detached, so neither the pnpm PID nor its
# process group reaches them; parent PIDs do. Matching by name would also hit
# unrelated `pnpm watch` processes. The PID is trusted only while its start
# time still matches, so a reused PID is never signalled. Returns 1 if that
# watch is already gone. Keep in sync with start.sh.
stop_watch_tree() {
  local pid=$1 started=$2 pids p alive _i
  [[ "$pid" =~ ^[0-9]+$ && -n "$started" ]] || return 1
  [[ "$(ps -o lstart= -p "$pid" 2>/dev/null | sed 's/^ *//; s/ *$//')" == "$started" ]] || return 1
  pids="$(list_descendants "$pid") $pid"
  for p in $pids; do kill -TERM "$p" 2>/dev/null || true; done
  for _i in $(seq 1 10); do
    alive=false
    for p in $pids; do
      if kill -0 "$p" 2>/dev/null; then alive=true; fi
    done
    if ! $alive; then return 0; fi
    sleep 1
  done
  for p in $pids; do kill -KILL "$p" 2>/dev/null || true; done
}

# Stop the pnpm watch recorded in $WATCH_PID_FILE. Keep in sync with start.sh.
stop_recorded_watch() {
  [[ -f "$WATCH_PID_FILE" ]] || return 1
  stop_watch_tree "$(sed -n 1p "$WATCH_PID_FILE")" "$(sed -n 2p "$WATCH_PID_FILE")"
}

SESSION_ONLY=false
for arg in "$@"; do
  [ "$arg" = "--session-only" ] && SESSION_ONLY=true
done

# Only trust $STATE if the directory holding it is a real (non-symlinked)
# directory this user actually owns with the expected restrictive mode.
MODE=""
STATE_TRUSTED=false
if [ -d "$MCP_STATE_DIR" ] && [ ! -L "$MCP_STATE_DIR" ]; then
  owner_uid=$(stat -c %u "$MCP_STATE_DIR" 2>/dev/null || stat -f %u "$MCP_STATE_DIR" 2>/dev/null || echo -1)
  perms=$(stat -c %a "$MCP_STATE_DIR" 2>/dev/null || stat -f %Lp "$MCP_STATE_DIR" 2>/dev/null || echo 000)
  if [ "$owner_uid" = "$(id -u)" ] && [ "$perms" = "700" ]; then
    STATE_TRUSTED=true
  else
    echo "WARNING: $MCP_STATE_DIR is not a private directory you own - ignoring session state" >&2
  fi
elif [ -e "$MCP_STATE_DIR" ] || [ -L "$MCP_STATE_DIR" ]; then
  echo "WARNING: $MCP_STATE_DIR is not a private directory you own - ignoring session state" >&2
fi

if $SESSION_ONLY; then
  if $STATE_TRUSTED; then
    rm -f "$STATE"
    echo "Session file removed — app left running"
  fi
  exit 0
fi

if $STATE_TRUSTED && [ -f "$STATE" ]; then
  MODE=$(tr -d '[:space:]' < "$STATE")
fi

case "$MODE" in
  dev)
    echo "Stopping dev session…"

    if stop_recorded_watch; then
      echo "  Stopped the pnpm watch tree start.sh launched"
    fi

    # Kill the Electron app listening on the dev CDP port. This covers a
    # pnpm watch start.sh did not launch (--mode dev-fast on one started by
    # hand): watch.mjs exits when its Electron does, and takes its children
    # with it.
    if command -v lsof &>/dev/null; then
      ELECTRON_PIDS=$(lsof -ti :"$DEV_PORT" 2>/dev/null || true)
      if [ -n "$ELECTRON_PIDS" ]; then
        echo "$ELECTRON_PIDS" | xargs kill 2>/dev/null || true
        echo "  Killed Electron on port $DEV_PORT"
      fi
    fi

    rm -f "$WATCH_PID_FILE" "$WATCH_LOG"
    ;;

  prod)
    echo "Stopping production session…"

    case "$(uname -s)" in
      Darwin)
        osascript -e 'quit app "Podman Desktop"' 2>/dev/null || true
        ;;
      Linux)
        flatpak kill io.podman_desktop.PodmanDesktop 2>/dev/null || true
        pkill -x podman-desktop 2>/dev/null || true
        ;;
    esac
    echo "  Production app stopped"
    ;;

  "")
    echo "No active session found ($STATE not present)"
    ;;

  *)
    echo "Unknown mode '$MODE' in $STATE — skipping process kill"
    ;;
esac

rm -f "$STATE"
echo "Cleanup complete"
