#!/bin/sh
# One-line installer for prebuilt btok binaries from GitHub Releases.
set -eu

REPO="${BTOK_REPO:-2KAbhishek/btok}"
INSTALL_DIR="${BTOK_INSTALL_DIR:-$HOME/.local/bin}"
VERSION="${BTOK_VERSION:-latest}"

OS=$(uname -s)
ARCH=$(uname -m)
case "$OS-$ARCH" in
  Linux-x86_64) target="linux-x86_64" ;;
  Linux-aarch64|Linux-arm64) target="linux-arm64" ;;
  Darwin-arm64) target="macos-arm64" ;;
  *)
    echo "btok-install: unsupported platform $OS-$ARCH" >&2
    exit 1
    ;;
esac

if [ "$VERSION" = "latest" ]; then
  BASE="https://github.com/$REPO/releases/latest/download"
else
  BASE="https://github.com/$REPO/releases/download/$VERSION"
fi

ARCHIVE="btok-$target.tar.gz"
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

curl -fsSL "$BASE/$ARCHIVE" -o "$TMP/$ARCHIVE"
curl -fsSL "$BASE/SHA256SUMS.txt" -o "$TMP/SHA256SUMS.txt"

(
  cd "$TMP"
  grep "  $ARCHIVE\$" SHA256SUMS.txt > check.sha256
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum -c check.sha256
  else
    shasum -a 256 -c check.sha256
  fi
)

mkdir -p "$INSTALL_DIR"
tar -xzf "$TMP/$ARCHIVE" -C "$TMP"
mv "$TMP/btok" "$INSTALL_DIR/btok"
chmod +x "$INSTALL_DIR/btok"
echo "Installed btok to $INSTALL_DIR/btok"
