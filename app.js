/**
 * 待办事项管理器类
 * 负责管理所有待办事项的添加、删除、完成状态切换等操作
 */
class TodoManager {
    /**
     * 构造函数
     * 初始化待办事项管理器，加载本地存储的任务数据
     */
    constructor() {
        this.tasks = this.loadTasks();
        this.selectedPriority = 'low';
        this.editingTaskId = null;
        this.initElements();
        this.bindEvents();
        this.render();
    }

    /**
     * 初始化DOM元素引用
     */
    initElements() {
        this.taskInput = document.getElementById('task-input');
        this.addBtn = document.getElementById('add-btn');
        this.taskList = document.getElementById('task-list');
        this.pendingCount = document.getElementById('pending-count');
        this.completedCount = document.getElementById('completed-count');
        this.clearAllBtn = document.getElementById('clear-all-btn');
        this.modalOverlay = document.getElementById('modal-overlay');
        this.modalInput = document.getElementById('modal-input');
        this.modalCancel = document.getElementById('modal-cancel');
        this.modalConfirm = document.getElementById('modal-confirm');
        this.searchInput = document.getElementById('search-input');
        this.searchBtn = document.getElementById('search-btn');
        this.searchResults = document.getElementById('search-results');
    }

    /**
     * 绑定事件监听器
     */
    bindEvents() {
        this.addBtn.addEventListener('click', () => this.addTask());
        this.taskInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.addTask();
            }
        });
        this.clearAllBtn.addEventListener('click', () => this.confirmClearAllTasks());

        this.searchBtn.addEventListener('click', () => this.searchTasks());
        this.searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.searchTasks();
            }
        });
        this.searchInput.addEventListener('input', () => {
            if (this.searchInput.value.trim() === '') {
                this.searchResults.innerHTML = '';
            }
        });

        document.querySelectorAll('.input-section .priority-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.input-section .priority-btn').forEach(b => b.classList.remove('selected'));
                e.target.classList.add('selected');
                this.selectedPriority = e.target.dataset.priority;
            });
        });

        this.modalCancel.addEventListener('click', () => this.closeModal());
        this.modalConfirm.addEventListener('click', () => this.saveEditTask());
        this.modalOverlay.addEventListener('click', (e) => {
            if (e.target === this.modalOverlay) {
                this.closeModal();
            }
        });

        document.querySelectorAll('.modal-priority-section .priority-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.modal-priority-section .priority-btn').forEach(b => b.classList.remove('selected'));
                e.target.classList.add('selected');
            });
        });
    }

    /**
     * 从本地存储加载任务数据
     * @returns {Array} 任务数组
     */
    loadTasks() {
        const tasks = localStorage.getItem('todo-tasks');
        return tasks ? JSON.parse(tasks) : [];
    }

    /**
     * 保存任务数据到本地存储
     */
    saveTasks() {
        localStorage.setItem('todo-tasks', JSON.stringify(this.tasks));
    }

    /**
     * 添加新任务
     */
    addTask() {
        const text = this.taskInput.value.trim();
        if (!text) {
            this.taskInput.focus();
            return;
        }

        const newTask = {
            id: Date.now(),
            text: text,
            completed: false,
            priority: this.selectedPriority,
            createdAt: new Date().toISOString()
        };

        this.tasks.unshift(newTask);
        this.saveTasks();
        this.taskInput.value = '';
        this.render();
    }

    /**
     * 切换任务的完成状态
     * @param {number} taskId - 任务ID
     */
    toggleTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            task.completed = !task.completed;
            this.saveTasks();
            this.updateTaskItem(taskId);
            this.updateStats();
        }
    }

    /**
     * 更新单个任务项的DOM
     * @param {number} taskId - 任务ID
     */
    updateTaskItem(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        const taskItem = this.taskList.querySelector(`[data-id="${taskId}"]`);
        if (!taskItem) return;

        taskItem.classList.remove('slide-in-animation');
        void taskItem.offsetWidth;
        taskItem.classList.add('slide-in-animation');

        if (task.completed) {
            taskItem.classList.add('completed');
            taskItem.querySelector('.task-checkbox').classList.add('checked');
        } else {
            taskItem.classList.remove('completed');
            taskItem.querySelector('.task-checkbox').classList.remove('checked');
        }
    }

    /**
     * 删除任务
     * @param {number} taskId - 任务ID
     */
    deleteTask(taskId) {
        this.tasks = this.tasks.filter(t => t.id !== taskId);
        this.saveTasks();
        this.render();
    }

    /**
     * 打开编辑模态框
     * @param {number} taskId - 任务ID
     */
    openEditModal(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        this.editingTaskId = taskId;
        this.modalInput.value = task.text;
        document.querySelectorAll('.modal-priority-section .priority-btn').forEach(btn => {
            btn.classList.remove('selected');
            if (btn.dataset.priority === task.priority) {
                btn.classList.add('selected');
            }
        });
        this.modalOverlay.classList.add('active');
        this.modalInput.focus();
    }

    /**
     * 关闭编辑模态框
     */
    closeModal() {
        this.modalOverlay.classList.remove('active');
        this.editingTaskId = null;
    }

    /**
     * 保存编辑后的任务
     */
    saveEditTask() {
        const text = this.modalInput.value.trim();
        if (!text) {
            this.modalInput.focus();
            return;
        }

        const task = this.tasks.find(t => t.id === this.editingTaskId);
        if (task) {
            const oldPriority = task.priority;
            task.text = text;
            const selectedPriorityBtn = document.querySelector('.modal-priority-section .priority-btn.selected');
            task.priority = selectedPriorityBtn ? selectedPriorityBtn.dataset.priority : 'low';
            this.saveTasks();
            this.updateEditedTaskItem(task.id);
        }
        this.closeModal();
    }

    /**
     * 更新编辑后的任务项DOM
     * @param {number} taskId - 任务ID
     */
    updateEditedTaskItem(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        const taskItem = this.taskList.querySelector(`[data-id="${taskId}"]`);
        if (!taskItem) return;

        taskItem.classList.remove('slide-in-animation');
        void taskItem.offsetWidth;
        taskItem.classList.add('slide-in-animation');

        taskItem.classList.remove('priority-low', 'priority-medium', 'priority-high', 'priority-urgent');
        taskItem.classList.add(`priority-${task.priority}`);

        taskItem.querySelector('.task-text').textContent = this.escapeHtml(task.text);

        const badge = taskItem.querySelector('.priority-badge');
        badge.classList.remove('low', 'medium', 'high', 'urgent');
        badge.classList.add(task.priority);
        badge.textContent = this.getPriorityText(task.priority);
    }

    /**
     * 确认清空所有任务
     */
    confirmClearAllTasks() {
        if (this.tasks.length === 0) {
            return;
        }

        const confirmed = confirm('确定要清空所有任务吗？此操作不可恢复！');
        if (confirmed) {
            this.tasks = [];
            this.saveTasks();
            this.render();
        }
    }

    /**
     * 加载示例任务
     */
    loadSampleTasks() {
        const sampleTasks = [
            { id: Date.now(), text: '学习新技术栈', completed: false, priority: 'high', createdAt: new Date().toISOString() },
            { id: Date.now() + 1, text: '完成项目文档', completed: false, priority: 'medium', createdAt: new Date().toISOString() },
            { id: Date.now() + 2, text: '回复重要邮件', completed: true, priority: 'urgent', createdAt: new Date().toISOString() },
            { id: Date.now() + 3, text: '整理工作笔记', completed: false, priority: 'low', createdAt: new Date().toISOString() }
        ];

        this.tasks = [...sampleTasks, ...this.tasks];
        this.saveTasks();
        this.render();
    }

    /**
     * 更新统计信息
     */
    updateStats() {
        const pending = this.tasks.filter(t => !t.completed).length;
        const completed = this.tasks.filter(t => t.completed).length;

        this.pendingCount.textContent = pending;
        this.completedCount.textContent = completed;
    }

    /**
     * 获取优先级显示文本
     * @param {string} priority - 优先级
     * @returns {string} 显示文本
     */
    getPriorityText(priority) {
        const texts = {
            low: '低',
            medium: '中',
            high: '高',
            urgent: '紧急'
        };
        return texts[priority] || '低';
    }

    /**
     * 渲染任务列表
     */
    render() {
        this.updateStats();

        if (this.tasks.length === 0) {
            this.taskList.innerHTML = `
                <li class="empty-state">
                    <div class="empty-state-icon">📝</div>
                    <div class="empty-state-text">暂无待办事项，开始添加吧！</div>
                    <button class="load-sample-btn" onclick="todoManager.loadSampleTasks()">📥 加载示例任务</button>
                </li>
            `;
            return;
        }

        this.taskList.innerHTML = this.tasks.map(task => `
            <li class="task-item ${task.completed ? 'completed' : ''} priority-${task.priority}" data-id="${task.id}">
                <div class="task-checkbox ${task.completed ? 'checked' : ''}" onclick="todoManager.toggleTask(${task.id})"></div>
                <div class="task-content">
                    <span class="task-text">${this.escapeHtml(task.text)}</span>
                    <span class="priority-badge ${task.priority}">${this.getPriorityText(task.priority)}</span>
                </div>
                <div class="task-actions">
                    <button class="edit-btn" onclick="todoManager.openEditModal(${task.id})" title="编辑">✏️</button>
                    <button class="delete-btn" onclick="todoManager.deleteTask(${task.id})" title="删除">✕</button>
                </div>
            </li>
        `).join('');
    }

    /**
     * 搜索任务
     */
    searchTasks() {
        const keyword = this.searchInput.value.trim().toLowerCase();
        if (!keyword) {
            this.searchResults.innerHTML = '';
            return;
        }

        const results = this.tasks.filter(task => 
            task.text.toLowerCase().includes(keyword)
        );

        this.renderSearchResults(results);
    }

    /**
     * 渲染搜索结果
     * @param {Array} results - 搜索结果数组
     */
    renderSearchResults(results) {
        if (results.length === 0) {
            this.searchResults.innerHTML = `
                <div class="no-results">未找到匹配的任务</div>
            `;
            return;
        }

        this.searchResults.innerHTML = results.map(task => `
            <div class="search-result-item" onclick="todoManager.scrollToTask(${task.id})">
                <span class="search-result-text">${this.escapeHtml(task.text)}</span>
                <span class="search-result-priority ${task.priority}">${this.getPriorityText(task.priority)}</span>
            </div>
        `).join('');
    }

    /**
     * 滚动到指定任务
     * @param {number} taskId - 任务ID
     */
    scrollToTask(taskId) {
        const taskItem = this.taskList.querySelector(`[data-id="${taskId}"]`);
        if (!taskItem) return;

        taskItem.scrollIntoView({ behavior: 'smooth', block: 'center' });
        taskItem.style.boxShadow = '0 0 0 4px rgba(33, 150, 243, 0.5)';
        setTimeout(() => {
            taskItem.style.boxShadow = '';
        }, 2000);

        this.searchResults.innerHTML = '';
        this.searchInput.value = '';
    }

    /**
     * 转义HTML特殊字符，防止XSS攻击
     * @param {string} text - 要转义的文本
     * @returns {string} 转义后的文本
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// 初始化待办事项管理器实例
const todoManager = new TodoManager();
