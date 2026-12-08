#!/bin/bash
# Chain Audit AI — instalador para Linux (terminal)
set -e
REPO="DevJosueflores/Chain-Audit-AI-1.0"
DEST="$HOME/.local/share/chain-audit-ai"
mkdir -p "$DEST/css" "$DEST/js"
echo "Baixando Chain Audit AI..."
curl -fsSL "https://raw.githubusercontent.com/$REPO/main/index.html" -o "$DEST/index.html"
curl -fsSL "https://raw.githubusercontent.com/$REPO/main/css/style.css" -o "$DEST/css/style.css"
curl -fsSL "https://raw.githubusercontent.com/$REPO/main/js/app.js" -o "$DEST/js/app.js"
mkdir -p "$HOME/.local/share/applications"
cat > "$HOME/.local/share/applications/chain-audit-ai.desktop" << DESKTOP
[Desktop Entry]
Name=Chain Audit AI
Comment=Auditoria de contratos Solidity
Exec=xdg-open $DEST/index.html
Terminal=false
Type=Application
Categories=Development;
DESKTOP
if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database "$HOME/.local/share/applications" || true
fi
echo "Chain Audit AI instalado. Abra pelo menu de aplicativos ou abra $DEST/index.html no navegador."
