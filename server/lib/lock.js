// Runs changes one after another, so a check and the change it protects can't be
// split by another request (two admins removing each other, for example).
// Enough for this app: there is only one server process.
let queue = Promise.resolve();

export function oneAtATime(task) {
  const result = queue.then(task);
  queue = result.catch(() => {});
  return result;
}
