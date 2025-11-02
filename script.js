const listElement = document.getElementById('todo-list');
const itemCountSpan = document.getElementById('item-count');
const uncheckedCountSpan = document.getElementById('unchecked-count');
const addTodoBtn = document.getElementById('add-todo-btn');
const statusMessageElement = document.getElementById('status-message');

const FIREBASE_URL = 'https://to-do-list-1ab5b-default-rtdb.firebaseio.com/todos';

let todos = [];

function showStatus(message, type = 'loading') {
    if (type === 'loading') {
        statusMessageElement.innerHTML = `
            <div class="spinner-border spinner-border-sm" role="status"></div> 
            ${message}
        `;
    } else if (type === 'error') {
        statusMessageElement.innerHTML = `<div class="alert alert-danger py-1">${message}</div>`;
    }
}

function clearStatus() {
    statusMessageElement.innerHTML = '';
}

function renderTodo(todo) {
    const textClass = todo.checked ? 'text-secondary text-decoration-line-through' : '';
    const isChecked = todo.checked ? 'checked' : '';

    return `
    <li class="list-group-item todo-item" data-id="${todo.id}">
      <input type="checkbox" class="form-check-input me-2" id="todo-${todo.id}" ${isChecked}>
      <label for="todo-${todo.id}" class="flex-grow-1"> 
        <span class="${textClass}">${todo.text}</span>
      </label>
      <button class="btn btn-danger btn-sm delete-btn">Видалити</button>
    </li>
  `;
}

function render() {
    const todoListHtml = todos.map(todo => renderTodo(todo)).join('');
    listElement.innerHTML = todoListHtml;
    updateCounter();
}

function updateCounter() {
    itemCountSpan.textContent = todos.length;
    const uncheckedCount = todos.filter(todo => !todo.checked).length;
    uncheckedCountSpan.textContent = uncheckedCount;
}

async function getTodos() {
    showStatus('Завантаження справ...', 'loading');
    try {
        const response = await fetch(FIREBASE_URL + '.json');
        const data = await response.json();
        
        clearStatus();

        if (data) {
            todos = Object.keys(data).map(key => {
                return {
                    id: key,
                    ...data[key]
                };
            });
        } else {
            todos = [];
        }
        render();
    } catch (error) {
        showStatus('Не вдалося завантажити дані.', 'error');
        console.error(error);
    }
}

async function addTodoToDB(todoObject) {
    showStatus('Додавання справи...', 'loading');
    try {
        const response = await fetch(FIREBASE_URL + '.json', {
            method: 'POST',
            body: JSON.stringify(todoObject),
            headers: {
                'Content-Type': 'application/json'
            }
        });
        const data = await response.json();
        clearStatus();
        return data.name; 
    } catch (error) {
        showStatus('Не вдалося додати справу.', 'error');
        console.error(error);
        return null;
    }
}

async function newTodo() {
    const todoText = prompt('Введіть назву нової справи:');
    if (todoText !== null && todoText.trim() !== '') {
        const newTodoItem = {
            text: todoText.trim(),
            checked: false
        };

        const newId = await addTodoToDB(newTodoItem);
        
        if (newId) {
            newTodoItem.id = newId;
            todos.push(newTodoItem);
            render();
        }
    } else if (todoText !== null) {
        alert("Введіть назву справи");
    }
}

async function deleteTodoFromDB(id) {
    showStatus('Видалення...', 'loading');
    try {
        await fetch(`${FIREBASE_URL}/${id}.json`, {
            method: 'DELETE'
        });
        clearStatus();
        return true;
    } catch (error) {
        showStatus('Не вдалося видалити справу.', 'error');
        console.error(error);
        return false;
    }
}

async function deleteTodo(id) {
    const success = await deleteTodoFromDB(id);
    if (success) {
        todos = todos.filter(todo => todo.id !== id);
        render();
    }
}

async function updateTodoInDB(id, updatedData) {
    showStatus('Оновлення...', 'loading');
    try {
        await fetch(`${FIREBASE_URL}/${id}.json`, {
            method: 'PATCH',
            body: JSON.stringify(updatedData),
            headers: {
                'Content-Type': 'application/json'
            }
        });
        clearStatus();
        return true;
    } catch (error) {
        showStatus('Не вдалося оновити справу.', 'error');
        console.error(error);
        return false;
    }
}

async function checkTodo(id) {
    const todoIndex = todos.findIndex(todo => todo.id === id);
    if (todoIndex > -1) {
        const newCheckedState = !todos[todoIndex].checked;
        
        const success = await updateTodoInDB(id, { checked: newCheckedState });

        if (success) {
            todos[todoIndex].checked = newCheckedState;
            render();
        }
    }
}

addTodoBtn.addEventListener('click', newTodo);

listElement.addEventListener('click', function(event) {
    const target = event.target;
    const listItem = target.closest('.list-group-item');
    
    if (!listItem) return; 

    const todoId = listItem.dataset.id; 

    if (target.type === 'checkbox') {
        checkTodo(todoId);
    }
    else if (target.classList.contains('delete-btn')) {
        deleteTodo(todoId);
    }
});

getTodos();