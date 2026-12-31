import mongoose from 'mongoose';

const schema = new mongoose.Schema({ _id: String, value: { type: Number, default: 0 } });

export const Counter = mongoose.model('Counter', schema);

// The counter only goes up, so a deleted property's ID is never used again.
export async function nextPropertyId() {
  const { value } = await Counter.findOneAndUpdate(
    { _id: 'property' },
    { $inc: { value: 1 } },
    { upsert: true, returnDocument: 'after' },
  );
  return `PROP-${String(value).padStart(4, '0')}`;
}
