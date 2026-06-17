/**
 * ZenTodo — Flow State Task Management Application Logic
 * Pure JavaScript, HTML5, and CSS3
 */

// ==========================================================================
// Application State & Configuration
// ==========================================================================
const state = {
    tasks: [],
    projects: [],
    activeFilter: 'all', // 'all' | 'today' | 'upcoming' | 'overdue' | 'completed'
    activeProject: null, // project name string, or null if viewing a global filter
    searchQuery: '',
    sortBy: 'dueDate', // 'dueDate' | 'priority' | 'createdAt' | 'alphabetical'
    theme: 'dark',
    subtaskDrafts: [] // temporary subtasks created inside the Add/Edit modal
};

// Default projects if none exist in localStorage
const DEFAULT_PROJECTS = [
    { name: 'Inbox', color: '#6366f1' },
    { name: 'Work', color: '#06b6d4' },
    { name: 'Personal', color: '#ec4899' },
    { name: 'Shopping', color: '#f59e0b' }
];

// Helper to generate a relative timestamp for defaults
const getFutureDate = (daysOffset, hoursOffset = 0) => {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    d.setHours(d.getHours() + hoursOffset);
    d.setMinutes(0);
    // Return ISO format YYYY-MM-DDTHH:MM local
    const offset = d.getTimezoneOffset();
    const adjustedDate = new Date(d.getTime() - (offset * 60 * 1000));
    return adjustedDate.toISOString().substring(0, 16);
};

// Default tasks if none exist in localStorage
const DEFAULT_TASKS = [
    {
        id: 'default-task-1',
        title: 'Welcome to ZenTodo! 🌟',
        description: 'ZenTodo is a premium flow-state task manager. Click the checkbox on the left to complete this task.',
        priority: 'high',
        dueDate: getFutureDate(0, 2), // Due today in 2 hours
        project: 'Inbox',
        completed: false,
        subtasks: [
            { id: 'sub-1', title: 'Explore the different views (Today, Upcoming, etc.)', completed: true },
            { id: 'sub-2', title: 'Create a new project using the + button', completed: false },
            { id: 'sub-3', title: 'Try switching between Light and Dark themes', completed: false }
        ],
        createdAt: new Date().toISOString()
    },
    {
        id: 'default-task-2',
        title: 'Plan weekly sprint goals 🏃‍♂️',
        description: 'Map out the core deliverables, milestones, and design reviews for the product launch.',
        priority: 'medium',
        dueDate: getFutureDate(2, 0), // Due in 2 days
        project: 'Work',
        completed: false,
        subtasks: [],
        createdAt: new Date().toISOString()
    },
    {
        id: 'default-task-3',
        title: 'Buy fresh organic vegetables 🛒',
        description: 'Pick up spinach, avocado, broccoli, vine tomatoes, and ginger.',
        priority: 'low',
        dueDate: getFutureDate(4, 0), // Due in 4 days
        project: 'Shopping',
        completed: false,
        subtasks: [
            { id: 'shop-sub-1', title: 'Avocado (x4)', completed: false },
            { id: 'shop-sub-2', title: 'Spinach (2 bunches)', completed: true }
        ],
        createdAt: new Date().toISOString()
    },
    {
        id: 'default-task-4',
        title: 'Read 15 pages of "Atomic Habits" 📚',
        description: 'Read a chapter before going to sleep. Focus on the compound effect of tiny changes.',
        priority: 'low',
        dueDate: getFutureDate(0, 8), // Due tonight
        project: 'Personal',
        completed: true,
        subtasks: [],
        createdAt: new Date().toISOString()
    }
];

// ==========================================================================
// Initialization & Storage Operations
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

function initApp() {
    loadSettings();
    loadProjects();
    loadTasks();
    
    // Set date header
    updateDateHeader();

    // Register event listeners
    registerEventListeners();

    // Initial render
    renderProjectsList();
    populateProjectDropdowns();
    renderTasks();
    updateDashboardStats();
    updateSidebarCounters();
    
    // Initialize Lucide Icons
    lucide.createIcons();
}

function loadSettings() {
    // Load Theme
    const savedTheme = localStorage.getItem('zentodo_theme');
    if (savedTheme) {
        state.theme = savedTheme;
    } else {
        // Fallback to system preference
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        state.theme = prefersDark ? 'dark' : 'light';
    }
    document.documentElement.setAttribute('data-theme', state.theme);
    updateThemeToggleUI();

    // Load Sort Order
    const savedSort = localStorage.getItem('zentodo_sort');
    if (savedSort) {
        state.sortBy = savedSort;
        document.getElementById('sort-select').value = savedSort;
    }
}

function loadProjects() {
    const savedProjects = localStorage.getItem('zentodo_projects');
    if (savedProjects) {
        try {
            state.projects = JSON.parse(savedProjects);
        } catch (e) {
            console.error('Error parsing projects data', e);
            state.projects = [...DEFAULT_PROJECTS];
        }
    } else {
        state.projects = [...DEFAULT_PROJECTS];
        saveProjectsToStorage();
    }
}

function loadTasks() {
    const savedTasks = localStorage.getItem('zentodo_tasks');
    if (savedTasks) {
        try {
            state.tasks = JSON.parse(savedTasks);
        } catch (e) {
            console.error('Error parsing tasks data', e);
            state.tasks = [...DEFAULT_TASKS];
        }
    } else {
        state.tasks = [...DEFAULT_TASKS];
        saveTasksToStorage();
    }
}

function saveProjectsToStorage() {
    localStorage.setItem('zentodo_projects', JSON.stringify(state.projects));
}

function saveTasksToStorage() {
    localStorage.setItem('zentodo_tasks', JSON.stringify(state.tasks));
}

