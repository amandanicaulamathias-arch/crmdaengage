#!/bin/sh
set -eu

node node_modules/prisma/build/index.js db push
exec node node_modules/next/dist/bin/next start -p "${PORT:-3000}"
