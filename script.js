// 1. Initialize Supabase
const { createClient } = window.supabase;

// ⚠️ REPLACE THESE WITH YOUR KEYS FROM STEP 3 OF THE FIRST TUTORIAL
const supabaseUrl = 'https://pphznhcmmbnnivnnyzwa.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBwaHpuaGNtbWJubml2bm55endhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjkyMDEyNjksImV4cCI6MjA4NDc3NzI2OX0.SHOQxX5yvhzW6H1HswB3cQ5oCaq0cYI3EmnNHWrbltQ';

const client = createClient(supabaseUrl, supabaseKey);

// 2. DOM Elements
const authContainer = document.getElementById('authContainer');
const appContainer = document.getElementById('appContainer');
const loginForm = document.getElementById('loginForm');
const signupForm = document.getElementById('signupForm');
const authMessage = document.getElementById('authMessage');
const taskList = document.getElementById('taskList');
const taskInput = document.getElementById('taskInput');

// 3. Check Session on Load
async function checkSession() {
    const { data: { session } } = await client.auth.getSession();
    if (session) {
        showApp();
        getTasks();
    } else {
        showAuth();
    }
}

// 4. UI Helpers
function showApp() {
    authContainer.style.display = 'none';
    appContainer.style.display = 'block';
}

function showAuth() {
    authContainer.style.display = 'block';
    appContainer.style.display = 'none';
    taskList.innerHTML = ''; // Clear tasks when logged out
}

function toggleForms(showSignup) {
    loginForm.style.display = showSignup ? 'none' : 'block';
    signupForm.style.display = showSignup ? 'block' : 'none';
    authMessage.textContent = '';
}

// 5. Auth Functions
async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error) {
        authMessage.textContent = error.message;
    } else {
        authMessage.textContent = '';
        // checkSession will trigger via onAuthStateChange
    }
}

async function handleSignup(e) {
    e.preventDefault();
    const email = document.getElementById('signupEmail').value;
    const password = document.getElementById('signupPassword').value;

    const { error } = await client.auth.signUp({ email, password });
    if (error) {
        authMessage.textContent = error.message;
    } else {
        authMessage.textContent = 'Signed up! Please log in.';
        toggleForms(false);
    }
}

async function handleLogout() {
    await client.auth.signOut();
    showAuth();
}

// 6. Task Functions (Updated for Auth)
async function getTasks() {
    // RLS ensures users only see their own tasks
    const { data, error } = await client.from('tasks').select('*');
    
    if (error) {
        console.error('Error fetching tasks:', error);
        return;
    }
    renderTasks(data);
}

async function addTask(e) {
    e.preventDefault(); // Prevent form submission if inside a form
    const taskText = taskInput.value.trim();
    if (!taskText) return;

    // We don't need to send user_id! 
    // The DB column default (auth.uid()) handles it automatically.
    const { error } = await client.from('tasks').insert([{ task: taskText }]);

    if (error) {
        console.error('Error adding task:', error);
        alert('Failed to add task');
        return;
    }

    taskInput.value = '';
    getTasks();
}

async function toggleTask(id, isComplete) {
    await client.from('tasks').update({ is_complete: isComplete }).eq('id', id);
    getTasks();
}

async function deleteTask(id) {
    if(!confirm("Delete this task?")) return;
    await client.from('tasks').delete().eq('id', id);
    getTasks();
}

function renderTasks(tasks) {
    taskList.innerHTML = '';
    tasks.forEach(task => {
        const li = document.createElement('li');
        li.style.display = 'flex';
        li.style.justifyContent = 'space-between';
        li.style.padding = '0.5rem';
        li.style.borderBottom = '1px solid #ccc';

        const leftDiv = document.createElement('div');
        
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = task.is_complete;
        checkbox.addEventListener('change', () => toggleTask(task.id, checkbox.checked));
        
        const span = document.createElement('span');
        span.textContent = task.task;
        span.style.marginLeft = '10px';
        if (task.is_complete) span.style.textDecoration = 'line-through';

        leftDiv.appendChild(checkbox);
        leftDiv.appendChild(span);

        const deleteBtn = document.createElement('button');
        deleteBtn.textContent = 'X';
        deleteBtn.style.color = 'red';
        deleteBtn.style.cursor = 'pointer';
        deleteBtn.addEventListener('click', () => deleteTask(task.id));

        li.appendChild(leftDiv);
        li.appendChild(deleteBtn);
        taskList.appendChild(li);
    });
}

// 7. Event Listeners
document.getElementById('loginBtn').addEventListener('click', handleLogin);
document.getElementById('signupBtn').addEventListener('click', handleSignup);
document.getElementById('logoutBtn').addEventListener('click', handleLogout);
document.getElementById('showSignupBtn').addEventListener('click', () => toggleForms(true));
document.getElementById('showLoginBtn').addEventListener('click', () => toggleForms(false));
document.getElementById('addBtn').addEventListener('click', addTask);

// Listen for auth state changes (login/logout)
client.auth.onAuthStateChange((event, session) => {
    if (session) {
        showApp();
        getTasks();
    } else {
        showAuth();
    }
});

// Initialize
checkSession();