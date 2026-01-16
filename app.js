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
        this.loadThemeSettings();
        this.initTimeSync();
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
        this.exportBtn = document.getElementById('export-btn');
        this.importBtn = document.getElementById('import-btn');
        this.importFile = document.getElementById('import-file');
        this.darkModeToggle = document.getElementById('dark-mode-toggle');
        this.bgColorBtns = document.querySelectorAll('.bg-color-btn');
        this.deadlineInput = document.getElementById('deadline-input');
        this.clearDeadlineBtn = document.getElementById('clear-deadline-btn');
        this.modalDeadlineInput = document.getElementById('modal-deadline-input');
        this.modalClearDeadlineBtn = document.getElementById('modal-clear-deadline-btn');
        this.shortcutBtns = document.querySelectorAll('.shortcut-btn');
        this.setDefaultDeadline();
        this.clearCompletedBtn = document.getElementById('clear-completed-btn');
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

        this.exportBtn.addEventListener('click', () => this.exportTasks());
        this.importBtn.addEventListener('click', () => this.importFile.click());
        this.importFile.addEventListener('change', (e) => this.importTasks(e));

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

        this.darkModeToggle.addEventListener('click', () => this.toggleDarkMode());

        this.bgColorBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.bgColorBtns.forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.changeBackgroundColor(e.target.dataset.bg);
            });
        });

        this.clearDeadlineBtn.addEventListener('click', () => this.clearDeadline());

        this.shortcutBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const days = parseInt(e.target.dataset.days);
                this.setDeadlineByDays(days);
            });
        });

        this.modalClearDeadlineBtn.addEventListener('click', () => {
            this.modalDeadlineInput.value = '';
        });

        this.clearAllBtn.addEventListener('click', () => this.confirmClearAllTasks());
        this.clearCompletedBtn.addEventListener('click', () => this.confirmClearCompletedTasks());
    }

    /**
     * 加载主题设置
     */
    loadThemeSettings() {
        const isDarkMode = localStorage.getItem('dark-mode') === 'true';
        const bgColor = localStorage.getItem('background-color') || 'green';

        if (isDarkMode) {
            document.body.classList.add('dark-mode');
            this.darkModeToggle.classList.add('dark-active');
            this.darkModeToggle.querySelector('.toggle-icon').textContent = '☀️';
        }

        document.querySelectorAll('.bg-color-btn').forEach(btn => {
            if (btn.dataset.bg === bgColor) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        this.changeBackgroundColor(bgColor, false);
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
     * 切换深色模式
     */
    toggleDarkMode() {
        const isDarkMode = document.body.classList.toggle('dark-mode');
        localStorage.setItem('dark-mode', isDarkMode);

        if (isDarkMode) {
            this.darkModeToggle.classList.add('dark-active');
            this.darkModeToggle.querySelector('.toggle-icon').textContent = '☀️';
        } else {
            this.darkModeToggle.classList.remove('dark-active');
            this.darkModeToggle.querySelector('.toggle-icon').textContent = '🌙';
        }
    }

    /**
     * 切换背景颜色
     * @param {string} color - 背景颜色名称
     * @param {boolean} save - 是否保存到本地存储
     */
    changeBackgroundColor(color, save = true) {
        const gradients = {
            green: 'linear-gradient(135deg, #d7fbd3 0%, #a0dbe6 50%, #9daedb 100%)',
            blue: 'linear-gradient(135deg, #bbdefb 0%, #90caf9 50%, #ce93d8 100%)',
            sunset: 'linear-gradient(135deg, #ffccbc 0%, #ffab91 50%, #f48fb1 100%)',
            purple: 'linear-gradient(135deg, #e1bee7 0%, #b39ddb 50%, #81d4fa 100%)',
            dark: 'linear-gradient(135deg, #2d2d2d 0%, #1a1a2e 50%, #16213e 100%)'
        };

        if (gradients[color]) {
            document.body.style.background = gradients[color];
            if (save) {
                localStorage.setItem('background-color', color);
            }
        }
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
            deadline: this.deadlineInput.value || null,
            createdAt: new Date().toISOString()
        };

        this.tasks.unshift(newTask);
        this.saveTasks();
        this.taskInput.value = '';
        this.deadlineInput.value = '';
        this.render();
    }

    /**
     * 清除截止日期
     */
    clearDeadline() {
        this.deadlineInput.value = '';
        this.deadlineInput.focus();
    }

    /**
     * 设置默认截止日期为当天
     */
    setDefaultDeadline() {
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const day = String(today.getDate()).padStart(2, '0');
        this.deadlineInput.value = `${year}-${month}-${day}`;
    }

    /**
     * 根据天数设置截止日期
     * @param {number} days - 天数
     */
    setDeadlineByDays(days) {
        const date = new Date();
        date.setDate(date.getDate() + days);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        this.deadlineInput.value = `${year}-${month}-${day}`;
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
        this.modalDeadlineInput.value = task.deadline || '';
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
            task.deadline = this.modalDeadlineInput.value || null;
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

        const deadlineBadge = taskItem.querySelector('.task-deadline');
        if (task.deadline) {
            if (deadlineBadge) {
                deadlineBadge.outerHTML = this.renderDeadlineBadge(task.deadline);
            } else {
                const taskContent = taskItem.querySelector('.task-content');
                taskContent.insertAdjacentHTML('beforeend', this.renderDeadlineBadge(task.deadline));
            }
        } else if (deadlineBadge) {
            deadlineBadge.remove();
        }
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
     * 确认清除已完成任务
     */
    confirmClearCompletedTasks() {
        const completedTasks = this.tasks.filter(t => t.completed);
        if (completedTasks.length === 0) {
            return;
        }

        const confirmed = confirm(`确定要清除 ${completedTasks.length} 个已完成任务吗？`);
        if (confirmed) {
            this.tasks = this.tasks.filter(t => !t.completed);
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

        const sidebarPending = document.getElementById('sidebar-pending-count');
        const sidebarCompleted = document.getElementById('sidebar-completed-count');
        if (sidebarPending) sidebarPending.textContent = pending;
        if (sidebarCompleted) sidebarCompleted.textContent = completed;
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
                    ${task.deadline ? this.renderDeadlineBadge(task.deadline) : ''}
                </div>
                <div class="task-actions">
                    <button class="edit-btn" onclick="todoManager.openEditModal(${task.id})" title="编辑">✏️</button>
                    <button class="delete-btn" onclick="todoManager.deleteTask(${task.id})" title="删除">✕</button>
                </div>
            </li>
        `).join('');
    }

    /**
     * 渲染截止日期标签
     * @param {string} deadline - 截止日期字符串
     * @returns {string} HTML字符串
     */
    renderDeadlineBadge(deadline) {
        const deadlineDate = new Date(deadline + 'T23:59:59');
        const now = this.getCurrentTime();
        const isOverdue = deadlineDate < now;
        const isUrgent = !isOverdue && (deadlineDate - now) < 24 * 60 * 60 * 1000;

        let className = 'task-deadline';
        let icon = '📅';

        if (isOverdue) {
            className += ' overdue';
            icon = '⚠️';
        } else if (isUrgent) {
            className += ' urgent';
            icon = '⏰';
        }

        const formattedDate = this.formatDate(deadline);
        return `<span class="${className}"><span class="task-deadline-icon">${icon}</span>${formattedDate}</span>`;
    }

    /**
     * 格式化日期显示
     * @param {string} dateStr - 日期字符串
     * @returns {string} 格式化后的日期
     */
    formatDate(dateStr) {
        const date = new Date(dateStr);
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const day = date.getDate();
        return `${year}/${month}/${day}`;
    }

    /**
     * 获取当前时间（支持网络时间同步）
     * @returns {Date} 当前日期时间
     */
    getCurrentTime() {
        if (this.networkTimeOffset !== undefined) {
            return new Date(Date.now() + this.networkTimeOffset);
        }
        return new Date();
    }

    /**
     * 同步网络时间
     * 使用多个时间API获取准确时间
     */
    async syncNetworkTime() {
        try {
            const response = await fetch('https://worldtimeapi.org/api/timezone/Asia/Shanghai');
            const data = await response.json();
            const serverTime = new Date(data.datetime);
            this.networkTimeOffset = serverTime.getTime() - Date.now();
            localStorage.setItem('network-time-offset', this.networkTimeOffset.toString());
            console.log('时间同步成功，偏移量:', this.networkTimeOffset);
        } catch (error) {
            console.warn('时间同步失败，使用本地时间:', error);
            const savedOffset = localStorage.getItem('network-time-offset');
            if (savedOffset) {
                this.networkTimeOffset = parseInt(savedOffset);
            }
        }
    }

    /**
     * 初始化时间同步
     */
    initTimeSync() {
        const savedOffset = localStorage.getItem('network-time-offset');
        if (savedOffset) {
            this.networkTimeOffset = parseInt(savedOffset);
        }
        this.syncNetworkTime();
        setInterval(() => this.syncNetworkTime(), 60 * 60 * 1000);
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
     * 导出任务为文本文件
     */
    exportTasks() {
        if (this.tasks.length === 0) {
            alert('没有任务可导出');
            return;
        }

        const date = new Date().toLocaleDateString('zh-CN');
        let content = `待办事项清单 - ${date}\n`;
        content += '='.repeat(30) + '\n\n';

        const pendingTasks = this.tasks.filter(t => !t.completed);
        const completedTasks = this.tasks.filter(t => t.completed);

        if (pendingTasks.length > 0) {
            content += `待完成 (${pendingTasks.length})\n`;
            content += '-'.repeat(20) + '\n';
            pendingTasks.forEach((task, index) => {
                const priorityText = this.getPriorityText(task.priority);
                content += `${index + 1}. [ ] ${task.text} (${priorityText})\n`;
            });
            content += '\n';
        }

        if (completedTasks.length > 0) {
            content += `已完成 (${completedTasks.length})\n`;
            content += '-'.repeat(20) + '\n';
            completedTasks.forEach((task, index) => {
                const priorityText = this.getPriorityText(task.priority);
                content += `${index + 1}. [x] ${task.text} (${priorityText})\n`;
            });
        }

        const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `待办事项_${new Date().toISOString().slice(0, 10)}.txt`;
        link.click();
        URL.revokeObjectURL(url);
    }

    /**
     * 从文本文件导入任务
     * @param {Event} event - 文件输入事件
     */
    importTasks(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            const content = e.target.result;
            this.parseAndImportTasks(content);
        };
        reader.readAsText(file, 'UTF-8');
        event.target.value = '';
    }

    /**
     * 解析并导入任务
     * @param {string} content - 文件内容
     */
    parseAndImportTasks(content) {
        const lines = content.split('\n');
        const newTasks = [];
        let isTaskLine = false;

        for (const line of lines) {
            const trimmedLine = line.trim();

            if (trimmedLine === '' || trimmedLine.includes('=') || 
                trimmedLine.includes('待完成') || trimmedLine.includes('已完成') ||
                trimmedLine.startsWith('-')) {
                continue;
            }

            const taskMatch = trimmedLine.match(/^\d+\.\s*(\[.*\])\s*(.+)/);
            if (taskMatch) {
                const completed = taskMatch[1].includes('x');
                const text = taskMatch[2].trim();
                const priorityMatch = text.match(/\((.*)\)$/);
                let priority = 'low';
                let taskText = text;

                if (priorityMatch) {
                    const priorityText = priorityMatch[1];
                    if (priorityText === '紧急') priority = 'urgent';
                    else if (priorityText === '高') priority = 'high';
                    else if (priorityText === '中') priority = 'medium';
                    taskText = text.replace(/\s*\(.*\)$/, '').trim();
                }

                if (taskText) {
                    newTasks.push({
                        id: Date.now() + Math.random(),
                        text: taskText,
                        completed: completed,
                        priority: priority,
                        createdAt: new Date().toISOString()
                    });
                }
            }
        }

        if (newTasks.length === 0) {
            alert('未能从文件中解析出任务，请检查文件格式');
            return;
        }

        const confirmed = confirm(`将导入 ${newTasks.length} 个任务。是否继续？`);
        if (confirmed) {
            this.tasks = [...newTasks, ...this.tasks];
            this.saveTasks();
            this.render();
        }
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
