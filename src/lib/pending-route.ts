let pendingRoute: string | null = null;

export function rememberPendingRoute(route: string) {
  pendingRoute = route;
}

export function hasPendingRoute() {
  return Boolean(pendingRoute);
}

export function clearPendingRoute() {
  pendingRoute = null;
}
