#!/bin/sh
# Sobe o serviço (se preciso) e abre o Chaveiro numa janela própria.
URL="http://localhost:4317"
systemctl --user start chaveiro.service || exit 1

tries=0
until curl --silent --output /dev/null "$URL"; do
  tries=$((tries + 1))
  if [ "$tries" -ge 60 ]; then
    notify-send --app-name=Chaveiro "Chaveiro não respondeu" "Veja: journalctl --user -u chaveiro"
    exit 1
  fi
  sleep 0.5
done

for browser in google-chrome chromium chromium-browser; do
  command -v "$browser" >/dev/null 2>&1 && exec "$browser" --app="$URL" --class=chaveiro
done
exec xdg-open "$URL"
