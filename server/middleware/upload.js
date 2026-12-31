import { randomUUID } from 'node:crypto';
import multer from 'multer';
import { LIMITS, MAX_FILES, removeTemp, tempDir } from '../lib/media.js';
import { HttpError } from './errors.js';

const PROBLEMS = {
  LIMIT_FILE_SIZE: 'Videos must be 500 MB or smaller, and images 10 MB or smaller.',
  LIMIT_FILE_COUNT: `Send ${MAX_FILES} files or fewer at a time.`,
};

// Saves the incoming files to the temporary folder.
export function receive(config, field, maxCount) {
  const handler = multer({
    storage: multer.diskStorage({
      destination: tempDir(config),
      filename: (req, file, done) => done(null, `${randomUUID()}.upload`),
    }),
    limits: { fileSize: LIMITS.video, files: maxCount, fields: 0 },
    defParamCharset: 'utf8', // file names with accents or other scripts
  }).array(field, maxCount);

  return (req, res, next) =>
    handler(req, res, async (error) => {
      if (error) {
        await removeTemp(req.files ?? []);
        if (!(error instanceof multer.MulterError) && error.code) return next(error); // disk trouble
        return next(new HttpError(400, PROBLEMS[error.code] ?? 'The upload could not be read.'));
      }
      if (!req.files?.length) return next(new HttpError(400, 'Choose a file to upload.'));
      next();
    });
}
