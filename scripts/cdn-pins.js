/**
 * CDN URLs in the docs pin the package's minor (`@uiuxicons/core@0.9/…`). jsDelivr and unpkg
 * resolve `@0` to the latest 0.x, which would take a breaking minor the day it is published;
 * a minor pin takes fixes only. A release that changes the minor rewrites the pins.
 */

/** Files whose CDN URLs follow the package's minor. */
export const CDN_DOCS = [
  'README.md',
  'docs/02-download.md',
  'packages/core/README.md',
];

/** Every `@uiuxicons/<package>@<range>/` in a text, with the range as written. */
export const CDN_URL = /@uiuxicons\/[a-z-]+@([0-9][0-9.]*)\//g;

/** The CDN range of a version: its major and minor (`0.9.0` → `0.9`). */
export function cdnRange(version) {
  return version.split('.').slice(0, 2).join('.');
}

/** The text with every CDN URL pinned to `range`. */
export function pinCdnUrls(text, range) {
  return text.replace(CDN_URL, (url, current) => url.replace(`@${current}/`, `@${range}/`));
}
