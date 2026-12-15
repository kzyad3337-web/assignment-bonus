import { Router } from 'express';
import Course from '../models/Course.js';
import Task from '../models/Task.js';
import HttpError from '../middleware/HttpError.js';

const router = Router();

router.get('/', async (_req, res) => {
  res.json(await Course.find().sort({ name: 1 }));
});

router.get('/:id', async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw new HttpError(404, 'Course not found');
  res.json(course);
});

router.post('/', async (req, res) => {
  const course = await Course.create({ name: req.body.name, code: req.body.code });
  res.status(201).json(course);
});

router.patch('/:id', async (req, res) => {
  const updates = {};
  if (Object.hasOwn(req.body, 'name')) updates.name = req.body.name;
  if (Object.hasOwn(req.body, 'code')) updates.code = req.body.code;
  const course = await Course.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true, context: 'query' });
  if (!course) throw new HttpError(404, 'Course not found');
  res.json(course);
});

router.delete('/:id', async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw new HttpError(404, 'Course not found');
  if (await Task.exists({ course: course._id })) throw new HttpError(409, 'Course still has tasks');
  await course.deleteOne();
  res.status(204).end();
});

export default router;
