import mongoose from 'mongoose';
import toJSONTransform from './toJSONTransform.js';

const courseSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  code: { type: String, required: true, trim: true, uppercase: true, unique: true }
}, { timestamps: true, toJSON: { transform: toJSONTransform } });

export default mongoose.model('Course', courseSchema);
