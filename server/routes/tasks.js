import { Router } from 'express';
import mongoose from 'mongoose';
import Task from '../models/Task.js';
import Course from '../models/Course.js';
import HttpError from '../middleware/HttpError.js';

const router = Router();
const statuses = ['todo', 'doing', 'done'];

router.get('/', async (req, res) => {
  const { status, course } = req.query;
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 10);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw new HttpError(400, 'Invalid pagination values');
  }
  if (status && !statuses.includes(status)) throw new HttpError(400, 'Invalid status');
  if (course && !mongoose.isValidObjectId(course)) throw new HttpError(400, 'Invalid id');
  const filter = {};
  if (status) filter.status = status;
  if (course) filter.course = course;
  const [items, total] = await Promise.all([
    Task.find(filter).populate('course', 'name code').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Task.countDocuments(filter)
  ]);
  res.json({ items, page, limit, total });
});

router.get('/:id', async (req, res) => {
  const task = await Task.findById(req.params.id).populate('course', 'name code');
  if (!task) throw new HttpError(404, 'Task not found');
  res.json(task);
});

router.post('/', async (req, res) => {
  const course = await Course.findById(req.body.course);
  if (!course) throw new HttpError(404, 'Course does not exist');
  const task = await Task.create({ title: req.body.title, course: course._id, status: req.body.status, dueDate: req.body.dueDate });
  await task.populate('course', 'name code');
  res.status(201).json(task);
});

router.patch('/:id', async (req, res) => {
  const updates = {};
  for (const field of ['title', 'status', 'dueDate']) {
    if (Object.hasOwn(req.body, field)) updates[field] = req.body[field];
  }
  const task = await Task.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true, context: 'query' }).populate('course', 'name code');
  if (!task) throw new HttpError(404, 'Task not found');
  res.json(task);
});

router.delete('/:id', async (req, res) => {
  const task = await Task.findByIdAndDelete(req.params.id);
  if (!task) throw new HttpError(404, 'Task not found');
  res.status(204).end();
});

export default router;
