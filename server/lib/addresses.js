import os from 'node:os';

const VIRTUAL = /vmware|virtualbox|vethernet|bluetooth|loopback|local area connection\*/i;

// The addresses other devices on the same network can use for this PC.
export function lanAddresses(interfaces = os.networkInterfaces()) {
  const found = Object.entries(interfaces).flatMap(([name, list]) =>
    list.filter((a) => a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.')).map((a) => ({ name, address: a.address })));
  const real = found.filter((a) => !VIRTUAL.test(a.name));
  return real.length ? real : found;
}
