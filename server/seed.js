import mongoose from 'mongoose';
import config from './config.js';
import Course from './models/Course.js';
import Task from './models/Task.js';

await mongoose.connect(process.env.MONGODB_URI ?? config.mongodbUri);
const definitions = [
  { name: 'Web Programming', code: 'WEB101' },
  { name: 'Data Structures', code: 'CS201' },
  { name: 'Computer Networks', code: 'CS301' }
];
for (const definition of definitions) {
  const course = await Course.findOneAndUpdate({ code: definition.code }, { $setOnInsert: definition }, { upsert: true, returnDocument: 'after' });
  await Task.updateOne({ title: `Review ${course.name}`, course: course._id }, { $setOnInsert: { title: `Review ${course.name}`, course: course._id, status: 'todo' } }, { upsert: true });
}
console.log('Seed data is ready.');
await mongoose.disconnect();
