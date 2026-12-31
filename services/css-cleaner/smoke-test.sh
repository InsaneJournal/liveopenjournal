#!/bin/sh
# CI smoke test: $1 is the base URL of a running container.
set -eu
out=$(printf 'p{color:red;background:url(javascript:x);width:expression(x)}' \
    | curl -fsS --data-binary @- "$1/v1/css/stylesheet")
printf '%s\n' "$out"
printf '%s' "$out" | grep -q 'color: red'
! printf '%s' "$out" | grep -qi 'javascript\|expression'
