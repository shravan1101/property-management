import mongoose from 'mongoose';
import { MAX_CUSTOM } from '../config/constants.js';

const text = (maxlength, required = false) => ({ type: String, trim: true, default: '', maxlength, required });
const amount = { type: Number, min: 0, default: null };

const mediaSchema = new mongoose.Schema({
  kind: { type: String, enum: ['image', 'video'], required: true },
  filename: { type: String, required: true }, // made by the server
  originalName: { type: String, required: true, maxlength: 255 },
  relativePath: { type: String, required: true }, // inside the upload folder
  mimeType: { type: String, required: true },
  size: { type: Number, required: true },
  uploadedAt: { type: Date, default: Date.now },
});

const schema = new mongoose.Schema(
  {
    propertyId: { type: String, required: true, unique: true, immutable: true },
    propertyName: text(160, true),
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'Owner', required: true },
    propertyType: text(MAX_CUSTOM, true),
    status: text(MAX_CUSTOM, true),
    location: { city: text(80, true), area: text(80) },
    address: text(500, true),
    price: amount, // rupees; null until someone sets it
    description: text(5000),
    specifications: {
      size: amount,
      sizeUnit: text(20),
      bedrooms: amount,
      bathrooms: amount,
      floors: amount,
      parking: amount,
      yearBuilt: amount,
      extra: [{ _id: false, label: text(60, true), value: text(200, true) }],
    },
    media: [mediaSchema],
    coverMediaId: { type: mongoose.Schema.Types.ObjectId, default: null },
  },
  { timestamps: true },
);

schema.index({ owner: 1 });
schema.index({ status: 1 });
schema.index({ propertyType: 1 });
schema.index({ 'location.city': 1, 'location.area': 1 });
schema.index({ propertyName: 1 });
schema.index({ createdAt: -1 });

// The owner must be populated. File names and paths stay on the server.
schema.methods.toPublic = function toPublic() {
  const { propertyId, propertyName, propertyType, status, address, price, description, createdAt, updatedAt } = this;
  const { location, specifications } = this.toObject();
  const owner = this.owner && { id: this.owner.id, ownerName: this.owner.ownerName, phone: this.owner.phone, email: this.owner.email };
  return {
    propertyId,
    propertyName,
    owner,
    propertyType,
    status,
    location,
    address,
    price,
    description,
    specifications,
    media: this.media.map(({ id, kind, originalName, mimeType, size, uploadedAt }) => ({
      id,
      kind,
      // The time makes a replaced file load again instead of coming from the cache.
      url: `/api/properties/${propertyId}/media/${id}?v=${uploadedAt.getTime()}`,
      originalName,
      mimeType,
      size,
      uploadedAt,
    })),
    coverMediaId: this.coverMediaId?.toString() ?? null,
    createdAt,
    updatedAt,
  };
};

export const Property = mongoose.model('Property', schema);