// ==========================================================================
// Event Listeners Registration
// ==========================================================================
function registerEventListeners() {
    // Mobile Drawer Navigation Toggles
    const mobileMenuBtn = document.getElementById('mobile-menu-toggle-btn');
    const sidebarOverlay = document.getElementById('sidebar-overlay');
    const appContainer = document.querySelector('.app-container');

    const toggleSidebar = () => {
        appContainer.classList.toggle('sidebar-open');
    };

    if (mobileMenuBtn) mobileMenuBtn.addEventListener('click', toggleSidebar);
    if (sidebarOverlay) sidebarOverlay.addEventListener('click', toggleSidebar);

    // Sidebar Views Filtering
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            // Remove active classes
            document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
            document.querySelectorAll('.project-nav-item').forEach(i => i.classList.remove('active'));
            
            // Set active
            item.classList.add('active');
            
            // Get view filter
            state.activeFilter = item.getAttribute('data-filter');
            state.activeProject = null;
            
            // Update Title
            const titleLabel = item.querySelector('.nav-label').textContent;
            document.getElementById('view-title').textContent = titleLabel;

            // Close sidebar drawer if open on mobile
            appContainer.classList.remove('sidebar-open');
            
            renderTasks();
        });
    });

    // Theme Toggle
    const themeBtn = document.getElementById('theme-toggle-btn');
    themeBtn.addEventListener('click', () => {
        state.theme = state.theme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', state.theme);
        localStorage.setItem('zentodo_theme', state.theme);
        updateThemeToggleUI();
        showToast(`Switched to ${state.theme} theme!`, 'info');
    });

    // Search input handler
    const searchInput = document.getElementById('search-input');
    searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value.trim().toLowerCase();
        renderTasks();
    });

    // Global shortcut to focus search: '/' key
    document.addEventListener('keydown', (e) => {
        if (e.key === '/' && document.activeElement !== searchInput && 
            document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
            e.preventDefault();
            searchInput.focus();
            searchInput.select();
        }
        
        // Escape closes active modals
        if (e.key === 'Escape') {
            closeAllModals();
        }
    });

    // Sort Dropdown Change
    const sortSelect = document.getElementById('sort-select');
    sortSelect.addEventListener('change', (e) => {
        state.sortBy = e.target.value;
        localStorage.setItem('zentodo_sort', state.sortBy);
        renderTasks();
    });

    // Clear Completed Tasks
    const btnClearCompleted = document.getElementById('btn-clear-completed');
    btnClearCompleted.addEventListener('click', () => {
        const completedCount = state.tasks.filter(t => t.completed).length;
        if (completedCount === 0) {
            showToast('No completed tasks to clear.', 'warning');
            return;
        }

        if (confirm(`Are you sure you want to clear all ${completedCount} completed tasks?`)) {
            state.tasks = state.tasks.filter(t => !t.completed);
            saveTasksToStorage();
            renderTasks();
            updateDashboardStats();
            updateSidebarCounters();
            showToast(`Cleared ${completedCount} completed tasks.`, 'success');
        }
    });

    // Data Export
    document.getElementById('btn-export').addEventListener('click', () => {
        exportBackupData();
    });

    // Data Import trigger
    const fileImportInput = document.getElementById('file-import');
    document.getElementById('btn-import-trigger').addEventListener('click', () => {
        fileImportInput.click();
    });
    fileImportInput.addEventListener('change', (e) => {
        importBackupData(e);
    });

    // Modals Open/Close triggers
    const taskModal = document.getElementById('task-modal');
    const projectModal = document.getElementById('project-modal');

    // Create task button sidebar & empty state
    document.getElementById('btn-sidebar-add').addEventListener('click', () => openTaskModal());
    document.getElementById('btn-empty-state-add').addEventListener('click', () => openTaskModal());
    
    // Create project button sidebar
    document.getElementById('btn-add-project').addEventListener('click', () => openProjectModal());

    // Close buttons logic
    const closeButtons = document.querySelectorAll('.close-modal-btn');
    closeButtons.forEach(btn => {
        btn.addEventListener('click', () => closeAllModals());
    });

    // Task Modal Form Submit
    const taskForm = document.getElementById('task-form');
    taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        saveTaskFormSubmit();
    });

    // Project Modal Form Submit
    const projectForm = document.getElementById('project-form');
    projectForm.addEventListener('submit', (e) => {
        e.preventDefault();
        saveProjectFormSubmit();
    });

    // Subtask Addition in Task Modal
    const subtaskAddBtn = document.getElementById('btn-add-subtask-form');
    const subtaskInput = document.getElementById('new-subtask-title');
    
    const triggerAddSubtaskDraft = () => {
        const title = subtaskInput.value.trim();
        if (title) {
            state.subtaskDrafts.push({
                id: 'draft-sub-' + Date.now() + Math.random().toString(36).substr(2, 5),
                title: title,
                completed: false
            });
            subtaskInput.value = '';
            renderSubtaskDraftList();
            subtaskInput.focus();
        }
    };
    
    subtaskAddBtn.addEventListener('click', triggerAddSubtaskDraft);
    subtaskInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            triggerAddSubtaskDraft();
        }
    });

    // Close modal by clicking background overlay
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                closeAllModals();
            }
        });
    });

    // Handle HTML5 Drag and Drop events on the tasks container
    const container = document.getElementById('task-list-container');
    container.addEventListener('dragover', handleDragOver);
    container.addEventListener('drop', handleDrop);
}

// ==========================================================================
// DOM Renders & Population
// ==========================================================================
function updateDateHeader() {
    const options = { weekday: 'long', month: 'long', day: 'numeric' };
    const todayStr = new Date().toLocaleDateString('en-US', options);
    const dateEl = document.getElementById('current-date');
    if (dateEl) dateEl.textContent = todayStr;
}

