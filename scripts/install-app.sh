#!/bin/sh
# Instala o Chaveiro como aplicativo do seu usuário (sem root).
#   scripts/install-app.sh              instala ou atualiza
#   scripts/install-app.sh --autostart  também sobe junto com o login
#   scripts/install-app.sh --uninstall  remove (seus dados ficam)
set -eu
ROOT=$(cd "$(dirname "$0")/.." && pwd)
UNIT="$HOME/.config/systemd/user/chaveiro.service"
DESKTOP="$HOME/.local/share/applications/chaveiro.desktop"
ICON="$HOME/.local/share/icons/hicolor/scalable/apps/chaveiro.svg"

if [ "${1:-}" = "--uninstall" ]; then
  systemctl --user disable --now chaveiro.service 2>/dev/null || true
  rm -f "$UNIT" "$DESKTOP" "$ICON"
  systemctl --user daemon-reload
  echo "Chaveiro removido. O banco e a chave continuam onde estavam."
  exit 0
fi

NODE=$(readlink -f "$(command -v node)")
cd "$ROOT"
pnpm install --frozen-lockfile
CHAVEIRO_DIST_DIR=.next-app pnpm build

mkdir -p "$(dirname "$UNIT")" "$(dirname "$DESKTOP")" "$(dirname "$ICON")"
cp "$ROOT/assets/chaveiro.svg" "$ICON"

cat >"$UNIT" <<UNIT_END
[Unit]
Description=Chaveiro (contas do GitHub, somente local)

[Service]
WorkingDirectory=$ROOT
ExecStart="$NODE" "$ROOT/node_modules/next/dist/bin/next" start -H 127.0.0.1 -p 4317
Environment=NODE_ENV=production
Environment=CHAVEIRO_DIST_DIR=.next-app
Restart=on-failure

[Install]
WantedBy=default.target
UNIT_END

cat >"$DESKTOP" <<DESKTOP_END
[Desktop Entry]
Type=Application
Name=Chaveiro
Comment=Suas contas do GitHub num lugar só
Exec="$ROOT/scripts/open-app.sh"
Icon=chaveiro
Categories=Development;
StartupWMClass=chaveiro
DESKTOP_END

systemctl --user daemon-reload
if [ "${1:-}" = "--autostart" ]; then
  systemctl --user enable chaveiro.service
fi
# Reinicia para passar a servir a versão recém-construída.
systemctl --user restart chaveiro.service
echo "Pronto. Procure por Chaveiro no menu de aplicativos."
