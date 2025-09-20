import React, { useState, useEffect } from "react";
import confetti from "canvas-confetti";
import "./App.css";

function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const stored = localStorage.getItem(key);
      return stored ? JSON.parse(stored) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }, [key, value]);

  return [value, setValue];
}

const TodoApp = () => {
  const [tasks, setTasks] = useLocalStorage("todoTasks", []);
  const [editingTask, setEditingTask] = useState(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [showGoalsModal, setShowGoalsModal] = useState(false);
  const [showCelebration, setShowCelebration] = useState(null);
  const [celebratedGoals, setCelebratedGoals] = useState([]);
  const [filter, setFilter] = useState("all");
  const [customDate, setCustomDate] = useState("");
  const [username, setUsername] = useLocalStorage("username", "");
  const [showNameModal, setShowNameModal] = useState(!username);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    date: "",
    time: "",
  });

  const generateId = () =>
    tasks.length > 0 ? Math.max(...tasks.map((t) => t.id)) + 1 : 1;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleAddTask = () => {
    if (!formData.title.trim() || !formData.date) return;
    const newTask = {
      id: generateId(),
      title: formData.title.trim(),
      description: formData.description.trim(),
      date: formData.date,
      time: formData.time,
      completed: false,
    };
    setTasks((prev) => [...prev, newTask]);
    setFormData({ title: "", description: "", date: "", time: "" });
    const modal = window.bootstrap.Modal.getInstance(
      document.getElementById("addTaskModal")
    );
    modal?.hide();
  };

  const startEditing = (task) => {
    setEditingTask(task.id);
    setFormData({
      title: task.title,
      description: task.description,
      date: task.date,
      time: task.time,
    });
  };

  const saveEdit = () => {
    if (!formData.title.trim()) return;
    setTasks((prev) =>
      prev.map((task) =>
        task.id === editingTask
          ? {
              ...task,
              title: formData.title.trim(),
              description: formData.description.trim(),
              date: formData.date,
              time: formData.time,
            }
          : task
      )
    );
    setEditingTask(null);
    setFormData({ title: "", description: "", date: "", time: "" });
  };

  const cancelEdit = () => {
    setEditingTask(null);
    setFormData({ title: "", description: "", date: "", time: "" });
  };

  const confirmDelete = (id) => setDeleteConfirmId(id);
  const deleteTask = () => {
    setTasks((prev) => prev.filter((task) => task.id !== deleteConfirmId));
    setDeleteConfirmId(null);
  };

const toggleComplete = (id) => {
  setTasks((prev) =>
    prev.map((task) => {
      if (task.id === id) {
        const newCompleted = !task.completed;
        // Trigger confetti when task is marked completed
        if (newCompleted) {
          confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
        }
        return { ...task, completed: newCompleted };
      }
      return task;
    })
  );
};


  const formatDateTime = (date, time) => {
    if (!date) return "";
    const d = new Date(date + (time ? "T" + time : ""));
    return d.toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: time ? "2-digit" : undefined,
      minute: time ? "2-digit" : undefined,
    });
  };

  const isOverdue = (date, completed) => {
    if (!date || completed) return false;
    const taskDate = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return taskDate < today;
  };

  const completedCount = tasks.filter((t) => t.completed).length;
  const totalCount = tasks.length;
  const overdueCount = tasks.filter((t) => isOverdue(t.date, t.completed))
    .length;

  // Goals progress
  const completedToday = tasks.filter((t) => {
    if (!t.completed || !t.date) return false;
    const today = new Date().toLocaleDateString("en-US", {
      timeZone: "Asia/Manila",
    });
    const taskDate = new Date(t.date).toLocaleDateString("en-US", {
      timeZone: "Asia/Manila",
    });
    return taskDate === today;
  }).length;

  const completedThisWeek = tasks.filter((t) => {
    if (!t.completed || !t.date) return false;
    const taskDate = new Date(t.date);
    const now = new Date();
    const day = now.getDay();
    const diffToSunday = now.getDate() - day;
    const weekStart = new Date(now);
    weekStart.setDate(diffToSunday);
    weekStart.setHours(0, 0, 0, 0);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);
    weekEnd.setHours(23, 59, 59, 999);
    return taskDate >= weekStart && taskDate <= weekEnd;
  }).length;

  const goals = [
    { id: 1, text: "Finish 5 tasks today", target: 5, progress: completedToday },
    { id: 2, text: "Complete 10 tasks this week", target: 10, progress: completedThisWeek },
    { id: 3, text: "Reach 20 total completed tasks", target: 20, progress: completedCount }
  ];

  useEffect(() => {
    goals.forEach((g) => {
      if (g.progress >= g.target && !celebratedGoals.includes(g.id)) {
        confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 } });
        setShowCelebration(g.id);
        setCelebratedGoals((prev) => [...prev, g.id]);
      }
    });
  }, [completedToday, completedThisWeek, completedCount, celebratedGoals]);

  // Filtering
  const filteredTasks = tasks.filter((t) => {
    if (filter === "all") return true;
    if (!t.date) return false;
    const taskDate = new Date(t.date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (filter === "today") {
      return taskDate.toDateString() === today.toDateString();
    }

    if (filter === "week") {
      const day = today.getDay();
      const diffToSunday = today.getDate() - day;
      const weekStart = new Date(today);
      weekStart.setDate(diffToSunday);
      weekStart.setHours(0, 0, 0, 0);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);
      weekEnd.setHours(23, 59, 59, 999);
      return taskDate >= weekStart && taskDate <= weekEnd;
    }

    if (filter === "month") {
      return taskDate.getMonth() === today.getMonth() &&
        taskDate.getFullYear() === today.getFullYear();
    }

    if (filter?.customDate) {
      const cd = new Date(filter.customDate);
      return taskDate.toDateString() === cd.toDateString();
    }

    return true;
  });

