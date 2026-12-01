#!/bin/bash
# docker in the CI jobs of a server-lab space (web/src/engine/serverlab/ci.ts
# installs it as /usr/local/lib/dt-ci/bin/docker on the learner machine,
# where the jobs run). The space has no container engine for the jobs, so
# an image is built the way a Dockerfile of the lessons describes it
# without running anything: the base image's layers, one layer with what
# COPY and ADD put in, and the configuration ENV, WORKDIR, CMD and the like
# change. The base comes from the space's registry mirror and the image
# goes to the space's registry, registry.forge.edu, from which the kuberoot
# node pulls it. RUN is refused: it would need a container.
#
#   docker login -u USER -p PASSWORD|--password-stdin REGISTRY
#   docker build -t NAME[:TAG] [-t ...] [-f Dockerfile] CONTEXT
#   docker tag SOURCE TARGET
#   docker push NAME[:TAG]
#   docker __seed BASE NAME[:TAG]   (the trainer's: an image of the space's
#                                    registry that is BASE as it is)
set -o pipefail
job=${DT_JOB_DIR:-/builds/.dt-job}
state=$job/docker
mkdir -p "$state/images"
REGISTRY=registry.forge.edu
MIRROR=http://$REGISTRY:8080
arch=$(uname -m | sed 's/x86_64/amd64/;s/aarch64/arm64/')
ACCEPT='application/vnd.oci.image.index.v1+json, application/vnd.docker.distribution.manifest.list.v2+json, application/vnd.oci.image.manifest.v1+json, application/vnd.docker.distribution.manifest.v2+json'

err() { echo "$*" >&2; }

# ref REF: "REGISTRY REPOSITORY TAG" of an image reference.
ref() {
	local r=$1 last name tag first
	last=${r##*/}
	if [[ $last == *:* ]]; then tag=${last##*:}; name=${r%:*}; else tag=latest; name=$r; fi
	first=${name%%/*}
	if [[ $name != */* ]]; then echo "docker.io library/$name $tag"
	elif [[ $first == *.* || $first == *:* || $first == localhost ]]; then echo "$first ${name#*/} $tag"
	else echo "docker.io $name $tag"; fi
}
key() { printf %s "$1" | tr '/:@' '___'; }
full() { local reg repo tag; read -r reg repo tag <<<"$(ref "$1")"; echo "$reg/$repo:$tag"; }

# manifest REGISTRY REPOSITORY TAG OUT: the base's manifest for this machine's platform.
manifest() {
	local url="$MIRROR/v2/$1/$2/manifests" m mt d
	m=$(curl -fsS -H "Accept: $ACCEPT" "$url/$3") || { err "manifest for $1/$2:$3 not found: manifest unknown"; return 1; }
	mt=$(jq -r '.mediaType // empty' <<<"$m")
	if [[ $mt == *index* || $mt == *list* ]] || jq -e '.manifests' >/dev/null <<<"$m"; then
		d=$(jq -r --arg a "$arch" '[.manifests[] | select(.platform.os == "linux" and .platform.architecture == $a)][0].digest // empty' <<<"$m")
		[ -n "$d" ] || { err "no matching manifest for linux/$arch in the manifest list entries"; return 1; }
		m=$(curl -fsS -H "Accept: $ACCEPT" "$url/$d") || return 1
	fi
	printf %s "$m" >"$4"
}

# upload REPOSITORY FILE: a blob into the space's registry; prints its digest.
upload() {
	local d
	d=sha256:$(sha256sum "$2" | cut -d' ' -f1)
	curl -fsS -o /dev/null -I "https://$REGISTRY/v2/$1/blobs/$d" 2>/dev/null ||
		curl -fsS -o /dev/null -X POST -H 'Content-Type: application/octet-stream' --data-binary @"$2" "https://$REGISTRY/v2/$1/blobs/uploads/?digest=$d" || return 1
	echo "$d"
}

login() {
	local user="" pass="" stdin=0 reg=""
	while [ $# -gt 0 ]; do
		case $1 in
		-u | --username) user=$2; shift ;;
		-p | --password) pass=$2; shift ;;
		--password-stdin) stdin=1 ;;
		-*) ;;
		*) reg=$1 ;;
		esac
		shift
	done
	[ $stdin = 1 ] && read -r pass
	if [ -z "$pass" ] || [ -z "$user" ]; then
		err 'Error: Cannot perform an interactive login from a non TTY device'
		return 1
	fi
	[ $stdin = 1 ] || err 'WARNING! Using --password via the CLI is insecure. Use --password-stdin.'
	touch "$state/login-${reg:-docker.io}"
	echo 'Login Succeeded'
}

