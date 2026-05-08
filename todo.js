class TodoApp {
    constructor() {
        this.todos = JSON.parse(localStorage.getItem('todos')) || [];
        this.currentView = 'list'; // list, detail, edit, create
        this.selectedTodoId = null;
        this.currentFilter = 'all'; // all, active, completed

        this.initElements();
        this.bindEvents();
        this.renderList();
    }

    initElements() {
        // Main list
        this.todoListEl = document.getElementById('todoList');
        this.emptyStateEl = document.getElementById('emptyState');
        this.addTodoBtn = document.getElementById('addTodoBtn');
        this.filterBtns = document.querySelectorAll('.filter-btn');

        // Modal
        this.modalOverlay = document.getElementById('modalOverlay');
        this.closeModalBtn = document.getElementById('closeModalBtn');
        this.modalTitle = document.getElementById('modalTitle');
        
        // Views inside modal
        this.detailView = document.getElementById('detailView');
        this.formView = document.getElementById('formView');
        
        // Detail elements
        this.detailDate = document.getElementById('detailDate');
        this.detailStatus = document.getElementById('detailStatus');
        this.detailTitleText = document.getElementById('detailTitleText');
        this.detailDescText = document.getElementById('detailDescText');
        this.editBtn = document.getElementById('editBtn');
        this.deleteBtn = document.getElementById('deleteBtn');

        // Form elements
        this.todoForm = document.getElementById('todoForm');
        this.todoTitleInput = document.getElementById('todoTitleInput');
        this.todoDescInput = document.getElementById('todoDescInput');
        this.cancelFormBtn = document.getElementById('cancelFormBtn');
    }

    bindEvents() {
        this.addTodoBtn.addEventListener('click', () => this.openCreateMode());
        this.closeModalBtn.addEventListener('click', () => this.closeModal());
        
        this.filterBtns.forEach(btn => {
            btn.addEventListener('click', (e) => this.setFilter(e.target.dataset.filter));
        });

        this.cancelFormBtn.addEventListener('click', () => {
            if (this.currentView === 'edit') {
                this.openDetailMode(this.selectedTodoId);
            } else {
                this.closeModal();
            }
        });
        this.modalOverlay.addEventListener('click', (e) => {
            if (e.target === this.modalOverlay) this.closeModal();
        });

        this.todoForm.addEventListener('submit', (e) => this.handleFormSubmit(e));
        
        this.editBtn.addEventListener('click', () => this.openEditMode());
        this.deleteBtn.addEventListener('click', () => this.deleteTodo(this.selectedTodoId));
    }

    saveTodos() {
        localStorage.setItem('todos', JSON.stringify(this.todos));
        this.renderList();
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
    }

    setFilter(filter) {
        this.currentFilter = filter;
        
        this.filterBtns.forEach(btn => {
            if (btn.dataset.filter === filter) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        this.renderList();
    }

    renderList() {
        this.todoListEl.innerHTML = '';
        
        let filteredTodos = this.todos;
        if (this.currentFilter === 'active') {
            filteredTodos = this.todos.filter(t => !t.completed);
        } else if (this.currentFilter === 'completed') {
            filteredTodos = this.todos.filter(t => t.completed);
        }
        
        if (filteredTodos.length === 0) {
            this.emptyStateEl.classList.remove('hidden');
            const emptyMsg = this.emptyStateEl.querySelector('p');
            if (this.currentFilter === 'active') emptyMsg.textContent = '진행중인 할일이 없습니다.';
            else if (this.currentFilter === 'completed') emptyMsg.textContent = '완료된 할일이 없습니다.';
            else emptyMsg.textContent = '등록된 할일이 없습니다.';
        } else {
            this.emptyStateEl.classList.add('hidden');
            
            // Sort: uncompleted first, then by date desc
            const sortedTodos = [...filteredTodos].sort((a, b) => {
                if (a.completed === b.completed) {
                    return new Date(b.createdAt) - new Date(a.createdAt);
                }
                return a.completed ? 1 : -1;
            });

            sortedTodos.forEach(todo => {
                const li = document.createElement('li');
                li.className = `todo-item ${todo.completed ? 'completed' : ''}`;
                li.dataset.id = todo.id;
                
                li.innerHTML = `
                    <div class="todo-checkbox">
                        <svg viewBox="0 0 24 24" fill="none"><polyline points="20 6 9 17 4 12"></polyline></svg>
                    </div>
                    <div class="todo-content">
                        <div class="todo-title">${todo.title}</div>
                        <div class="todo-date">${this.formatDate(todo.createdAt)}</div>
                    </div>
                `;

                // Event delegation manually
                const checkbox = li.querySelector('.todo-checkbox');
                checkbox.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.toggleTodo(todo.id);
                });

                li.addEventListener('click', () => this.openDetailMode(todo.id));

                this.todoListEl.appendChild(li);
            });
        }
    }

    toggleTodo(id) {
        const todo = this.todos.find(t => t.id === id);
        if (todo) {
            todo.completed = !todo.completed;
            this.saveTodos();
        }
    }

    deleteTodo(id) {
        if (confirm('정말로 이 할일을 삭제하시겠습니까?')) {
            this.todos = this.todos.filter(t => t.id !== id);
            this.saveTodos();
            this.closeModal();
        }
    }

    handleFormSubmit(e) {
        e.preventDefault();
        
        const title = this.todoTitleInput.value.trim();
        const desc = this.todoDescInput.value.trim();

        if (!title) return;

        if (this.currentView === 'create') {
            const newTodo = {
                id: Date.now().toString(),
                title,
                description: desc,
                completed: false,
                createdAt: new Date().toISOString()
            };
            this.todos.push(newTodo);
        } else if (this.currentView === 'edit') {
            const todo = this.todos.find(t => t.id === this.selectedTodoId);
            if (todo) {
                todo.title = title;
                todo.description = desc;
            }
        }

        this.saveTodos();
        this.closeModal();
    }

    openCreateMode() {
        this.currentView = 'create';
        this.selectedTodoId = null;
        this.modalTitle.textContent = '새 할일 추가';
        
        this.todoForm.reset();
        
        this.detailView.classList.add('hidden');
        this.formView.classList.remove('hidden');
        
        this.openModal();
        setTimeout(() => this.todoTitleInput.focus(), 100);
    }

    openDetailMode(id) {
        const todo = this.todos.find(t => t.id === id);
        if (!todo) return;

        this.currentView = 'detail';
        this.selectedTodoId = id;
        this.modalTitle.textContent = '할일 상세';

        this.detailDate.textContent = this.formatDate(todo.createdAt);
        this.detailStatus.textContent = todo.completed ? '완료됨' : '진행중';
        this.detailStatus.className = `status-badge ${todo.completed ? 'completed' : ''}`;
        
        this.detailTitleText.textContent = todo.title;
        // Handle empty description
        this.detailDescText.textContent = todo.description || '내용이 없습니다.';
        this.detailDescText.style.color = todo.description ? 'var(--text-main)' : 'var(--text-muted)';
        
        this.formView.classList.add('hidden');
        this.detailView.classList.remove('hidden');
        
        this.openModal();
    }

    openEditMode() {
        const todo = this.todos.find(t => t.id === this.selectedTodoId);
        if (!todo) return;

        this.currentView = 'edit';
        this.modalTitle.textContent = '할일 수정';
        
        this.todoTitleInput.value = todo.title;
        this.todoDescInput.value = todo.description || '';
        
        this.detailView.classList.add('hidden');
        this.formView.classList.remove('hidden');
        
        setTimeout(() => this.todoTitleInput.focus(), 100);
    }

    openModal() {
        this.modalOverlay.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    }

    closeModal() {
        this.modalOverlay.classList.add('hidden');
        document.body.style.overflow = '';
        this.currentView = 'list';
        this.selectedTodoId = null;
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new TodoApp();
});
