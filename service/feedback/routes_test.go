package main

import "testing"

func TestPagePathMapsOldAndNewRoutes(t *testing.T) {
	cases := []struct {
		ctx  map[string]any
		want string
	}{
		{map[string]any{"route": "#/lesson/linux.terminal", "language": "ru"}, "/ru/lesson/linux.terminal"},
		{map[string]any{"route": "#/lesson/linux.terminal/intro", "language": "en"}, "/en/lesson/linux.terminal/intro"},
		{map[string]any{"route": "#/", "language": "en"}, "/en/"},
		{map[string]any{"route": "#/time-machine/map?feature=crd"}, "/ru/time-machine/map"},
		{map[string]any{"route": "/en/lesson/x"}, "/en/lesson/x"},
		{map[string]any{"route": "/xx/lesson/x"}, ""},
		{map[string]any{"route": "javascript:alert(1)"}, ""},
		{map[string]any{"route": `/ru/x"><script>`}, ""},
		{map[string]any{}, ""},
	}
	for _, c := range cases {
		if got := pagePath(c.ctx); got != c.want {
			t.Errorf("pagePath(%v) = %q, want %q", c.ctx, got, c.want)
		}
	}
}

func TestPlaceRouteIgnoresLanguageAndForm(t *testing.T) {
	for _, r := range []string{"#/lesson/x", "/ru/lesson/x", "/en/lesson/x", "/lesson/x"} {
		if got := placeRoute(r); got != "/lesson/x" {
			t.Errorf("placeRoute(%q) = %q", r, got)
		}
	}
	a := Report{Category: "text", Context: map[string]any{"route": "#/lesson/x", "section": "s"}}
	b := Report{Category: "text", Context: map[string]any{"route": "/en/lesson/x", "section": "s"}}
	if dedup(a) != dedup(b) {
		t.Error("the same place in the old and the new form gives two dedup hints")
	}
	if placeKey(a.Context) != placeKey(b.Context) {
		t.Error("the same place in the old and the new form gives two place keys")
	}
}
