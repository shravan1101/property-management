import mongoose from 'mongoose';
import { ROLES } from '../config/constants.js';

// Usernames and emails match whatever their capital letters.
export const IGNORE_CASE = { locale: 'en', strength: 2 };

const schema = new mongoose.Schema(
  {
    username: { type: String, required: true, trim: true, maxlength: 40 },
    email: { type: String, required: true, trim: true, maxlength: 254 },
    password: { type: String, required: true, select: false }, // bcrypt hash
    role: { type: String, enum: ROLES, required: true },
    isActive: { type: Boolean, default: true },
    // Raising this signs the user out everywhere.
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true },
);

schema.index({ username: 1 }, { unique: true, collation: IGNORE_CASE });
schema.index({ email: 1 }, { unique: true, collation: IGNORE_CASE });

// Lists what the API returns, so a new field is private until added here.
schema.methods.toPublic = function toPublic() {
  const { id, username, email, role, isActive, createdAt } = this;
  return { id, username, email, role, isActive, createdAt };
};

export const User = mongoose.model('User', schema);
