import mongoose from 'mongoose';
import { priorities, statuses } from '../validation/issue.js';

const issueSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
  description: { type: String, trim: true, maxlength: 2000, default: '' },
  priority: { type: String, enum: priorities, default: 'Medium' },
  status: { type: String, enum: statuses, default: 'Open' },
  labels: { type: [String], default: [] },
  dueDate: { type: Date, default: null }
}, { timestamps: true });

export default mongoose.model('Issue', issueSchema);
