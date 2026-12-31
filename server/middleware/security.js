import helmet from 'helmet';
import { inlineScriptHashes } from '../lib/website.js';

// Everything comes from this server; nothing may load from the internet.
// The app is served over plain HTTP on the local network, so the headers that
// force HTTPS are off. They would stop other devices from loading it.
export const securityHeaders = () =>
  helmet({
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", ...inlineScriptHashes()],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'blob:'], // blob: previews before uploading
        mediaSrc: ["'self'", 'blob:'],
        fontSrc: ["'self'", 'data:'],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
    strictTransportSecurity: false,
    crossOriginOpenerPolicy: false,
    originAgentCluster: false,
  });

export function noStore(req, res, next) {
  res.set('Cache-Control', 'no-store');
  next();
}
