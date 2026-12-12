#!/bin/sh
# Data for the moonlit widget: prints {"cal": ..., "wx": ..., "place": ..., "name": ...} as one JSON object.
# Only uses what ships with macOS (curl, plutil). Settings live in config.env next to this file.
cd "$(dirname "$0")" || exit 1
CITY=""; LAT=""; LON=""; NAME=""; SKIP_CALENDARS=""
[ -f config.env ] && . ./config.env
CACHE="$HOME/.cache/moonlit-widget"
mkdir -p "$CACHE"

json_str() { printf '"%s"' "$(printf %s "$1" | sed 's/["\\]//g')"; }

# ---- where: LAT/LON from config.env, else look up CITY once (Open-Meteo, no key) ----
PLACE="$CITY"
if [ -z "$LAT" ] || [ -z "$LON" ]; then
  if [ -n "$CITY" ]; then
    LOC="$CACHE/location-$(printf %s "$CITY" | md5 -q).txt"
    if [ ! -s "$LOC" ]; then
      G=$(curl -sf -m 8 -G "https://geocoding-api.open-meteo.com/v1/search" --data-urlencode "name=$CITY" -d count=1)
      la=$(printf %s "$G" | plutil -extract results.0.latitude raw -o - - 2>/dev/null)
      lo=$(printf %s "$G" | plutil -extract results.0.longitude raw -o - - 2>/dev/null)
      nm=$(printf %s "$G" | plutil -extract results.0.name raw -o - - 2>/dev/null)
      [ -n "$la" ] && [ -n "$lo" ] && printf '%s\n%s\n%s\n' "$la" "$lo" "$nm" > "$LOC"
    fi
    if [ -s "$LOC" ]; then
      LAT=$(sed -n 1p "$LOC"); LON=$(sed -n 2p "$LOC"); PLACE=$(sed -n 3p "$LOC")
    fi
  fi
fi

# ---- weather, cached for 15 minutes ----
WX=null
if [ -n "$LAT" ] && [ -n "$LON" ]; then
  WF="$CACHE/weather.json"
  if [ -z "$(find "$WF" -mmin -15 2>/dev/null)" ]; then
    W=$(curl -sf -m 10 "https://api.open-meteo.com/v1/forecast?latitude=$LAT&longitude=$LON&current=temperature_2m,apparent_temperature,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max&timezone=auto&forecast_days=2")
    [ -n "$W" ] && printf %s "$W" > "$WF"
  fi
  [ -s "$WF" ] && WX=$(cat "$WF")
fi

# ---- calendar (macOS Calendar, today + tomorrow) ----
CAL=$(SKIP_CALENDARS="$SKIP_CALENDARS" ./cal 2>/dev/null)
[ -z "$CAL" ] && CAL='{"ok":false,"error":"no calendar access"}'

printf '{"cal":%s,"wx":%s,"place":%s,"name":%s}' "$CAL" "$WX" "$(json_str "$PLACE")" "$(json_str "$NAME")"