build() {
	local tags=() file="" ctx="" i
	while [ $# -gt 0 ]; do
		case $1 in
		-t | --tag) tags+=("$2"); shift ;;
		-f | --file) file=$2; shift ;;
		--build-arg | --target | --platform | --label) shift ;;
		-*) ;;
		*) ctx=$1 ;;
		esac
		shift
	done
	ctx=${ctx:-.}
	file=${file:-$ctx/Dockerfile}
	if [ ! -f "$file" ]; then
		err 'ERROR: failed to build: failed to solve: failed to read dockerfile: open Dockerfile: no such file or directory'
		return 1
	fi
	local work=$state/build.$$ stage steps=() from="" n=0 wd=/
	rm -rf "$work"; mkdir -p "$work/stage"; stage=$work/stage
	: >"$work/ops"
	# One instruction per line, continuation lines joined, comments and blanks dropped.
	while IFS= read -r line; do steps+=("$line"); done < <(sed -e ':a' -e '/\\$/N; s/\\\n//; ta' "$file" | grep -Ev '^[[:space:]]*(#|$)')
	echo '#0 building with "default" instance using docker driver'
	echo
	for i in "${!steps[@]}"; do
		local s=${steps[$i]} op args
		op=$(awk '{print toupper($1)}' <<<"$s")
		args=$(sed -E 's/^[[:space:]]*[A-Za-z]+[[:space:]]+//' <<<"$s")
		n=$((i + 1))
		echo "#$n [$n/${#steps[@]}] $op $args"
		case $op in
		FROM)
			from=$(awk '{print $1}' <<<"$args")
			# shellcheck disable=SC2046 # registry, repository and tag as three words
			manifest $(ref "$from") "$work/base" || { echo "#$n ERROR: failed to resolve source metadata for $(full "$from")"; return 1; }
			;;
		COPY | ADD)
			local parts=() p dest src
			read -ra parts <<<"$args"
			while [[ ${parts[0]} == --* ]]; do parts=("${parts[@]:1}"); done
			dest=${parts[-1]}
			unset 'parts[-1]'
			[[ $dest == /* ]] || dest=${wd%/}/$dest
			for src in "${parts[@]}"; do
				if [[ $src == http://* || $src == https://* ]]; then echo "#$n ERROR: this runner builds without the network: $src"; return 1; fi
				if [ ! -e "$ctx/$src" ]; then echo "#$n ERROR: failed to calculate checksum of ref: \"/$src\": not found"; return 1; fi
				if [ -d "$ctx/$src" ]; then mkdir -p "$stage/$dest" && cp -a "$ctx/$src/." "$stage/$dest/"
				elif [[ $dest == */ || ${#parts[@]} -gt 1 ]]; then mkdir -p "$stage/$dest" && cp -a "$ctx/$src" "$stage/$dest/"
				else mkdir -p "$stage/$(dirname "$dest")" && cp -a "$ctx/$src" "$stage/$dest"; fi
			done
			;;
		ENV)
			if [[ $args == *=* ]]; then
				for p in $args; do printf '.config.Env = ((.config.Env // []) | map(select(startswith("%s=") | not)) + ["%s"])\n' "${p%%=*}" "${p//\"/}" >>"$work/ops"; done
			else
				printf '.config.Env = ((.config.Env // []) | map(select(startswith("%s=") | not)) + ["%s=%s"])\n' "${args%% *}" "${args%% *}" "${args#* }" >>"$work/ops"
			fi
			;;
		WORKDIR)
			[[ $args == /* ]] && wd=$args || wd=${wd%/}/$args
			printf '.config.WorkingDir = "%s"\n' "$wd" >>"$work/ops"
			;;
		USER) printf '.config.User = "%s"\n' "$args" >>"$work/ops" ;;
		CMD | ENTRYPOINT)
			local field=Cmd
			[ "$op" = ENTRYPOINT ] && field=Entrypoint
			if [[ $args == \[* ]]; then printf '.config.%s = %s\n' "$field" "$args" >>"$work/ops"
			else printf '.config.%s = ["/bin/sh", "-c", %s]\n' "$field" "$(jq -Rn --arg a "$args" '$a')" >>"$work/ops"; fi
			;;
		EXPOSE) for p in $args; do printf '.config.ExposedPorts["%s"] = {}\n' "$([[ $p == */* ]] && echo "$p" || echo "$p/tcp")" >>"$work/ops"; done ;;
		LABEL) for p in $args; do printf '.config.Labels["%s"] = "%s"\n' "${p%%=*}" "$(sed 's/^"//;s/"$//' <<<"${p#*=}")" >>"$work/ops"; done ;;
		RUN)
			echo "#$n ERROR: this CI runner builds images without running containers, so RUN is not supported"
			return 1
			;;
		*) ;;
		esac
		echo "#$n DONE 0.$(((i * 3 + 2) % 10))s"
	done
	[ -n "$from" ] || { err 'ERROR: failed to solve: no FROM instruction'; return 1; }
	tar --numeric-owner --owner=0 --group=0 --sort=name --mtime=@0 -C "$stage" -cf "$work/layer.tar" .
	printf 'sha256:%s\n' "$(sha256sum "$work/layer.tar" | cut -d' ' -f1)" >"$work/diffid"
	gzip -n -c "$work/layer.tar" >"$work/layer.tar.gz"
	printf '%s\n' "$from" >"$work/from"
	rm -rf "$stage" "$work/layer.tar"
	n=$((${#steps[@]} + 1))
	echo "#$n exporting to image"
	for t in "${tags[@]}"; do
		local k
		k=$(key "$(full "$t")")
		rm -rf "$state/images/$k"
		cp -a "$work" "$state/images/$k"
		echo "#$n naming to $(full "$t") done"
	done
	rm -rf "$work"
}

tag() {
	local a b
	a=$(key "$(full "$1")"); b=$(key "$(full "$2")")
	[ -d "$state/images/$a" ] || { err "Error response from daemon: No such image: $1"; return 1; }
	rm -rf "$state/images/$b"; cp -a "$state/images/$a" "$state/images/$b"
}

# put REPOSITORY TAG MANIFEST-FILE: the manifest into the space's registry; prints its digest.
put() {
	local mt
	mt=$(jq -r '.mediaType // "application/vnd.oci.image.manifest.v1+json"' "$3")
	curl -fsS -o /dev/null -X PUT -H "Content-Type: $mt" --data-binary @"$3" "https://$REGISTRY/v2/$1/manifests/$2" || return 1
	echo "sha256:$(sha256sum "$3" | cut -d' ' -f1)"
}

push() {
	local r=$1 reg repo t k img
	[ -n "$r" ] || { err '"docker push" requires exactly 1 argument.'; return 1; }
	read -r reg repo t <<<"$(ref "$r")"
	k=$(key "$reg/$repo:$t"); img=$state/images/$k
	[ -d "$img" ] || { err "An image does not exist locally with the tag: ${r%:*}"; return 1; }
	if [ "$reg" != "$REGISTRY" ]; then err 'denied: requested access to the resource is denied'; return 1; fi
	[ -f "$state/login-$reg" ] || { err "unauthorized: HTTP Basic: Access denied. If a password was provided for Git authentication, the password was incorrect or you're required to use a token instead of a password."; return 1; }
	echo "The push refers to repository [$reg/$repo]"
	local base=$img/base config layer cfg man diffid size breg brepo
	config=$(jq -r '.config.digest' "$base")
	read -r breg brepo _ <<<"$(ref "$(cat "$img/from")")"
	curl -fsS -o "$img/config.base" "$MIRROR/v2/$breg/$brepo/blobs/$config" || { err "the base image's configuration is missing"; return 1; }
	diffid=$(cat "$img/diffid")
	layer=$(upload "$repo" "$img/layer.tar.gz") || { err 'error pushing the layer'; return 1; }
	echo "${layer:7:12}: Pushed"
	{ echo '.rootfs.diff_ids += [$diffid]'; echo '| .history = ((.history // []) + [{created_by: "COPY and configuration of the Dockerfile"}])'; sed 's/^/| /' "$img/ops"; } >"$img/filter"
	jq --arg diffid "$diffid" -f "$img/filter" "$img/config.base" >"$img/config.json" || { err 'error building the image configuration'; return 1; }
	cfg=$(upload "$repo" "$img/config.json") || { err 'error pushing the configuration'; return 1; }
	size=$(wc -c <"$img/layer.tar.gz")
	jq --arg c "$cfg" --argjson cs "$(wc -c <"$img/config.json")" --arg l "$layer" --argjson ls "$size" \
		'.config.digest = $c | .config.size = $cs | .layers += [{mediaType: (if (.mediaType // "") | test("docker") then "application/vnd.docker.image.rootfs.diff.tar.gzip" else "application/vnd.oci.image.layer.v1.tar+gzip" end), digest: $l, size: $ls}]' \
		"$base" >"$img/manifest.json"
	man=$(put "$repo" "$t" "$img/manifest.json") || { err 'error pushing the manifest'; return 1; }
	echo "$t: digest: $man size: $(wc -c <"$img/manifest.json")"
	printf '%s %s %s\n' "$reg/$repo" "$t" "$(cat "$img/from")" >>"$job/pushed"
}

seed() {
	local reg repo t work=$state/seed.$$
	mkdir -p "$work"
	# shellcheck disable=SC2046 # registry, repository and tag as three words
	manifest $(ref "$1") "$work/m" || return 1
	read -r reg repo t <<<"$(ref "$2")"
	put "$repo" "$t" "$work/m" >/dev/null || return 1
	rm -rf "$work"
}

case $1 in
login) shift; login "$@" ;;
build) shift; build "$@" ;;
tag) shift; tag "$@" ;;
push) shift; push "$@" ;;
__seed) shift; seed "$@" ;;
--version | version) echo 'Docker version 28.5.1, build e180ab8 (server-lab CI)' ;;
*) err "docker: '${1:-}' is not a docker command."; err "See 'docker --help'"; exit 1 ;;
esac
