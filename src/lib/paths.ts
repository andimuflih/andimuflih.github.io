/**
 * Prefix relative internal paths with Astro's configured BASE_URL so the site
 * works identically on user sites (`https://user.github.io/`) and project
 * repositories (`https://user.github.io/repo-name/`).
 */
export function withBase(path: string): string {
  if (!path) return import.meta.env.BASE_URL;
  if (/^(https?:|mailto:|tel:|#)/i.test(path)) return path;

  const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  const clean = path.startsWith('/') ? path : `/${path}`;

  if (clean === '/') return base ? `${base}/` : '/';
  return `${base}${clean}`;
}

/**
 * Strip BASE_URL prefix so route-matching logic stays independent of hosting path.
 */
export function stripBase(pathname: string): string {
  const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  let result = pathname;
  if (base && result.startsWith(base)) {
    result = result.slice(base.length);
  }
  if (!result.startsWith('/')) result = `/${result}`;
  if (result.length > 1) result = result.replace(/\/+$/, '');
  return result || '/';
}

/**
 * Check whether a nav href corresponds to the active pathname.
 */
export function isActiveRoute(currentPathname: string, navPath: string): boolean {
  const current = stripBase(currentPathname);
  const target = navPath === '/' ? '/' : navPath.replace(/\/+$/, '');
  if (target === '/') return current === '/' || current === '/bio';
  return current === target || current.startsWith(`${target}/`);
}