const clearAll = () => {
  if (window.confirm("Are you sure you want to clear all tasks and reset your name?")) {
    setTasks([]);
    setUsername("");
    setShowNameModal(true);
    setFilter("all");      
    setCustomDate("");     
  }
};


  // --- JSX START ---
  return (
    <div className="container mt-3">
      <link
        href="https://cdnjs.cloudflare.com/ajax/libs/bootstrap/5.3.0/css/bootstrap.min.css"
        rel="stylesheet"
      />
      <link
        href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css"
        rel="stylesheet"
      />
      <link
        href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.1/font/bootstrap-icons.css"
        rel="stylesheet"
      />

  {/* Header */}
<div className="row mb-3 align-items-center">
  <div className="col-12 d-flex justify-content-between align-items-center flex-wrap">
    <h1 className="text-primary mb-0 d-flex align-items-center">
      <img
        src="/todo.png"
        alt="logo"
        className="me-2"
        style={{ width: 24 }}
      />
      {/* Smaller text on mobile */}
      <span className="fs-6 d-inline d-md-inline text-truncate" style={{ maxWidth: '150px' }}>
        {username ? `${username}'s To-Do List` : "My To-Do List"}
      </span>
    </h1>

    <div className="d-flex gap-1">
      <button className="btn btn-warning btn-sm d-flex align-items-center p-1"  onClick={clearAll}>
        <i className="bi bi-trash fs-6"></i>
        <span className="d-none d-md-inline ms-1">Clear All</span>
      </button>
      <button className="btn btn-info btn-sm d-flex align-items-center p-1" onClick={() => setShowGoalsModal(true)}>
        <i className="fas fa-bullseye fs-6"></i>
        <span className="d-none d-md-inline ms-1">Goals</span>
      </button>
      <button
        className="btn btn-success btn-sm d-flex align-items-center p-1"
        data-bs-toggle="modal"
        data-bs-target="#addTaskModal"
        disabled={editingTask}
      >
        <i className="fas fa-plus fs-6"></i>
        <span className="d-none d-md-inline ms-1">Add Task</span>
      </button>
    </div>
  </div>
</div>


   {/* Stats */}
<div className="d-flex flex-wrap justify-content-around mb-3">
  <div className="text-center text-white bg-primary rounded p-2 m-1 flex-fill" style={{ minWidth: "90px" }}>
    <h6 className="mb-1 fs-6 fs-md-5">Total Tasks</h6>
    <h3 className="mb-0 fs-5 fs-md-3">{totalCount}</h3>
  </div>
  <div className="text-center text-white bg-success rounded p-2 m-1 flex-fill" style={{ minWidth: "90px" }}>
    <h6 className="mb-1 fs-6 fs-md-5">Completed</h6>
    <h3 className="mb-0 fs-5 fs-md-3">{completedCount}</h3>
  </div>
  <div className="text-center text-white bg-danger rounded p-2 m-1 flex-fill" style={{ minWidth: "90px" }}>
    <h6 className="mb-1 fs-6 fs-md-5">Overdue</h6>
    <h3 className="mb-0 fs-5 fs-md-3">{overdueCount}</h3>
  </div>
</div>


{/* Filter */}
<div className="row mb-3">
  <div className="col-12 d-flex gap-2 flex-wrap">
    
    {/* Desktop buttons + date input */}
    <div className="d-none d-md-flex flex-wrap gap-2 align-items-center">
      <button
        className={`btn btn-outline-primary ${filter === "all" ? "active" : ""}`}
        onClick={() => setFilter("all")}
      >
        All
      </button>
      <button
        className={`btn btn-outline-primary ${filter === "today" ? "active" : ""}`}
        onClick={() => setFilter("today")}
      >
        Today
      </button>
      <button
        className={`btn btn-outline-primary ${filter === "week" ? "active" : ""}`}
        onClick={() => setFilter("week")}
      >
        This Week
      </button>
      <button
        className={`btn btn-outline-primary ${filter === "month" ? "active" : ""}`}
        onClick={() => setFilter("month")}
      >
        This Month
      </button>
      <input
        type="text"
        placeholder="Select Date"
        className="form-control w-auto"
        value={customDate}
        onFocus={(e)=>e.target.type='date'}
        onChange={e => {
          setCustomDate(e.target.value);
          setFilter({ customDate: e.target.value });
        }}
      />
    </div>

   {/* Mobile Dropdown */}
<div className="d-md-none w-100">
  <select
    className="form-select"
    value={
      filter.customDate ? `custom:${filter.customDate}` : filter.value
    }
    onChange={e => {
      const val = e.target.value;
      if (val.startsWith("custom:")) {
        setFilter({ value: "custom", customDate: "" });
      } else {
        setFilter({ value: val });
      }
    }}
  >
    <option value="all">All</option>
    <option value="today">Today</option>
    <option value="week">This Week</option>
    <option value="month">This Month</option>
    <option value={`custom:custom`}>Custom Date</option>
  </select>

  {/* Show date input only if custom is selected */}
  {filter.value === "custom" && (
    <input
      type="text"
      placeholder="Select Date"
      className="form-control mt-2"
      value={filter.customDate}
      onFocus={(e)=>e.target.type='date'}
      onChange={e => setFilter({ value: "custom", customDate: e.target.value })}
    />
  )}
</div>
  </div>
</div>

 {/* Tasks */}
<div className="row">
  {filteredTasks.length === 0 ? (
    <div className="text-center py-5 text-muted">
      <i className="fas fa-clipboard-list fa-3x mb-3"></i>
      <h5>No tasks</h5>
      <p>Click "Add Task" to create one.</p>
    </div>
  ) : (
    filteredTasks.map((task) => (
      <div key={task.id} className="col-lg-6 mb-2">
        <div
          className={`card h-100 ${
            task.completed ? "bg-light" : ""
          } ${isOverdue(task.date, task.completed) ? "border-danger" : ""}`}
        >
          <div className="card-body">
            {editingTask === task.id ? (
              <div>
                <input
                  type="text"
                  className="form-control mb-2"
                  value={formData.title}
                  name="title"
                  onChange={handleInputChange}
                  placeholder="Task title"
                />
                <textarea
                  className="form-control mb-2"
                  value={formData.description}
                  name="description"
                  onChange={handleInputChange}
                  placeholder="Description"
                />
                <input
                  type="text"
                  placeholder="Select Date"
                  className="form-control mb-2"
                  value={formData.date}
                  name="date"
                  onFocus={(e)=>e.target.type='date'}
                  onChange={handleInputChange}
                />
                <input
                  type="text"
                  placeholder="Select Time"
                  className="form-control mb-2"
                  value={formData.time}
                  name="time"
                  onFocus={(e)=>e.target.type='time'}
                  onChange={handleInputChange}
                />
                <div className="d-flex gap-2">
                  <button
                    className="btn btn-success btn-sm"
                    onClick={saveEdit}
                  >
                    Save
                  </button>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={cancelEdit}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="d-flex justify-content-between align-items-start">
                <div className="d-flex align-items-start">
                  <input
                    type="checkbox"
                    className="form-check-input me-2"
                    checked={task.completed}
                    onChange={() => toggleComplete(task.id)}
                  />
                  <div>
                    <h6
                      className={
                        task.completed
                          ? "text-decoration-line-through text-muted"
                          : ""
                      }
                    >
                      {task.title}
                    </h6>
                    {task.description && (
                      <p
                        className={`small ${
                          task.completed ? "text-muted" : ""
                        }`}
                      >
                        {task.description}
                      </p>
                    )}
                    {task.date && (
                      <small
                        className={
                          isOverdue(task.date, task.completed)
                            ? "text-danger fw-bold"
                            : "text-muted"
                        }
                      >
                        <i className="fas fa-calendar-alt me-1"></i>
                        {formatDateTime(task.date, task.time)}
                      </small>
                    )}
                  </div>
                </div>
                <div className="d-flex gap-1">
                  <button
                    className="btn btn-outline-primary btn-sm"
                    onClick={() => startEditing(task)}
                    disabled={editingTask !== null}
                  >
                    <i className="fas fa-edit"></i>
                  </button>
                  <button
                    className="btn btn-outline-danger btn-sm"
                    onClick={() => confirmDelete(task.id)}
                  >
                    <i className="fas fa-trash"></i>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    ))
  )}
</div>
      {/* Add Task Modal */}
      <div className="modal fade" id="addTaskModal" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Add Task</h5>
              <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div className="modal-body">
              <input className="form-control mb-2" placeholder="Title *" name="title" value={formData.title} onChange={handleInputChange}/>
              <textarea className="form-control mb-2" placeholder="Description" name="description" value={formData.description} onChange={handleInputChange}/>
              <input type="text" placeholder="Select Date" className="form-control mb-2" name="date" value={formData.date} onFocus={(e)=>e.target.type='date'} onChange={handleInputChange}/>
              <input type="text" placeholder="Select Time" className="form-control mb-2" name="time" value={formData.time} onFocus={(e)=>e.target.type='time'} onChange={handleInputChange}/>            
            </div>
            <div className="modal-footer">
              <button className="btn btn-success" onClick={handleAddTask} disabled={!formData.title||!formData.date}>Add Task</button>
            </div>
          </div>
        </div>
      </div>

      {/* Goals Modal */}
      {showGoalsModal && (
        <div className="modal show d-block" style={{backgroundColor:"rgba(0,0,0,0.5)"}}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Goals</h5>
                <button className="btn-close" onClick={()=>setShowGoalsModal(false)}></button>
              </div>
              <div className="modal-body">
                {goals.map((g)=>(
                  <div key={g.id} className="mb-2">
                    <p className="mb-1">{g.text}</p>
                    <div className="progress">
                      <div className={`progress-bar ${g.progress>=g.target?"bg-success":"bg-info"}`} role="progressbar" style={{width:`${Math.min((g.progress/g.target)*100,100)}%`}}>{g.progress}/{g.target}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteConfirmId && (
        <div className="modal show d-block" style={{backgroundColor:"rgba(0,0,0,0.5)"}}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header"><h5 className="modal-title">Confirm Delete</h5></div>
              <div className="modal-body"><p>Are you sure you want to delete this task?</p></div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={()=>setDeleteConfirmId(null)}>Cancel</button>
                <button className="btn btn-danger" onClick={deleteTask}>Delete</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Celebration Modal */}
      {showCelebration && (
        <div className="modal show d-block" style={{backgroundColor:"rgba(0,0,0,0.5)"}}>
          <div className="modal-dialog">
            <div className="modal-content text-center">
              <div className="modal-body">
                <h4 className="text-success mb-2">🎉 Goal Reached!</h4>
                <p>{goals.find(g=>g.id===showCelebration)?.text}</p>
                <button className="btn btn-primary" onClick={()=>setShowCelebration(null)}>Awesome!</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Username Modal */}
      {showNameModal && (
        <div className="modal show d-block" style={{backgroundColor:"rgba(0,0,0,0.5)"}}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header"><h5 className="modal-title">Enter Your Name</h5></div>
              <div className="modal-body">
                <input className="form-control" maxLength={30} placeholder="Your name" value={username} onChange={e=>setUsername(e.target.value)}/>
              </div>
              <div className="modal-footer">
                <button className="btn btn-success" onClick={()=>setShowNameModal(false)} disabled={!username.trim()}>Save</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TodoApp;