function updateThemeToggleUI() {
    const thumb = document.querySelector('.toggle-thumb');
    // CSS state matches data-theme attribute
}

function renderProjectsList() {
    const list = document.getElementById('projects-list');
    list.innerHTML = '';

    state.projects.forEach(project => {
        const li = document.createElement('li');
        li.className = 'nav-item project-nav-item';
        li.setAttribute('data-project', project.name);
        if (state.activeProject === project.name) {
            li.classList.add('active');
        }

        // Project tasks count
        const count = state.tasks.filter(t => t.project === project.name).length;

        li.innerHTML = `
            <span class="project-dot" style="background-color: ${project.color};"></span>
            <span class="nav-label">${project.name}</span>
            <span class="badge badge-neutral">${count}</span>
            ${project.name !== 'Inbox' ? `
            <button class="btn-icon-sm btn-delete-project" style="margin-left: 4px; opacity: 0; transition: opacity 0.2s;" data-project-name="${project.name}">
                <i data-lucide="trash-2" style="width: 12px; height: 12px;"></i>
            </button>
            ` : ''}
        `;

        // Add hover triggers to show delete button for custom projects
        li.addEventListener('mouseenter', () => {
            const btn = li.querySelector('.btn-delete-project');
            if (btn) btn.style.opacity = '0.6';
        });
        li.addEventListener('mouseleave', () => {
            const btn = li.querySelector('.btn-delete-project');
            if (btn) btn.style.opacity = '0';
        });

        // Event for deleting project
        const deleteBtn = li.querySelector('.btn-delete-project');
        if (deleteBtn) {
            deleteBtn.addEventListener('click', (e) => {
                e.stopPropagation(); // Stop navigation click
                deleteProject(project.name);
            });
        }

        // Event for selecting project
        li.addEventListener('click', () => {
            document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
            document.querySelectorAll('.project-nav-item').forEach(i => i.classList.remove('active'));
            
            li.classList.add('active');
            state.activeProject = project.name;
            state.activeFilter = null;

            document.getElementById('view-title').textContent = project.name;
            document.querySelector('.app-container').classList.remove('sidebar-open');

            renderTasks();
        });

        list.appendChild(li);
    });

    lucide.createIcons();
}

function populateProjectDropdowns() {
    const select = document.getElementById('task-project');
    select.innerHTML = '';
    
    state.projects.forEach(project => {
        const option = document.createElement('option');
        option.value = project.name;
        option.textContent = project.name;
        select.appendChild(option);
    });
}

function renderSubtaskDraftList() {
    const list = document.getElementById('subtask-draft-list');
    list.innerHTML = '';

    state.subtaskDrafts.forEach((sub, idx) => {
        const li = document.createElement('li');
        li.className = 'subtask-draft-item';
        li.innerHTML = `
            <span>${sub.title}</span>
            <button type="button" class="btn-icon-sm" data-idx="${idx}">
                <i data-lucide="trash-2" style="width: 14px; height: 14px; color: var(--priority-high);"></i>
            </button>
        `;

        li.querySelector('button').addEventListener('click', () => {
            state.subtaskDrafts.splice(idx, 1);
            renderSubtaskDraftList();
        });

        list.appendChild(li);
    });

    lucide.createIcons();
}

// ==========================================================================
// Tasks Filtering, Sorting, and Rendering
// ==========================================================================
function renderTasks() {
    const container = document.getElementById('task-list-container');
    const emptyState = document.getElementById('empty-state-view');
    const reorderTip = document.getElementById('reorder-tip');

    // Toggle manual reorder tip (only shown inside active project context)
    if (state.activeProject) {
        reorderTip.style.display = 'flex';
    } else {
        reorderTip.style.display = 'none';
    }

    // Filter Tasks
    let filteredTasks = filterTasks(state.tasks);

    // Search Filter
    if (state.searchQuery) {
        filteredTasks = filteredTasks.filter(task => 
            task.title.toLowerCase().includes(state.searchQuery) ||
            task.description.toLowerCase().includes(state.searchQuery)
        );
    }

    // Sort Tasks
    sortTasks(filteredTasks);

    // Empty state trigger
    if (filteredTasks.length === 0) {
        container.style.display = 'none';
        emptyState.style.display = 'flex';
        return;
    }

    container.style.display = 'flex';
    emptyState.style.display = 'none';
    container.innerHTML = '';

    filteredTasks.forEach(task => {
        const card = createTaskCardDOM(task);
        container.appendChild(card);
    });

    lucide.createIcons();
}

function filterTasks(taskList) {
    const now = new Date();
    
    // Set start & end of today for date math
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    if (state.activeProject) {
        return taskList.filter(t => t.project === state.activeProject);
    }

    switch (state.activeFilter) {
        case 'today':
            return taskList.filter(t => {
                if (!t.dueDate) return false;
                const d = new Date(t.dueDate);
                return d >= startOfToday && d <= endOfToday;
            });
            
        case 'upcoming':
            return taskList.filter(t => {
                if (!t.dueDate) return false;
                const d = new Date(t.dueDate);
                return d > endOfToday && !t.completed;
            });
            
        case 'overdue':
            return taskList.filter(t => {
                if (!t.dueDate || t.completed) return false;
                const d = new Date(t.dueDate);
                return d < startOfToday;
            });
            
        case 'completed':
            return taskList.filter(t => t.completed);
            
        case 'all':
        default:
            return taskList;
    }
}

