const formCreate = document.getElementById('form-create') 
const formEdit = document.getElementById('form-edit') 
const listGroupTodo = document.getElementById('list-group-todo') 
// const messageCreate = document.getElementById('message-create') 
const time = document.getElementById('time') 
const modal = document.getElementById('modal') 
const overlay = document.getElementById('overlay')  
/* time elements */ 
const fullDay = document.getElementById('full-day') 
const hourEl = document.getElementById('hour') 
const minuteEl = document.getElementById('minute') 
const secondEl = document.getElementById('second') 
const closeEl = document.getElementById('close')  

let editItemId

//check
let todos = JSON.parse(localStorage.getItem('list')) 
? JSON.parse(localStorage.getItem('list')) 
: [] 

if(todos.length) showTodos()

// console.log(todos);

// setTodos to Localstorage
function setTodos() {
   localStorage.setItem('list', JSON.stringify(todos)) 
}

// time
function getTime() {
    const now = new Date()
    const date =  now.getDate().toString().padStart(2, '0')
    const month = (now.getMonth() + 1).toString().padStart(2, '0')
    const year = now.getFullYear() 
    const hours = now.getHours().toString().padStart(2, '0')
    const minute = now.getMinutes().toString().padStart(2, '0')
    const second = now.getSeconds().toString().padStart(2, '0')
    
     const months = [
        'January',
        'February',
        'March',
        'April',
        'May',
        'June',
        'July',
        'August',
        'September',
        'October',
        'November',
        'December',
    ]

    const month_title = now.getMonth()
    fullDay.textContent = `${date} ${months[month_title]}, ${year}`

    hourEl.textContent = hours
    minuteEl.textContent = minute
    secondEl.textContent = second

    return `${hours}:${minute}:${second}, ${date}.${month}.${year}`
}

setInterval(() =>{
    getTime()
},1000)

// show todos
function showTodos() {
    const todos = JSON.parse(localStorage.getItem('list'))
    listGroupTodo.innerHTML = ''
    todos.forEach((item, i) => {
        listGroupTodo.innerHTML += `
        <li ondblclick="setCompleted(${i})" class="list-group-item d-flex justify-content-between ${item.completed == true ? 'completed' : ''}">
          ${item.text}
          <div class="todo-icons">
            <span class="opacity-50 me-2">${item.time}</span>
            <img onclick=(editTodo(${i})) src="./img/edit.svg" alt="edit icon" width="25" height="25">
            <img onclick=(deleteTodo(${i})) src="./img/delete.svg" alt="delete icon" width="25" height="25">
          </div>
        </li>
        `
    })

}

// show error
function showMessage(where, message) {
    document.getElementById(`${where}`).textContent = message
    setTimeout(() => {
        document.getElementById(`${where}`).textContent = ''
    },2500)
}

// get todos
formCreate.addEventListener('submit', (e) => {
    e.preventDefault()
    const todoText = formCreate['input-create'].value.trim()
    formCreate.reset()
    if(todoText.length) {
        // console.log(todoText);
        todos.push({text: todoText, time: getTime(), completed: false })
        // console.log(todos);
        setTodos()
        showTodos()
        
    } else {
        // messageCreate.textContent = 'Plase enter some text...'
        // setTimeout(()=> {
        //     messageCreate.textContent = ''
        // },2500)

        showMessage('message-create', 'Plase enter some text...')
    }
})


// delete todo
function deleteTodo(id) {
    // console.log(id);
    const deletedTodos = todos.filter((item,i) => {
        return i !== id
    })
    // console.log(deletedTodos);
    todos = deletedTodos
    setTodos()
    showTodos()
    
}

// setCompleted
function setCompleted(id) {
    const completedTodos = todos.map((item,i) =>{
        if(id == i) {
            return {...item, completed: item.completed == true ? false : true}
        } else {
            return {...item}
        }
    })
    todos = completedTodos
    setTodos()
    showTodos()
}

// edit Form
formEdit.addEventListener('submit', (e) => {
    e.preventDefault()
     const todoText = formEdit['input-edit'].value.trim()
    formCreate.reset()
    if(todoText.length) {
        // console.log(todoText);
        todos.splice(editItemId, 1, {text: todoText, time: getTime(), completed: false })
        // console.log(todos);
        setTodos()
        showTodos()
        close()
        
    } else {
        // messageCreate.textContent = 'Plase enter some text...'
        // setTimeout(()=> {
        //     messageCreate.textContent = ''
        // },2500)

        showMessage('message-edit', 'Plase enter some text...')
    }
})

// editTodo
function editTodo(id) {
    // console.log(id);
    open()
    editItemId = id
}

overlay.addEventListener('click', close)
closeEl.addEventListener('click', close)

document.addEventListener('keydown', (e) => {
    if(e.which == 27) {
        close()
    }
})

function open() {
    modal.classList.remove('hidden')
    overlay.classList.remove('hidden')
}
function close() {
    modal.classList.add('hidden')
    overlay.classList.add('hidden')
}