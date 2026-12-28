#!/usr/bin/env bash
set -euo pipefail

PKG_NAME="debian-guideline"
VERSION="${1:-1.0.0}"
BUILD_DIR="build/${PKG_NAME}_${VERSION}_all"
OUT_DIR="releases"

# Build the production Vite app if dist/ is missing or stale
if [ ! -d "dist" ] || [ "${SKIP_BUILD:-0}" != "1" ]; then
  npm run build
fi

rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR/DEBIAN"
mkdir -p "$BUILD_DIR/usr/share/${PKG_NAME}"
mkdir -p "$BUILD_DIR/usr/bin"
mkdir -p "$BUILD_DIR/usr/share/applications"
mkdir -p "$OUT_DIR"

# Copy built static app assets
cp -r dist/* "$BUILD_DIR/usr/share/${PKG_NAME}/"

# Copy package metadata with requested version
sed "s/^Version:.*/Version: ${VERSION}/" packaging/control > "$BUILD_DIR/DEBIAN/control"

# Install launcher executable and desktop menu entry
install -m 755 packaging/debian-guideline-launcher.py "$BUILD_DIR/usr/bin/${PKG_NAME}"
install -m 644 packaging/debian-guideline.desktop "$BUILD_DIR/usr/share/applications/${PKG_NAME}.desktop"

# Build architecture-independent .deb package and checksum
dpkg-deb --build --root-owner-group "$BUILD_DIR" "${OUT_DIR}/${PKG_NAME}_${VERSION}_all.deb"
sha256sum "${OUT_DIR}/${PKG_NAME}_${VERSION}_all.deb" > "${OUT_DIR}/${PKG_NAME}_${VERSION}_all.deb.sha256"

echo "Built ${OUT_DIR}/${PKG_NAME}_${VERSION}_all.deb"
echo "Checksum written to ${OUT_DIR}/${PKG_NAME}_${VERSION}_all.deb.sha256"
echo "Install on Debian/Ubuntu with: sudo apt install ./${OUT_DIR}/${PKG_NAME}_${VERSION}_all.deb"
