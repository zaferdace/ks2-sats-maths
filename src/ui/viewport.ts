/** Keep the app inside the visible Safari window across launch, rotation and split view.
 * A pinch changes the visual scale alone: keep the layout stable while the reader zooms.
 */
export function fitAppToViewport() {
  const viewport = window.visualViewport;
  if (!viewport) return;

  let layoutWidth = 0;
  let scale = viewport.scale;
  const fit = (newWindow: boolean) => {
    const width = document.documentElement.clientWidth;
    if (viewport.width <= 0 || width <= 0) return;
    if (!newWindow && width === layoutWidth && viewport.scale > 1 && viewport.scale !== scale) return;
    layoutWidth = width;
    scale = viewport.scale;
    const available = Math.floor(Math.min(width, viewport.width));
    document.documentElement.style.setProperty('--studio-window', `${available}px`);
  };
  const resize = () => fit(false);
  const reopen = () => requestAnimationFrame(() => fit(true));
  fit(true);
  viewport.addEventListener('resize', resize);
  window.addEventListener('resize', resize);
  window.addEventListener('pageshow', reopen);
  window.addEventListener('orientationchange', reopen);
}
