import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { deleteCourse, getCourse } from '../api/courses.js';
import { getTasks } from '../api/tasks.js';
import TaskList from '../components/TaskList.jsx';

export default function CoursePage() {
  const { id } = useParams(); const navigate = useNavigate(); const [course, setCourse] = useState(null); const [items, setItems] = useState([]); const [error, setError] = useState(''); const [loading, setLoading] = useState(true);
  async function load(message = '') { if (message) { setError(message); return; } setError(''); try { const [c, result] = await Promise.all([getCourse(id), getTasks({ course: id, limit: 50 })]); setCourse(c); setItems(result.items); } catch (err) { setError(err.message); } finally { setLoading(false); } }
  useEffect(() => { load(); }, [id]);
  async function removeCourse() { try { await deleteCourse(id); navigate('/'); } catch (err) { setError(err.message); } }
  if (loading) return <main className="shell"><p className="empty">Loading course…</p></main>;
  return <main className="shell"><header className="topbar"><Link className="brand" to="/">◈ <span>Study<span className="brand-accent">Tracker</span></span></Link><Link className="back-link" to="/">← All tasks</Link></header>
    {error && <div className="message error" role="alert">{error}</div>}{course && <><section className="course-hero"><p className="eyebrow">COURSE · {course.code}</p><h1>{course.name}</h1><p>Everything you’re working on for this course.</p><button className="text-button danger" onClick={removeCourse}>Delete course</button></section><div className="section-heading"><div><p className="eyebrow">COURSEWORK</p><h2>Tasks <span className="count">{items.length}</span></h2></div></div><TaskList items={items} onChange={load}/></>}
  </main>;
}
