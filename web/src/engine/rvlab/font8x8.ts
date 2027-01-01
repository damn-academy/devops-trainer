// The 8×8 font ROM: 96 characters from 0x20 to 0x7F, eight rows of one byte,
// top row first, bit 7 is the left pixel. The glyphs are font8x8_basic by
// Daniel Hepper (public domain, https://github.com/dhepper/font8x8), based on
// the public-domain VGA font; the bit order is reversed here so that bit 7
// is the left pixel. Character 0x7F is blank.

const B64 =
  'AAAAAAAAAAAYPDwYGAAYAGxsAAAAAAAAbGz+bP5sbAAwfMB4DPgwAADGzBgwZsYAOGw4dtzMdgBgYMAAAAAAABgwYGBgMBgAYDAYGBgwYAAAZjz/PGYAAAAwMPwwMAAAAAAAAAAwMGAAAAD8AAAAAAAAAAAAMDAABgwYMGDAgAB8xs7e9uZ8ADBwMDAwMPwAeMwMOGDM/AB4zAw4DMx4ABw8bMz+DB4A/MD4DAzMeAA4YMD4zMx4APzMDBgwMDAAeMzMeMzMeAB4zMx8DBhwAAAwMAAAMDAAADAwAAAwMGAYMGDAYDAYAAAA/AAA/AAAYDAYDBgwYAB4zAwYMAAwAHzG3t7ewHgAMHjMzPzMzAD8ZmZ8Zmb8ADxmwMDAZjwA+GxmZmZs+AD+Ymh4aGL+AP5iaHhoYPAAPGbAwM5mPgDMzMz8zMzMAHgwMDAwMHgAHgwMDMzMeADmZmx4bGbmAPBgYGBiZv4Axu7+/tbGxgDG5vbezsbGADhsxsbGbDgA/GZmfGBg8AB4zMzM3HgcAPxmZnxsZuYAeMzgcBzMeAD8tDAwMDB4AMzMzMzMzPwAzMzMzMx4MADGxsbW/u7GAMbGbDg4bMYAzMzMeDAweAD+xowYMmb+AHhgYGBgYHgAwGAwGAwGAgB4GBgYGBh4ABA4bMYAAAAAAAAAAAAAAP8wMBgAAAAAAAAAeAx8zHYA4GBgfGZm3AAAAHjMwMx4ABwMDHzMzHYAAAB4zPzAeAA4bGDwYGDwAAAAdszMfAz44GBsdmZm5gAwAHAwMDB4AAwADAwMzMx44GBmbHhs5gBwMDAwMDB4AAAAzP7+1sYAAAD4zMzMzAAAAHjMzMx4AAAA3GZmfGDwAAB2zMx8DB4AANx2ZmDwAAAAfMB4DPgAEDB8MDA0GAAAAMzMzMx2AAAAzMzMeDAAAADG1v7+bAAAAMZsOGzGAAAAzMzMfAz4AAD8mDBk/AAcMDDgMDAcABgYGAAYGBgA4DAwHDAw4AB23AAAAAAAAAAAAAAAAAAA';

export function fontRom(): Uint8Array {
  const s = atob(B64);
  const a = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
  return a;
}
