import { BrowserRouter, Route, Routes } from 'react-router-dom';
import TasksPage from './pages/TasksPage.jsx';
import CoursePage from './pages/CoursePage.jsx';
import './styles.css';

export default function App() {
  return <BrowserRouter><Routes><Route path="/" element={<TasksPage/>}/><Route path="/courses/:id" element={<CoursePage/>}/><Route path="*" element={<TasksPage/>}/></Routes></BrowserRouter>;
}
