/** SVG path for a square with rounded corners. Starts at the top center and runs clockwise, so it can fill like a progress ring. */
export function framePath(x: number, y: number, size: number, r: number) {
  const side = size - 2 * r
  return `M${x + size / 2} ${y}h${side / 2}a${r} ${r} 0 0 1 ${r} ${r}v${side}a${r} ${r} 0 0 1 ${-r} ${r}h${-side}a${r} ${r} 0 0 1 ${-r} ${-r}v${-side}a${r} ${r} 0 0 1 ${r} ${-r}Z`
}
