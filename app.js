// Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyCBL5PUgW7ZH5E6rfWZiZ7A3zxmR6KEqmg",
    authDomain: "todoapp-b6d7f.firebaseapp.com",
    databaseURL: "https://todoapp-b6d7f-default-rtdb.firebaseio.com",
    projectId: "todoapp-b6d7f",
    storageBucket: "todoapp-b6d7f.firebasestorage.app",
    messagingSenderId: "547678878807",
    appId: "1:547678878807:web:9f6b999d82faee638d3712",
    measurementId: "G-M3VBXYKGJM"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const database = firebase.database();

// DOM Elements
const authModal = document.getElementById("authModal");
const todoAppSection = document.getElementById("todoAppSection");
const userInfo = document.getElementById("userInfo");
const userName = document.getElementById("userName");
const loginTab = document.getElementById("loginTab");
const registerTab = document.getElementById("registerTab");
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const loginFormElement = document.getElementById("loginFormElement");
const registerFormElement = document.getElementById("registerFormElement");
const loginMessage = document.getElementById("loginMessage");
const registerMessage = document.getElementById("registerMessage");
const userInput = document.getElementById("inputtodo");
const todoList = document.getElementById("todolist");
const loadingMessage = document.getElementById("loadingMessage");

// Switch between login and register tabs
loginTab.addEventListener("click", function() {
    loginTab.classList.add("active");
    registerTab.classList.remove("active");
    loginForm.classList.add("active");
    registerForm.classList.remove("active");
    clearMessages();
});

registerTab.addEventListener("click", function() {
    registerTab.classList.add("active");
    loginTab.classList.remove("active");
    registerForm.classList.add("active");
    loginForm.classList.remove("active");
    clearMessages();
});

// Login form submission
loginFormElement.addEventListener("submit", function(e) {
    e.preventDefault();
    
    const email = document.getElementById("loginEmail").value;
    const password = document.getElementById("loginPassword").value;
    
    showMessage(loginMessage, "Logging in...", "success");
    
    auth.signInWithEmailAndPassword(email, password)
        .then((userCredential) => {
            const user = userCredential.user;
            showMessage(loginMessage, "Login successful! Loading your todos...", "success");
            console.log("User logged in:", user.uid);
        })
        .catch((error) => {
            const errorMessage = error.message;
            showMessage(loginMessage, errorMessage, "error");
            console.error("Login error:", error);
        });
});

// Register form submission
registerFormElement.addEventListener("submit", function(e) {
    e.preventDefault();
    
    const name = document.getElementById("registerName").value;
    const email = document.getElementById("registerEmail").value;
    const password = document.getElementById("registerPassword").value;
    const confirmPassword = document.getElementById("registerConfirmPassword").value;
    
    if (password !== confirmPassword) {
        showMessage(registerMessage, "Passwords don't match", "error");
        return;
    }
    
    if (password.length < 6) {
        showMessage(registerMessage, "Password must be at least 6 characters", "error");
        return;
    }
    
    showMessage(registerMessage, "Creating account...", "success");
    
    auth.createUserWithEmailAndPassword(email, password)
        .then((userCredential) => {
            const user = userCredential.user;
            
            // Save user name to database
            return database.ref('users/' + user.uid).set({
                name: name,
                email: email,
                createdAt: firebase.database.ServerValue.TIMESTAMP
            });
        })
        .then(() => {
            showMessage(registerMessage, "Account created successfully!", "success");
            console.log("User registered and data saved");
        })
        .catch((error) => {
            const errorMessage = error.message;
            showMessage(registerMessage, errorMessage, "error");
            console.error("Registration error:", error);
        });
});

// Auth state observer
auth.onAuthStateChanged((user) => {
    if (user) {
        console.log("User authenticated:", user.uid);
        authModal.style.display = "none";
        todoAppSection.style.display = "block";
        
        // Get user name from database
        database.ref('users/' + user.uid).once('value').then((snapshot) => {
            const userData = snapshot.val();
            if (userData && userData.name) {
                userName.textContent = userData.name;
            } else {
                userName.textContent = user.email;
            }
        }).catch((error) => {
            console.error("Error loading user data:", error);
            userName.textContent = user.email;
        });
        
        loadUserTodos(user.uid);
    } else {
        console.log("No user signed in");
        authModal.style.display = "flex";
        todoAppSection.style.display = "none";
    }
});

