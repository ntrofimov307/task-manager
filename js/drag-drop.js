class DragDropManager {
    constructor(app) {
        this.app = app;
        this.draggedItem = null;
        this.init();
    }

    init() {
        this.attachDragEvents();
    }

    attachDragEvents() {
        document.addEventListener('dragstart', (e) => {
            const taskCard = e.target.closest('.task-card');
            if (!taskCard) return;
            
            this.draggedItem = {
                taskId: parseInt(taskCard.dataset.taskId),
                sourceBoardId: parseInt(taskCard.dataset.boardId)
            };
            
            taskCard.classList.add('dragging');
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', '');
        });

        document.addEventListener('dragend', (e) => {
            const taskCard = e.target.closest('.task-card');
            if (taskCard) {
                taskCard.classList.remove('dragging');
            }
            document.querySelectorAll('.tasks-container').forEach(container => {
                container.classList.remove('drag-over');
            });
            this.draggedItem = null;
        });

        document.querySelectorAll('.tasks-container').forEach(container => {
            container.addEventListener('dragover', (e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                container.classList.add('drag-over');
            });

            container.addEventListener('dragleave', () => {
                container.classList.remove('drag-over');
            });

            container.addEventListener('drop', (e) => {
                e.preventDefault();
                container.classList.remove('drag-over');
                
                if (!this.draggedItem) return;
                
                const targetBoardId = parseInt(container.dataset.boardId);
                if (this.draggedItem.sourceBoardId === targetBoardId) return;
                
                // Move task
                const sourceBoard = this.app.boards.find(b => b.id === this.draggedItem.sourceBoardId);
                const targetBoard = this.app.boards.find(b => b.id === targetBoardId);
                
                const taskIndex = sourceBoard.tasks.findIndex(t => t.id === this.draggedItem.taskId);
                if (taskIndex !== -1) {
                    const task = sourceBoard.tasks[taskIndex];
                    sourceBoard.tasks.splice(taskIndex, 1);
                    targetBoard.tasks.push(task);
                    this.app.saveData();
                    this.app.render();
                    this.attachDragEvents(); // Reattach events after render
                }
            });
        });
    }
}