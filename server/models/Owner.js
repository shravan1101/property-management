import mongoose from 'mongoose';

const text = (maxlength, required = false) => ({ type: String, trim: true, default: '', maxlength, required });

const schema = new mongoose.Schema(
  {
    ownerName: text(120, true),
    phone: text(40, true),
    email: text(254),
    address: text(500),
    notes: text(2000),
  },
  { timestamps: true },
);

schema.index({ ownerName: 1 });

schema.methods.toPublic = function toPublic() {
  const { id, ownerName, phone, email, address, notes, createdAt, updatedAt } = this;
  return { id, ownerName, phone, email, address, notes, createdAt, updatedAt };
};

export const Owner = mongoose.model('Owner', schema);
