import mongoose from 'mongoose';
import toJSONTransform from './toJSONTransform.js';

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, minlength: 1, maxlength: 120 },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  status: { type: String, enum: ['todo', 'doing', 'done'], default: 'todo' },
  dueDate: { type: Date }
}, { timestamps: true, toJSON: { transform: toJSONTransform } });

export default mongoose.model('Task', taskSchema);
