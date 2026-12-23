package main

import (
	"regexp"
	"strings"
)

// The site's languages, each a section of its own under /<lang>/
// (web/src/core/router.ts). The first one is the default.
var siteLangs = []string{"ru", "en"}

var langPrefix = regexp.MustCompile(`^/([a-z]{2})(/|$)`)

func isSiteLang(s string) bool {
	for _, l := range siteLangs {
		if l == s {
			return true
		}
	}
	return false
}

// pagePath is the address of the page a report was sent from. Reports made
// before the language sections store the old hash route ("#/lesson/x"),
// newer ones the prefixed path ("/en/lesson/x"); an old route opens in the
// report's language. Anything else gives "".
func pagePath(context map[string]any) string {
	route := str(context, "route")
	if strings.HasPrefix(route, "#/") {
		lang := str(context, "language")
		if !isSiteLang(lang) {
			lang = siteLangs[0]
		}
		path := strings.SplitN(route[1:], "?", 2)[0]
		if path == "/" {
			return "/" + lang + "/"
		}
		return "/" + lang + strings.TrimSuffix(path, "/")
	}
	if m := langPrefix.FindStringSubmatch(route); m != nil && isSiteLang(m[1]) && !strings.ContainsAny(route, "\"<> ") {
		return route
	}
	return ""
}

// placeRoute is the page part of a route without the language and the old
// '#': reports about one place match whatever language and form they came in.
func placeRoute(route string) string {
	route = strings.TrimPrefix(route, "#")
	if m := langPrefix.FindStringSubmatch(route); m != nil && isSiteLang(m[1]) {
		route = "/" + strings.TrimPrefix(route[len(m[1])+1:], "/")
	}
	return strings.SplitN(route, "?", 2)[0]
}