function sortTasks(taskList) {
    taskList.sort((a, b) => {
        // High priority first, completed tasks always pushed to bottom
        if (a.completed !== b.completed) {
            return a.completed ? 1 : -1;
        }

        switch (state.sortBy) {
            case 'dueDate':
                if (!a.dueDate) return 1;
                if (!b.dueDate) return -1;
                return new Date(a.dueDate) - new Date(b.dueDate);
                
            case 'priority':
                const priorityOrder = { high: 1, medium: 2, low: 3 };
                return priorityOrder[a.priority] - priorityOrder[b.priority];
                
            case 'alphabetical':
                return a.title.localeCompare(b.title);
                
            case 'createdAt':
            default:
                return new Date(b.createdAt) - new Date(a.createdAt);
        }
    });
}

function createTaskCardDOM(task) {
    const card = document.createElement('div');
    card.className = `task-card priority-${task.priority}`;
    if (task.completed) card.classList.add('completed');
    card.setAttribute('data-id', task.id);
    
    // Manual drag support only within project views
    if (state.activeProject) {
        card.setAttribute('draggable', 'true');
        card.addEventListener('dragstart', handleDragStart);
        card.addEventListener('dragend', handleDragEnd);
    }

    // Date calculations for warnings
    let dateBadgeHTML = '';
    if (task.dueDate) {
        const dueDate = new Date(task.dueDate);
        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
        
        let dateClass = '';
        let dateLabel = formatFriendlyDate(task.dueDate);
        
        if (!task.completed) {
            if (dueDate < startOfToday) {
                dateClass = 'date-overdue';
                dateLabel = `Overdue: ${dateLabel}`;
            } else if (dueDate >= startOfToday && dueDate <= endOfToday) {
                dateClass = 'date-today';
                dateLabel = `Today: ${dueDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
            }
        }
        
        dateBadgeHTML = `
            <span class="meta-tag tag-date ${dateClass}">
                <i data-lucide="calendar"></i>
                <span>${dateLabel}</span>
            </span>
        `;
    }

    // Subtask stats
    let subtasksBadgeHTML = '';
    const totalSubs = task.subtasks ? task.subtasks.length : 0;
    const completedSubs = task.subtasks ? task.subtasks.filter(s => s.completed).length : 0;
    
    if (totalSubs > 0) {
        subtasksBadgeHTML = `
            <span class="meta-tag tag-subtasks" data-task-id="${task.id}" id="subtask-badge-${task.id}">
                <i data-lucide="check-square"></i>
                <span>Checklist (${completedSubs}/${totalSubs})</span>
            </span>
        `;
    }

    // Project Color mapping
    const projectColorObj = state.projects.find(p => p.name === task.project);
    const pColor = projectColorObj ? projectColorObj.color : '#6366f1';

    card.innerHTML = `
        <div class="task-card-main">
            ${state.activeProject ? `
            <div class="drag-handle" title="Drag to reorder">
                <i data-lucide="grip-vertical"></i>
            </div>
            ` : ''}

            <!-- Custom Checkbox -->
            <div class="custom-checkbox-wrapper">
                <input type="checkbox" class="task-checkbox" id="check-${task.id}" ${task.completed ? 'checked' : ''}>
                <label for="check-${task.id}" class="checkmark">
                    <i data-lucide="check"></i>
                </label>
            </div>

            <!-- Content Area -->
            <div class="task-card-info">
                <div class="task-title-row">
                    <span class="task-card-title">${escapeHtml(task.title)}</span>
                </div>
                ${task.description ? `<p class="task-card-desc">${escapeHtml(task.description)}</p>` : ''}
                
                <div class="task-card-meta">
                    <span class="meta-tag tag-project">
                        <span class="project-dot" style="background-color: ${pColor};"></span>
                        <span>${task.project}</span>
                    </span>
                    ${dateBadgeHTML}
                    ${subtasksBadgeHTML}
                </div>
            </div>

            <!-- Actions buttons -->
            <div class="task-card-actions">
                ${totalSubs > 0 ? `
                <button class="btn-icon-sm btn-expand-subtasks" data-task-id="${task.id}" title="Toggle steps drawer">
                    <i data-lucide="chevron-down"></i>
                </button>
                ` : `
                <button class="btn-icon-sm btn-add-subtask-quick" data-task-id="${task.id}" title="Add steps">
                    <i data-lucide="plus-square"></i>
                </button>
                `}
                <button class="btn-icon-sm btn-edit-task" data-task-id="${task.id}" title="Edit Task">
                    <i data-lucide="pencil"></i>
                </button>
                <button class="btn-icon-sm btn-delete-task" data-task-id="${task.id}" title="Delete Task">
                    <i data-lucide="trash-2"></i>
                </button>
            </div>
        </div>

        <!-- Collapsible Subtask Drawer -->
        <div class="task-subtasks-drawer" id="drawer-${task.id}">
            <div class="drawer-progress-container">
                <div class="drawer-progress-bar-track">
                    <div class="drawer-progress-bar-fill" id="progress-fill-${task.id}"></div>
                </div>
                <span class="drawer-progress-text" id="progress-text-${task.id}">0%</span>
            </div>
            <ul class="drawer-subtasks-list" id="drawer-list-${task.id}">
                <!-- Subtasks render here -->
            </ul>
            <form class="drawer-subtask-add-form" data-task-id="${task.id}">
                <input type="text" placeholder="Add step..." required autocomplete="off">
                <button type="submit" class="btn btn-secondary btn-icon-only" style="padding: 4px 8px;">
                    <i data-lucide="plus" style="width: 14px; height: 14px;"></i>
                </button>
            </form>
        </div>
    `;

    // Hook Checkbox Change Listener
    const checkbox = card.querySelector('.task-checkbox');
    checkbox.addEventListener('change', () => {
        toggleTaskComplete(task.id);
    });

    // Edit button click
    card.querySelector('.btn-edit-task').addEventListener('click', () => {
        openTaskModal(task.id);
    });

    // Delete button click
    card.querySelector('.btn-delete-task').addEventListener('click', () => {
        deleteTask(task.id);
    });

    // Quick add step click
    const quickAddStepBtn = card.querySelector('.btn-add-subtask-quick');
    if (quickAddStepBtn) {
        quickAddStepBtn.addEventListener('click', () => {
            // Initialise empty subtasks array on task object if not exists
            if (!task.subtasks) task.subtasks = [];
            // Push an empty draft and toggle open drawer
            openSubtaskDrawer(task.id);
            // Render drawer subtasks
            renderDrawerSubtasks(task);
            // Re-render task card elements to swap Quick Add with Expansion Chevron
            renderTasks();
            openSubtaskDrawer(task.id); // ensure it stays open after re-render
        });
    }

    // Toggle expand drawer click
    const expandBtn = card.querySelector('.btn-expand-subtasks');
    if (expandBtn) {
        expandBtn.addEventListener('click', () => {
            toggleSubtaskDrawer(task.id, expandBtn);
        });
    }

    // Listen click on subtask checklist badge to open drawer
    const subtaskBadge = card.querySelector('.tag-subtasks');
    if (subtaskBadge) {
        subtaskBadge.addEventListener('click', () => {
            const exp = card.querySelector('.btn-expand-subtasks');
            toggleSubtaskDrawer(task.id, exp);
        });
    }

    // Submit listener inside Subtask Drawer
    const drawerForm = card.querySelector('.drawer-subtask-add-form');
    drawerForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = drawerForm.querySelector('input');
        const titleText = input.value.trim();
        if (titleText) {
            addNewSubtask(task.id, titleText);
            input.value = '';
        }
    });

    return card;
}

// Subtask Drawer toggle
function toggleSubtaskDrawer(taskId, buttonEl) {
    const drawer = document.getElementById(`drawer-${taskId}`);
    const task = state.tasks.find(t => t.id === taskId);
    
    if (drawer && task) {
        const isVisible = drawer.classList.toggle('visible');
        if (buttonEl) {
            buttonEl.classList.toggle('expanded', isVisible);
        }
        if (isVisible) {
            renderDrawerSubtasks(task);
        }
    }
}

function openSubtaskDrawer(taskId) {
    const drawer = document.getElementById(`drawer-${taskId}`);
    const card = document.querySelector(`.task-card[data-id="${taskId}"]`);
    const buttonEl = card.querySelector('.btn-expand-subtasks');
    
    if (drawer) {
        drawer.classList.add('visible');
        if (buttonEl) buttonEl.classList.add('expanded');
        const task = state.tasks.find(t => t.id === taskId);
        if (task) renderDrawerSubtasks(task);
    }
}

function renderDrawerSubtasks(task) {
    const list = document.getElementById(`drawer-list-${task.id}`);
    if (!list) return;
    list.innerHTML = '';

    if (!task.subtasks || task.subtasks.length === 0) return;

    task.subtasks.forEach(sub => {
        const li = document.createElement('li');
        li.className = 'drawer-subtask-item';
        if (sub.completed) li.classList.add('completed');
        
        li.innerHTML = `
            <div class="subtask-left">
                <input type="checkbox" class="subtask-checkbox" id="subcheck-${sub.id}" ${sub.completed ? 'checked' : ''}>
                <label for="subcheck-${sub.id}" class="subtask-title-text">${escapeHtml(sub.title)}</label>
            </div>
            <button class="btn-icon-sm btn-delete-subtask" title="Delete step">
                <i data-lucide="x" style="width: 12px; height: 12px; color: var(--text-muted);"></i>
            </button>
        `;

        // Checkbox listener
        li.querySelector('.subtask-checkbox').addEventListener('change', (e) => {
            toggleSubtaskComplete(task.id, sub.id, e.target.checked);
        });

        // Delete listener
        li.querySelector('.btn-delete-subtask').addEventListener('click', () => {
            deleteSubtask(task.id, sub.id);
        });

        list.appendChild(li);
    });

    updateDrawerProgress(task);
    lucide.createIcons();
}

function updateDrawerProgress(task) {
    const fill = document.getElementById(`progress-fill-${task.id}`);
    const txt = document.getElementById(`progress-text-${task.id}`);
    if (!fill || !txt) return;

    const total = task.subtasks ? task.subtasks.length : 0;
    const completed = task.subtasks ? task.subtasks.filter(s => s.completed).length : 0;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

    fill.style.width = `${pct}%`;
    txt.textContent = `${pct}%`;

    // Also update UI badge text without full refresh
    const badge = document.getElementById(`subtask-badge-${task.id}`);
    if (badge) {
        badge.querySelector('span').textContent = `Checklist (${completed}/${total})`;
    }
}

// Helper formatting YYYY-MM-DD to friendly string
function formatFriendlyDate(dateStr) {
    const d = new Date(dateStr);
    const options = { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    return d.toLocaleDateString('en-US', options);
}

// ==========================================================================
// Operations: Tasks & Projects Mutators
// ==========================================================================
function toggleTaskComplete(id) {
    const taskIndex = state.tasks.findIndex(t => t.id === id);
    if (taskIndex !== -1) {
        const prevStatus = state.tasks[taskIndex].completed;
        state.tasks[taskIndex].completed = !prevStatus;
        saveTasksToStorage();
        
        // Success animation logic
        const card = document.querySelector(`.task-card[data-id="${id}"]`);
        if (card) {
            if (state.tasks[taskIndex].completed) {
                card.classList.add('completed');
                showToast(`Task "${state.tasks[taskIndex].title}" completed!`, 'success');
            } else {
                card.classList.remove('completed');
                showToast(`Task "${state.tasks[taskIndex].title}" active again.`, 'info');
            }
        }
        
        // Wait a slight fraction for animation and re-render
        setTimeout(() => {
            renderTasks();
            updateDashboardStats();
            updateSidebarCounters();
        }, 150);
    }
}

function deleteTask(id) {
    const task = state.tasks.find(t => t.id === id);
    if (!task) return;

    if (confirm(`Delete the task: "${task.title}"?`)) {
        state.tasks = state.tasks.filter(t => t.id !== id);
        saveTasksToStorage();
        
        renderTasks();
        updateDashboardStats();
        updateSidebarCounters();
        showToast('Task deleted successfully.', 'danger');
    }
}

function addNewSubtask(taskId, title) {
    const taskIndex = state.tasks.findIndex(t => t.id === taskId);
    if (taskIndex !== -1) {
        if (!state.tasks[taskIndex].subtasks) {
            state.tasks[taskIndex].subtasks = [];
        }

        const newSub = {
            id: 'sub-' + Date.now() + Math.random().toString(36).substr(2, 5),
            title: title,
            completed: false
        };

        state.tasks[taskIndex].subtasks.push(newSub);
        saveTasksToStorage();
        
        // Rerender list
        renderDrawerSubtasks(state.tasks[taskIndex]);
        updateSidebarCounters();
        updateDashboardStats();
        showToast('Step added.', 'success');
    }
}

function toggleSubtaskComplete(taskId, subtaskId, isChecked) {
    const taskIndex = state.tasks.findIndex(t => t.id === taskId);
    if (taskIndex !== -1) {
        const subIndex = state.tasks[taskIndex].subtasks.findIndex(s => s.id === subtaskId);
        if (subIndex !== -1) {
            state.tasks[taskIndex].subtasks[subIndex].completed = isChecked;
            saveTasksToStorage();
            
            // Highlight list item completed state
            const drawerList = document.getElementById(`drawer-list-${taskId}`);
            const checkboxEl = document.getElementById(`subcheck-${subtaskId}`);
            if (checkboxEl) {
                const li = checkboxEl.closest('.drawer-subtask-item');
                if (isChecked) {
                    li.classList.add('completed');
                } else {
                    li.classList.remove('completed');
                }
            }
            
            updateDrawerProgress(state.tasks[taskIndex]);
            updateDashboardStats();
        }
    }
}

function deleteSubtask(taskId, subtaskId) {
    const taskIndex = state.tasks.findIndex(t => t.id === taskId);
    if (taskIndex !== -1) {
        state.tasks[taskIndex].subtasks = state.tasks[taskIndex].subtasks.filter(s => s.id !== subtaskId);
        saveTasksToStorage();
        
        renderDrawerSubtasks(state.tasks[taskIndex]);
        updateSidebarCounters();
        updateDashboardStats();
        showToast('Step removed.', 'warning');
    }
}

// Project deletion logic
function deleteProject(projectName) {
    if (projectName === 'Inbox') return; // Cannot delete system Inbox folder

    if (confirm(`Are you sure you want to delete the project "${projectName}"? All tasks associated with this project will be transferred to "Inbox".`)) {
        // Re-assign tasks of this project to Inbox
        state.tasks.forEach(task => {
            if (task.project === projectName) {
                task.project = 'Inbox';
            }
        });

        // Filter out project
        state.projects = state.projects.filter(p => p.name !== projectName);
        saveProjectsToStorage();
        saveTasksToStorage();

        // Redirect active project if deleting current
        if (state.activeProject === projectName) {
            state.activeProject = 'Inbox';
            document.getElementById('view-title').textContent = 'Inbox';
        }

        renderProjectsList();
        populateProjectDropdowns();
        renderTasks();
        updateDashboardStats();
        updateSidebarCounters();
        showToast(`Project "${projectName}" deleted. Tasks merged to Inbox.`, 'info');
    }
}

// ==========================================================================
// Dashboard Progress Rings & Counters Updates
// ==========================================================================
function updateDashboardStats() {
    const total = state.tasks.length;
    const completed = state.tasks.filter(t => t.completed).length;
    
    // 1. Completion Rate calculation
    const progressRing = document.getElementById('stats-progress-ring');
    const progressPctText = document.getElementById('stats-progress-pct');
    const completionTitle = document.getElementById('stats-completion-title');
    const completionSubtitle = document.getElementById('stats-completion-subtitle');
    
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    progressPctText.textContent = `${completionRate}%`;
    completionTitle.textContent = `${completionRate}% Completed`;
    
    // Motivate feedback
    if (total === 0) {
        completionSubtitle.textContent = 'Add a task to start!';
    } else if (completionRate === 100) {
        completionSubtitle.textContent = 'Phenomenal job! Zero inbox! 🚀';
    } else if (completionRate >= 75) {
        completionSubtitle.textContent = 'Almost there! Doing great! 💪';
    } else if (completionRate >= 40) {
        completionSubtitle.textContent = 'Making steady progress.';
    } else {
        completionSubtitle.textContent = 'Step by step, you got this!';
    }

    // Radial SVG Math
    const radius = 40;
    const circumference = 2 * Math.PI * radius; // 251.3
    const offset = circumference - (completionRate / 100) * circumference;
    if (progressRing) {
        progressRing.style.strokeDasharray = circumference;
        progressRing.style.strokeDashoffset = offset;
    }

    // 2. Pending Counter
    const pendingVal = document.getElementById('stat-pending-val');
    const pendingCount = state.tasks.filter(t => !t.completed).length;
    if (pendingVal) pendingVal.textContent = pendingCount;

    // 3. Completed Today
    const completedVal = document.getElementById('stat-completed-val');
    // For simplicity, total completed counts
    if (completedVal) completedVal.textContent = completed;

    // 4. Overdue Counter
    const overdueVal = document.getElementById('stat-overdue-val');
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    const overdueCount = state.tasks.filter(t => {
        if (!t.dueDate || t.completed) return false;
        const d = new Date(t.dueDate);
        return d < startOfToday;
    }).length;
    
    if (overdueVal) overdueVal.textContent = overdueCount;
}

function updateSidebarCounters() {
    const total = state.tasks.length;
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    // Filter counts
    const todayCount = state.tasks.filter(t => {
        if (!t.dueDate) return false;
        const d = new Date(t.dueDate);
        return d >= startOfToday && d <= endOfToday;
    }).length;

    const upcomingCount = state.tasks.filter(t => {
        if (!t.dueDate) return false;
        const d = new Date(t.dueDate);
        return d > endOfToday && !t.completed;
    }).length;

    const overdueCount = state.tasks.filter(t => {
        if (!t.dueDate || t.completed) return false;
        const d = new Date(t.dueDate);
        return d < startOfToday;
    }).length;

    const completedCount = state.tasks.filter(t => t.completed).length;

    // Update DOM
    document.getElementById('count-all').textContent = total;
    document.getElementById('count-today').textContent = todayCount;
    document.getElementById('count-upcoming').textContent = upcomingCount;
    
    const overdueBadge = document.getElementById('count-overdue');
    overdueBadge.textContent = overdueCount;
    // Show/hide red warning label dynamically
    if (overdueCount > 0) {
        overdueBadge.style.display = 'inline-block';
    } else {
        overdueBadge.style.display = 'none';
    }
    
    document.getElementById('count-completed').textContent = completedCount;

    // Refresh project counts on sidebar list items without full rebuild if list is currently rendered
    state.projects.forEach(project => {
        const item = document.querySelector(`.project-nav-item[data-project="${project.name}"]`);
        if (item) {
            const count = state.tasks.filter(t => t.project === project.name).length;
            const badge = item.querySelector('.badge');
            if (badge) badge.textContent = count;
        }
    });
}

// ==========================================================================
// Modal Operations (Open, Close, Save Submit)
// ==========================================================================
function openTaskModal(taskId = null) {
    const modal = document.getElementById('task-modal');
    const form = document.getElementById('task-form');
    const modalTitle = document.getElementById('task-modal-title');
    const editIdInput = document.getElementById('task-edit-id');
    
    // Clear drafts
    state.subtaskDrafts = [];
    
    // Reset Form fields
    form.reset();
    document.getElementById('subtask-draft-list').innerHTML = '';
    
    // Default current project context or Inbox
    document.getElementById('task-project').value = state.activeProject ? state.activeProject : 'Inbox';

    if (taskId) {
        // Edit Mode
        const task = state.tasks.find(t => t.id === taskId);
        if (task) {
            modalTitle.textContent = 'Edit Task Details';
            editIdInput.value = task.id;
            
            document.getElementById('task-title').value = task.title;
            document.getElementById('task-desc').value = task.description || '';
            document.getElementById('task-date').value = task.dueDate || '';
            document.getElementById('task-priority').value = task.priority;
            document.getElementById('task-project').value = task.project;

            // Load subtasks drafts
            state.subtaskDrafts = task.subtasks ? [...task.subtasks] : [];
            renderSubtaskDraftList();
        }
    } else {
        // Add Mode
        modalTitle.textContent = 'Create New Task';
        editIdInput.value = '';
        
        // Auto default due date to tomorrow at 9:00 AM for easier creation
        const tomorrowAM = new Date();
        tomorrowAM.setDate(tomorrowAM.getDate() + 1);
        tomorrowAM.setHours(9, 0, 0, 0);
        
        const tzOffset = tomorrowAM.getTimezoneOffset();
        const adjusted = new Date(tomorrowAM.getTime() - (tzOffset * 60 * 1000));
        document.getElementById('task-date').value = adjusted.toISOString().substring(0, 16);
    }

    modal.classList.add('active');
    document.getElementById('task-title').focus();
}

function openProjectModal() {
    const modal = document.getElementById('project-modal');
    document.getElementById('project-form').reset();
    
    // Default select first color
    const radios = document.getElementsByName('project-color');
    if (radios.length > 0) radios[0].checked = true;

    modal.classList.add('active');
    document.getElementById('project-name').focus();
}

function closeAllModals() {
    document.querySelectorAll('.modal-overlay').forEach(modal => {
        modal.classList.remove('active');
    });
    // Remove sidebar drawer on mobile as well
    document.querySelector('.app-container').classList.remove('sidebar-open');
}

function saveTaskFormSubmit() {
    const editId = document.getElementById('task-edit-id').value;
    const title = document.getElementById('task-title').value.trim();
    const description = document.getElementById('task-desc').value.trim();
    const dueDate = document.getElementById('task-date').value;
    const priority = document.getElementById('task-priority').value;
    const project = document.getElementById('task-project').value;

    if (!title) return;

    if (editId) {
        // Edit Task operation
        const taskIdx = state.tasks.findIndex(t => t.id === editId);
        if (taskIdx !== -1) {
            state.tasks[taskIdx] = {
                ...state.tasks[taskIdx],
                title,
                description,
                dueDate,
                priority,
                project,
                subtasks: [...state.subtaskDrafts]
            };
            showToast('Task updated successfully.', 'success');
        }
    } else {
        // Add Task operation
        const newTask = {
            id: 'task-' + Date.now() + Math.random().toString(36).substr(2, 5),
            title,
            description,
            dueDate,
            priority,
            project,
            completed: false,
            subtasks: [...state.subtaskDrafts],
            createdAt: new Date().toISOString()
        };
        state.tasks.push(newTask);
        showToast('New task added successfully!', 'success');
    }

    saveTasksToStorage();
    closeAllModals();
    renderTasks();
    updateDashboardStats();
    updateSidebarCounters();
}

function saveProjectFormSubmit() {
    const name = document.getElementById('project-name').value.trim();
    const colorEl = document.querySelector('input[name="project-color"]:checked');
    const color = colorEl ? colorEl.value : '#6366f1';

    if (!name) return;

    // Validate duplicates
    const exists = state.projects.some(p => p.name.toLowerCase() === name.toLowerCase());
    if (exists) {
        showToast('A project with that name already exists.', 'warning');
        return;
    }

    const newProject = { name, color };
    state.projects.push(newProject);
    
    saveProjectsToStorage();
    closeAllModals();
    renderProjectsList();
    populateProjectDropdowns();
    
    // Automatically redirect user to the new project view
    state.activeProject = name;
    state.activeFilter = null;
    document.getElementById('view-title').textContent = name;
    
    renderTasks();
    showToast(`Project "${name}" created!`, 'success');
}

// ==========================================================================
// Custom Drag-and-Drop Order Operations (Within Projects)
// ==========================================================================
let draggedElement = null;

function handleDragStart(e) {
    draggedElement = this;
    this.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', this.dataset.id);
}

function handleDragEnd(e) {
    this.classList.remove('dragging');
    document.querySelectorAll('.task-card').forEach(card => card.classList.remove('drag-over'));
    draggedElement = null;
}

function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    
    const taskCard = e.target.closest('.task-card');
    if (!taskCard || taskCard === draggedElement) return;

    // Check where we are hovering (top half or bottom half of the target card)
    const box = taskCard.getBoundingClientRect();
    const offset = e.clientY - box.top - box.height / 2;
    
    document.querySelectorAll('.task-card').forEach(card => card.classList.remove('drag-over'));
    
    if (offset < 0) {
        taskCard.classList.add('drag-over');
    }
}

function handleDrop(e) {
    e.preventDefault();
    const targetCard = e.target.closest('.task-card');
    if (!targetCard || targetCard === draggedElement) return;

    const draggingId = e.dataTransfer.getData('text/plain');
    const targetId = targetCard.dataset.id;
    
    // Get mouse position relative to target box
    const box = targetCard.getBoundingClientRect();
    const offset = e.clientY - box.top - box.height / 2;

    const draggingIdx = state.tasks.findIndex(t => t.id === draggingId);
    const targetIdx = state.tasks.findIndex(t => t.id === targetId);

    if (draggingIdx === -1 || targetIdx === -1) return;

    // Remove the dragged task from state list
    const [draggedTask] = state.tasks.splice(draggingIdx, 1);
    
    // Calculate new insertion index
    let insertIdx = state.tasks.findIndex(t => t.id === targetId);
    if (offset >= 0) {
        insertIdx += 1; // Drop below
    }

    // Insert task at new spot
    state.tasks.splice(insertIdx, 0, draggedTask);

    saveTasksToStorage();
    renderTasks();
    showToast('Reordered task successfully.', 'info');
}

// ==========================================================================
// Backup Import/Export Database Utilities
// ==========================================================================
function exportBackupData() {
    const dataStr = JSON.stringify({
        tasks: state.tasks,
        projects: state.projects
    }, null, 2);
    
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const dateStamp = new Date().toISOString().slice(0, 10);
    const link = document.createElement('a');
    link.href = url;
    link.download = `zentodo_backup_${dateStamp}.json`;
    document.body.appendChild(link);
    link.click();
    
    // Cleanup
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Backup data file downloaded successfully.', 'success');
}

function importBackupData(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(evt) {
        try {
            const imported = JSON.parse(evt.target.result);
            
            // Validation
            if (!imported.tasks || !Array.isArray(imported.tasks) || !imported.projects || !Array.isArray(imported.projects)) {
                throw new Error('Missing core arrays: tasks or projects.');
            }

            // Confirm replace
            if (confirm('Importing data will replace all your current tasks and projects. Do you want to proceed?')) {
                state.tasks = imported.tasks;
                state.projects = imported.projects;
                
                // Re-align default folders if missing
                if (!state.projects.some(p => p.name === 'Inbox')) {
                    state.projects.unshift({ name: 'Inbox', color: '#6366f1' });
                }

                saveTasksToStorage();
                saveProjectsToStorage();
                
                // Refresh full app UI
                state.activeFilter = 'all';
                state.activeProject = null;
                document.getElementById('view-title').textContent = 'All Tasks';
                
                renderProjectsList();
                populateProjectDropdowns();
                renderTasks();
                updateDashboardStats();
                updateSidebarCounters();
                
                showToast('Database backup loaded successfully!', 'success');
            }
        } catch (err) {
            showToast('Failed to import database. Invalid backup JSON structure.', 'danger');
            console.error(err);
        }
        // Reset file trigger
        e.target.value = '';
    };
    reader.readAsText(file);
}

// ==========================================================================
// Toast Notification Engine
// ==========================================================================
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    let iconName = 'check-circle';
    if (type === 'warning') iconName = 'alert-triangle';
    if (type === 'danger') iconName = 'alert-octagon';
    if (type === 'info') iconName = 'info';

    toast.innerHTML = `
        <div class="toast-icon">
            <i data-lucide="${iconName}" style="width: 16px; height: 16px;"></i>
        </div>
        <span class="toast-message">${escapeHtml(message)}</span>
    `;

    container.appendChild(toast);
    lucide.createIcons();

    // Remove toast after 3 seconds with slide-out effect
    setTimeout(() => {
        toast.style.transform = 'translateY(100px) scale(0.9)';
        toast.style.opacity = '0';
        setTimeout(() => {
            if (container.contains(toast)) {
                container.removeChild(toast);
            }
        }, 150);
    }, 3000);
}

// ==========================================================================
// HTML Sanitizer Security
// ==========================================================================
function escapeHtml(text) {
    if (!text) return '';
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.toString().replace(/[&<>"']/g, function(m) { return map[m]; });
}
