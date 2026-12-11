#!/usr/bin/env bash
# Baja el paquete de efectos del estudio desde S3 a assets/sfx (no se versiona en git).
# SFX_S3_URI=s3://<bucket>/sfx/ bash sync-sfx.sh
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
uri="${SFX_S3_URI:?Falta SFX_S3_URI (por ejemplo s3://deskathon-studio-outputs-…/sfx/)}"
mkdir -p "$here/../assets/sfx"
aws s3 sync "$uri" "$here/../assets/sfx" --exclude '*.py' --only-show-errors
echo "Efectos en $here/../assets/sfx: $(ls "$here/../assets/sfx/sfx" | wc -l)"
