class TaskManagerPro {
    constructor() {
        this.boards = this.loadData();
        this.currentTaskBoard = null;
        this.currentTask = null;
        this.draggedTask = null;
        this.init();
    }

    init() {
        this.cacheDOM();
        this.bindEvents();
        this.render();
    }

    cacheDOM() {
        this.boardsContainer = document.getElementById('boardsContainer');
        this.addBoardBtn = document.getElementById('addBoardBtn');
        this.exportBtn = document.getElementById('exportDataBtn');
        this.importBtn = document.getElementById('importDataBtn');
        this.clearAllBtn = document.getElementById('clearAllBtn');
        
        this.taskModal = document.getElementById('taskModal');
        this.boardModal = document.getElementById('boardModal');
        this.modalTitle = document.getElementById('modalTitle');
        this.taskTitle = document.getElementById('taskTitle');
        this.taskDesc = document.getElementById('taskDesc');
        this.taskPriority = document.getElementById('taskPriority');
        this.taskDueDate = document.getElementById('taskDueDate');
        this.saveTaskBtn = document.getElementById('saveTaskBtn');
        this.cancelTaskBtn = document.getElementById('cancelTaskBtn');
        this.saveBoardBtn = document.getElementById('saveBoardBtn');
        this.cancelBoardBtn = document.getElementById('cancelBoardBtn');
        
        document.querySelectorAll('.close').forEach(btn => {
            btn.onclick = () => this.closeModals();
        });
    }

    bindEvents() {
        this.addBoardBtn.onclick = () => this.showBoardModal();
        this.exportBtn.onclick = () => this.exportData();
        this.importBtn.onclick = () => this.importData();
        this.clearAllBtn.onclick = () => this.clearAll();
        this.saveTaskBtn.onclick = () => this.saveTask();
        this.cancelTaskBtn.onclick = () => this.closeModals();
        this.saveBoardBtn.onclick = () => this.saveBoard();
        this.cancelBoardBtn.onclick = () => this.closeModals();
        
        window.onclick = (e) => {
            if (e.target === this.taskModal) this.closeModals();
            if (e.target === this.boardModal) this.closeModals();
        };
    }

    loadData() {
        const saved = localStorage.getItem('taskManagerPro');
        if (saved) {
            return JSON.parse(saved);
        }
        return [
            {
                id: Date.now(),
                title: '📝 Нужно сделать',
                tasks: [
                    {
                        id: Date.now() + 1,
                        title: 'Пример задачи',
                        description: 'Это пример задачи с описанием',
                        priority: 'medium',
                        dueDate: new Date().toISOString().split('T')[0],
                        createdAt: new Date().toISOString()
                    }
                ]
            },
            {
                id: Date.now() + 2,
                title: '🔄 В процессе',
                tasks: []
            },
            {
                id: Date.now() + 3,
                title: '✅ Готово',
                tasks: []
            }
        ];
    }

    saveData() {
        localStorage.setItem('taskManagerPro', JSON.stringify(this.boards));
    }

    render() {
        this.boardsContainer.innerHTML = this.boards.map(board => `
            <div class="board" data-board-id="${board.id}">
                <div class="board-header">
                    <div class="board-title">
                        <input type="text" value="${this.escapeHtml(board.title)}" 
                               data-board-id="${board.id}" class="board-title-input">
                    </div>
                    <div class="board-controls">
                        <button class="delete-board" data-board-id="${board.id}">🗑 Удалить доску</button>
                    </div>
                </div>
                <div class="tasks-container" data-board-id="${board.id}" 
                     ondragover="event.preventDefault()" 
                     ondrop="window.app.dropTask(event, ${board.id})">
                    ${this.renderTasks(board.tasks, board.id)}
                </div>
                <button class="add-task-btn" data-board-id="${board.id}">+ Добавить задачу</button>
            </div>
        `).join('');

        this.attachBoardEvents();
        this.attachTaskEvents();
        this.attachDragEvents();
    }

