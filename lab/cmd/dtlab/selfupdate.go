package main

import (
	"context"
	"flag"
	"fmt"
	"io"
	"os"
	"path/filepath"

	"github.com/damn-academy/devops-trainer/lab/internal/paths"
	"github.com/damn-academy/devops-trainer/lab/internal/say"
	"github.com/damn-academy/devops-trainer/lab/internal/selfupdate"
)

// selfUpdateCmd is `dtlab self-update [--check] [--force]`: it replaces
// this dtlab with the one of the newest release after checking its
// SHA-256, then updates the installed courses (dtlab course update).
func selfUpdateCmd(ctx context.Context, args []string, w io.Writer) error {
	ru := say.Russian()
	fs := flag.NewFlagSet("self-update", flag.ContinueOnError)
	check := fs.Bool("check", false, say.T(ru, "only say whether a newer dtlab is out"))
	force := fs.Bool("force", false, say.T(ru, "replace a development build too"))
	if err := fs.Parse(args); err != nil {
		return err
	}
	u := selfupdate.New()
	r, err := u.Latest(ctx)
	if err != nil {
		return err
	}
	exe, err := os.Executable()
	if err == nil {
		exe, err = filepath.EvalSymlinks(exe)
	}
	if err != nil {
		return err
	}
	selfupdate.Cleanup(exe)
	switch {
	case !selfupdate.Valid(version) && !*force:
		fmt.Fprintln(w, say.T(ru, fmt.Sprintf("This dtlab (%s) is a development build; dtlab self-update --force replaces it with %s.", version, r.Version)))
		return nil
	case !selfupdate.Newer(version, r.Version) && !(*force && version != r.Version):
		fmt.Fprintln(w, say.T(ru, fmt.Sprintf("dtlab %s is the newest.", version)))
	case *check:
		fmt.Fprintln(w, say.T(ru, fmt.Sprintf("dtlab %s is out (this one is %s): run dtlab self-update.", r.Version, version)))
		return nil
	default:
		bin, err := u.Download(ctx, r)
		if err != nil {
			return err
		}
		if err := selfupdate.Replace(exe, bin, r.Version); err != nil {
			return err
		}
		fmt.Fprintln(w, say.T(ru, fmt.Sprintf("dtlab updated from %s to %s.", version, r.Version)))
	}
	if *check {
		return nil
	}
	// Courses come from the same place as the binary.
	if os.Getenv("DTLAB_CATALOG_URL") == "" && os.Getenv("DTLAB_RELEASE_URL") != "" {
		os.Setenv("DTLAB_CATALOG_URL", r.Base+"catalog.json")
	}
	if _, err := os.Stat(filepath.Join(paths.Root(), "courses")); err != nil {
		return nil
	}
	return courseCmd(ctx, []string{"update"})
}
