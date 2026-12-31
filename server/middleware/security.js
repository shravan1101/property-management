import helmet from 'helmet';

// The app is served over plain HTTP on the local network, so the headers that
// force HTTPS are off. They would stop other devices from loading it.
export const securityHeaders = helmet({
  contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } },
  strictTransportSecurity: false,
  crossOriginOpenerPolicy: false,
  originAgentCluster: false,
});

export function noStore(req, res, next) {
  res.set('Cache-Control', 'no-store');
  next();
}
