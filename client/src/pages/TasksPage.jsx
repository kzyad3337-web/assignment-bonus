import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { createCourse, getCourses } from '../api/courses.js';
import { createTask, getTasks } from '../api/tasks.js';
import TaskList from '../components/TaskList.jsx';

export default function TasksPage() {
  const [courses, setCourses] = useState([]); const [items, setItems] = useState([]);
  const [status, setStatus] = useState(''); const [course, setCourse] = useState(''); const [page, setPage] = useState(1); const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const [title, setTitle] = useState(''); const [newCourseName, setNewCourseName] = useState(''); const [newCourseCode, setNewCourseCode] = useState(''); const [taskCourse, setTaskCourse] = useState('');
  const refresh = useCallback(async (message = '') => {
    if (message) { setError(message); return; }
    setError(''); setLoading(true);
    try { const result = await getTasks({ ...(status && { status }), ...(course && { course }), page, limit: 8 }); setItems(result.items); setTotal(result.total); }
    catch (err) { setError(err.message); } finally { setLoading(false); }
  }, [status, course, page]);
  useEffect(() => { getCourses().then(setCourses).catch((err) => setError(err.message)); }, []);
  useEffect(() => { refresh(); }, [refresh]);
  async function addTask(event) { event.preventDefault(); setError(''); setNotice(''); try { await createTask({ title, course: taskCourse }); setTitle(''); setNotice('Task added'); refresh(); } catch (err) { setError(err.message); } }
  async function addCourse(event) { event.preventDefault(); setError(''); setNotice(''); try { const created = await createCourse({ name: newCourseName, code: newCourseCode }); setCourses((current) => [...current, created]); setTaskCourse(created.id); setCourse(created.id); setNewCourseName(''); setNewCourseCode(''); setNotice('Course added'); } catch (err) { setError(err.message); } }
  return <main className="shell">
    <header className="topbar"><Link className="brand" to="/">◈ <span>Study<span className="brand-accent">Tracker</span></span></Link><span className="date-label">YOUR STUDY SPACE</span></header>
    <section className="hero"><div><p className="eyebrow">A LITTLE PROGRESS, EVERY DAY</p><h1>Make room for<br/><em>what matters.</em></h1><p className="hero-copy">Keep your coursework clear, calm, and moving forward.</p></div><div className="hero-mark">✳</div></section>
    {error && <div className="message error" role="alert">{error}</div>}{notice && <div className="message success">{notice}</div>}
    <div className="content-grid"><section className="main-column"><div className="section-heading"><div><p className="eyebrow">YOUR WORK</p><h2>Tasks <span className="count">{total}</span></h2></div><div className="filters"><select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status"><option value="">Every status</option><option value="todo">To do</option><option value="doing">Doing</option><option value="done">Done</option></select><select value={course} onChange={(e) => { setCourse(e.target.value); setPage(1); }} aria-label="Filter by course"><option value="">Every course</option>{courses.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div></div>
      {loading ? <p className="empty">Loading your tasks…</p> : <TaskList items={items} onChange={refresh}/>}
      <div className="pagination"><span>Page {page} of {Math.max(1, Math.ceil(total / 8))}</span><div><button disabled={page <= 1} onClick={() => setPage((n) => n - 1)}>← Previous</button><button disabled={page * 8 >= total} onClick={() => setPage((n) => n + 1)}>Next →</button></div></div>
      <form className="inline-form" onSubmit={addTask}><h3>Quick add a task</h3><input required maxLength="120" placeholder="What needs doing?" value={title} onChange={(e) => setTitle(e.target.value)}/><select required value={taskCourse} onChange={(e) => setTaskCourse(e.target.value)}><option value="">Choose a course</option>{courses.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><button className="primary" disabled={!courses.length}>Add task <span>↗</span></button></form>
    </section><aside className="side-column"><form className="panel" onSubmit={addCourse}><p className="eyebrow">START ORGANISING</p><h2>A new course</h2><label>Course name<input required minLength="2" maxLength="80" placeholder="e.g. Web Programming" value={newCourseName} onChange={(e) => setNewCourseName(e.target.value)}/></label><label>Course code<input required placeholder="e.g. WEB101" value={newCourseCode} onChange={(e) => setNewCourseCode(e.target.value)}/></label><button className="primary">Create course <span>↗</span></button></form>
      <div className="panel course-panel"><p className="eyebrow">YOUR COURSES</p><h2>In progress</h2>{courses.length ? courses.map((item) => <Link className="course-link" key={item.id} to={`/courses/${item.id}`}><span className="course-dot">◦</span><span>{item.name}<small>{item.code}</small></span><span className="arrow">↗</span></Link>) : <p className="muted">Your courses will appear here.</p>}</div></aside></div>
    <footer>Small steps count. Keep going.</footer>
  </main>;
}
