import { deleteTask, updateTask } from '../api/tasks.js';

export default function TaskList({ items, onChange }) {
  async function changeStatus(task, status) {
    try { await updateTask(task.id, { status }); onChange(); } catch (error) { onChange(error.message); }
  }
  async function remove(task) {
    try { await deleteTask(task.id); onChange(); } catch (error) { onChange(error.message); }
  }
  if (!items.length) return <p className="empty">No tasks here yet. Add one to get started.</p>;
  return <div className="task-list">{items.map((task) => <article className="task" key={task.id}>
    <div className="task-copy"><span className={`badge ${task.status}`}>{task.status}</span><h3>{task.title}</h3><p>{task.course?.name ?? ''}{task.dueDate ? ` · Due ${new Date(task.dueDate).toLocaleDateString()}` : ''}</p></div>
    <div className="task-actions"><select aria-label={`Status for ${task.title}`} value={task.status} onChange={(event) => changeStatus(task, event.target.value)}><option value="todo">To do</option><option value="doing">Doing</option><option value="done">Done</option></select><button className="text-button" onClick={() => remove(task)}>Delete</button></div>
  </article>)}</div>;
}