    renderTasks(tasks, boardId) {
        if (tasks.length === 0) {
            return '<div class="empty-board">Нет задач</div>';
        }
        
        return tasks.map(task => `
            <div class="task-card priority-${task.priority}" 
                 data-task-id="${task.id}" 
                 data-board-id="${boardId}"
                 draggable="true"
                 ondragstart="window.app.dragStart(event, ${task.id}, ${boardId})"
                 ondragend="window.app.dragEnd(event)">
                <div class="task-header">
                    <div class="task-title" data-task-id="${task.id}" data-board-id="${boardId}">
                        ${this.escapeHtml(task.title)}
                    </div>
                    <div class="task-controls">
                        <button class="edit-task" data-task-id="${task.id}" data-board-id="${boardId}">✏️</button>
                        <button class="delete-task" data-task-id="${task.id}" data-board-id="${boardId}">🗑</button>
                    </div>
                </div>
                ${task.description ? `<div class="task-description">${this.escapeHtml(task.description.substring(0, 100))}${task.description.length > 100 ? '...' : ''}</div>` : ''}
                <div class="task-meta">
                    <span class="task-priority-badge">
                        ${task.priority === 'high' ? '🔴 Высокий' : task.priority === 'medium' ? '🟡 Средний' : '🟢 Низкий'}
                    </span>
                    ${task.dueDate ? `<span class="task-due-date ${this.isOverdue(task.dueDate) ? 'overdue' : ''}">
                        📅 ${task.dueDate}
                    </span>` : ''}
                </div>
            </div>
        `).join('');
    }

    attachBoardEvents() {
        document.querySelectorAll('.board-title-input').forEach(input => {
            input.onchange = (e) => {
                const boardId = parseInt(e.target.dataset.boardId);
                const board = this.boards.find(b => b.id === boardId);
                if (board) {
                    board.title = e.target.value;
                    this.saveData();
                }
            };
        });

        document.querySelectorAll('.delete-board').forEach(btn => {
            btn.onclick = (e) => {
                const boardId = parseInt(e.target.dataset.boardId);
                if (confirm('Удалить доску со всеми задачами?')) {
                    this.boards = this.boards.filter(b => b.id !== boardId);
                    this.saveData();
                    this.render();
                }
            };
        });

        document.querySelectorAll('.add-task-btn').forEach(btn => {
            btn.onclick = (e) => {
                const boardId = parseInt(e.target.dataset.boardId);
                this.showTaskModal(null, boardId);
            };
        });
    }

    attachTaskEvents() {
        document.querySelectorAll('.edit-task').forEach(btn => {
            btn.onclick = (e) => {
                e.stopPropagation();
                const taskId = parseInt(e.target.dataset.taskId);
                const boardId = parseInt(e.target.dataset.boardId);
                const board = this.boards.find(b => b.id === boardId);
                const task = board.tasks.find(t => t.id === taskId);
                this.showTaskModal(task, boardId);
            };
        });

        document.querySelectorAll('.delete-task').forEach(btn => {
            btn.onclick = (e) => {
                e.stopPropagation();
                const taskId = parseInt(e.target.dataset.taskId);
                const boardId = parseInt(e.target.dataset.boardId);
                const board = this.boards.find(b => b.id === boardId);
                board.tasks = board.tasks.filter(t => t.id !== taskId);
                this.saveData();
                this.render();
            };
        });

        document.querySelectorAll('.task-title').forEach(title => {
            title.onclick = (e) => {
                e.stopPropagation();
                const taskId = parseInt(e.target.dataset.taskId);
                const boardId = parseInt(e.target.dataset.boardId);
                const board = this.boards.find(b => b.id === boardId);
                const task = board.tasks.find(t => t.id === taskId);
                alert(`📌 ${task.title}\n\n📝 ${task.description || 'Нет описания'}\n⚡ Приоритет: ${task.priority}\n📅 ${task.dueDate || 'Дата не указана'}`);
            };
        });
    }

    attachDragEvents() {
        // Drag events are handled via inline ondragstart/ondragend/ondragover/ondrop
    }

    dragStart(event, taskId, boardId) {
        this.draggedTask = { taskId, sourceBoardId: boardId };
        event.dataTransfer.setData('text/plain', '');
        event.target.classList.add('dragging');
    }

    dragEnd(event) {
        this.draggedTask = null;
        document.querySelectorAll('.task-card').forEach(card => {
            card.classList.remove('dragging');
        });
    }