// Load user's todos from Firebase
function loadUserTodos(userId) {
    console.log("Loading todos for user:", userId);
    loadingMessage.style.display = "block";
    
    database.ref('todos/' + userId).on('value', (snapshot) => {
        const todos = snapshot.val();
        console.log("Todos from Firebase:", todos);
        
        // Clear loading message and existing todos
        loadingMessage.style.display = "none";
        todoList.innerHTML = "";
        
        if (todos) {
            Object.keys(todos).forEach((todoId) => {
                const todo = todos[todoId];
                console.log("Adding todo:", todo.text);
                createTodoElement(todo.text, todoId);
            });
        } else {
            todoList.innerHTML = '<div class="loading">No todos yet. Add your first todo above!</div>';
        }
    }, (error) => {
        console.error("Error loading todos:", error);
        loadingMessage.style.display = "none";
        todoList.innerHTML = '<div style="color: red;">Error loading todos. Please refresh the page.</div>';
    });
}

// Add todo to Firebase
function addTodo() {
    const user = auth.currentUser;
    
    if (!user) {
        alert("Please log in to add todos");
        return;
    }
    
    if (userInput.value === "") {
        alert("Please Enter Your Todo...");
        return;
    }
    
    console.log("Adding todo:", userInput.value);
    
    // Add todo to Firebase
    const newTodoRef = database.ref('todos/' + user.uid).push();
    newTodoRef.set({
        text: userInput.value,
        timestamp: firebase.database.ServerValue.TIMESTAMP
    })
    .then(() => {
        console.log("Todo saved successfully");
        userInput.value = "";
    })
    .catch((error) => {
        console.error("Error saving todo:", error);
        alert("Error saving todo. Please try again.");
    });
}

// Create todo element in the UI
function createTodoElement(todoText, todoId) {
    const liElement = document.createElement("li");
    
    // Todo text
    const todoTextElement = document.createElement("span");
    todoTextElement.className = "todo-text";
    todoTextElement.textContent = todoText;
    liElement.appendChild(todoTextElement);
    
    // Delete button
    const delBtnElement = document.createElement("button");
    delBtnElement.className = "delete-btn";
    const delBtnText = document.createTextNode("Delete");
    delBtnElement.appendChild(delBtnText);
    delBtnElement.onclick = function() {
        deleteSingleItem(todoId);
    };
    liElement.appendChild(delBtnElement);
    
    // Edit button
    const editBtnElement = document.createElement("button");
    editBtnElement.className = "edit-btn";
    const editBtnText = document.createTextNode("Edit");
    editBtnElement.appendChild(editBtnText);
    editBtnElement.onclick = function() {
        editSingleItem(todoId, todoTextElement);
    };
    liElement.appendChild(editBtnElement);
    
    todoList.appendChild(liElement);
}

// Delete all todos from Firebase
function deleteAll() {
    const user = auth.currentUser;
    
    if (!user) {
        alert("Please log in to delete todos");
        return;
    }
    
    if (confirm("Are you sure you want to delete all todos?")) {
        database.ref('todos/' + user.uid).remove()
            .then(() => {
                console.log("All todos deleted");
            })
            .catch((error) => {
                console.error("Error deleting todos:", error);
                alert("Error deleting todos. Please try again.");
            });
    }
}

// Delete single todo from Firebase
function deleteSingleItem(todoId) {
    const user = auth.currentUser;
    
    if (!user) {
        alert("Please log in to delete todos");
        return;
    }
    
    database.ref('todos/' + user.uid + '/' + todoId).remove()
        .then(() => {
            console.log("Todo deleted:", todoId);
        })
        .catch((error) => {
            console.error("Error deleting todo:", error);
            alert("Error deleting todo. Please try again.");
        });
}

// Edit single todo in Firebase
function editSingleItem(todoId, todoTextElement) {
    const user = auth.currentUser;
    
    if (!user) {
        alert("Please log in to edit todos");
        return;
    }
    
    const updatedValue = prompt("Please Enter update Value", todoTextElement.textContent);
    
    if (updatedValue && updatedValue.trim() !== "") {
        database.ref('todos/' + user.uid + '/' + todoId).update({
            text: updatedValue
        })
        .then(() => {
            console.log("Todo updated:", todoId);
        })
        .catch((error) => {
            console.error("Error updating todo:", error);
            alert("Error updating todo. Please try again.");
        });
    }
}

// Helper functions
function showMessage(element, message, type) {
    element.textContent = message;
    element.className = `auth-message ${type}`;
    element.style.display = "block";
}

function clearMessages() {
    loginMessage.style.display = "none";
    registerMessage.style.display = "none";
}

// Allow pressing Enter to add todos
userInput.addEventListener("keypress", function(e) {
    if (e.key === "Enter") {
        addTodo();
    }
});

// Debug: Check Firebase connection
console.log("Firebase initialized");
console.log("Database URL:", firebaseConfig.databaseURL);