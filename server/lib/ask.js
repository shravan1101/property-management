// Asks questions in the terminal. Secret answers are not shown.
import readline from 'node:readline';
import { Writable } from 'node:stream';

export function createPrompt() {
  let hidden = false;
  const output = new Writable({
    write(chunk, encoding, done) {
      if (!hidden) process.stdout.write(chunk, encoding);
      done();
    },
  });
  const rl = readline.createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });
  rl.on('SIGINT', () => process.exit(1));
  const lines = rl[Symbol.asyncIterator]();

  return {
    async ask(question, secret = false) {
      if (process.stdin.isTTY) {
        // As the prompt, the question stays put when the line is redrawn.
        rl.setPrompt(question);
        rl.prompt();
      } else {
        process.stdout.write(question);
      }
      hidden = secret;
      const { value, done } = await lines.next();
      hidden = false;
      if (secret) process.stdout.write('\n');
      if (done) throw new Error('Cancelled.');
      return value;
    },
    close: () => rl.close(),
  };
}