    dropTask(event, targetBoardId) {
        event.preventDefault();
        if (!this.draggedTask) return;
        
        const { taskId, sourceBoardId } = this.draggedTask;
        if (sourceBoardId === targetBoardId) return;
        
        const sourceBoard = this.boards.find(b => b.id === sourceBoardId);
        const targetBoard = this.boards.find(b => b.id === targetBoardId);
        
        const taskIndex = sourceBoard.tasks.findIndex(t => t.id === taskId);
        if (taskIndex !== -1) {
            const task = sourceBoard.tasks[taskIndex];
            sourceBoard.tasks.splice(taskIndex, 1);
            targetBoard.tasks.push(task);
            this.saveData();
            this.render();
        }
        
        this.draggedTask = null;
    }

    showTaskModal(task, boardId) {
        this.currentTaskBoard = boardId;
        if (task) {
            this.currentTask = task;
            this.modalTitle.textContent = 'Редактировать задачу';
            this.taskTitle.value = task.title;
            this.taskDesc.value = task.description || '';
            this.taskPriority.value = task.priority;
            this.taskDueDate.value = task.dueDate || '';
        } else {
            this.currentTask = null;
            this.modalTitle.textContent = 'Добавить задачу';
            this.taskTitle.value = '';
            this.taskDesc.value = '';
            this.taskPriority.value = 'medium';
            this.taskDueDate.value = '';
        }
        this.taskModal.style.display = 'block';
    }

    showBoardModal() {
        document.getElementById('boardTitle').value = '';
        this.boardModal.style.display = 'block';
    }

    saveTask() {
        const title = this.taskTitle.value.trim();
        if (!title) {
            alert('Введите название задачи');
            return;
        }

        const board = this.boards.find(b => b.id === this.currentTaskBoard);
        if (!board) return;

        if (this.currentTask) {
            this.currentTask.title = title;
            this.currentTask.description = this.taskDesc.value;
            this.currentTask.priority = this.taskPriority.value;
            this.currentTask.dueDate = this.taskDueDate.value;
        } else {
            board.tasks.push({
                id: Date.now(),
                title: title,
                description: this.taskDesc.value,
                priority: this.taskPriority.value,
                dueDate: this.taskDueDate.value,
                createdAt: new Date().toISOString()
            });
        }

        this.saveData();
        this.render();
        this.closeModals();
    }

    saveBoard() {
        const title = document.getElementById('boardTitle').value.trim();
        if (!title) {
            alert('Введите название доски');
            return;
        }

        this.boards.push({
            id: Date.now(),
            title: title,
            tasks: []
        });

        this.saveData();
        this.render();
        this.closeModals();
    }

    exportData() {
        const dataStr = JSON.stringify(this.boards, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
        const exportFileDefaultName = `taskmanager-backup-${new Date().toISOString().split('T')[0]}.json`;
        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();
    }

    importData() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'application/json';
        input.onchange = (e) => {
            const file = e.target.files[0];
            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const data = JSON.parse(event.target.result);
                    if (Array.isArray(data)) {
                        this.boards = data;
                        this.saveData();
                        this.render();
                        alert('Данные успешно импортированы!');
                    } else {
                        alert('Неверный формат файла');
                    }
                } catch (err) {
                    alert('Ошибка при импорте');
                }
            };
            reader.readAsText(file);
        };
        input.click();
    }

    clearAll() {
        if (confirm('⚠️ ВНИМАНИЕ! Это удалит ВСЕ доски и задачи. Продолжить?')) {
            this.boards = [
                { id: Date.now(), title: '📝 Нужно сделать', tasks: [] },
                { id: Date.now() + 1, title: '🔄 В процессе', tasks: [] },
                { id: Date.now() + 2, title: '✅ Готово', tasks: [] }
            ];
            this.saveData();
            this.render();
        }
    }

    isOverdue(dueDate) {
        if (!dueDate) return false;
        const today = new Date().toISOString().split('T')[0];
        return dueDate < today;
    }

    closeModals() {
        this.taskModal.style.display = 'none';
        this.boardModal.style.display = 'none';
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.app = new TaskManagerPro();
});