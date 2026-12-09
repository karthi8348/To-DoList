# Little List — Interactive To-Do List

Little List is a small, responsive task manager built with plain HTML, CSS, and JavaScript. Add tasks, check them off, edit or remove them, and your list will still be there after a reload because it is saved in your browser's LocalStorage. Everything runs directly from `index.html`—there is no build step, framework, or external dependency.

## Features

- Add tasks with the button or the Enter key, with friendly validation and a 120-character limit.
- Mark tasks complete or active, with a faded, struck-through completed style.
- Edit task text by double-clicking it; press Enter to save or Escape to cancel. Keyboard users can focus a task and press Enter or Space to edit.
- Delete one task or clear all completed tasks.
- Filter the list by All, Active, or Completed.
- See how many tasks remain active.
- Automatically save tasks, the selected filter, and the light/dark theme in LocalStorage.
- Pick a light/dark theme manually, or use the system preference the first time the app opens.
- Responsive layout, keyboard focus styles, accessible labels, and reduced-motion support.

## Concepts used

### DOM manipulation

The DOM is the browser's in-memory representation of the page. `render()` creates each task row with `document.createElement()`, fills task text with `textContent`, and appends the elements to the list. Using `textContent` means task text is displayed as text instead of being interpreted as HTML.

```js
const row = document.createElement("li");
const taskText = document.createElement("span");
taskText.textContent = task.text;
row.append(taskText);
taskList.append(row);
```

### Event listeners

An event listener runs a function in response to something the user does. The form's `submit` event covers both the Add button and Enter from the input. The task list uses event delegation: one click listener on the `<ul>` checks which child control was clicked. This also works for task buttons created later by `render()`.

```js
form.addEventListener("submit", (event) => {
  event.preventDefault();
  addTask();
});

taskList.addEventListener("click", handleTaskListClick);
```

### State and LocalStorage

The `tasks` array is the app's single source of truth. A change updates that array first, `saveTasks()` serializes it as JSON, and then `render()` redraws the list. LocalStorage stores strings, so `JSON.stringify()` converts the array to a string when saving and `JSON.parse()` converts it back when loading. A `try/catch` makes missing or damaged browser data safe to handle.

```js
localStorage.setItem("todo.tasks.v1", JSON.stringify(tasks));
const savedTasks = JSON.parse(localStorage.getItem("todo.tasks.v1"));
```

The theme and filter use their own small LocalStorage keys so they can be remembered independently of the task data.

## How to run it

1. Download or clone the project folder.
2. Open `todo-localstorage/index.html` in a modern browser.
3. Add a task and reload the page to see persistence in action.

No server, package installation, or build command is needed.

## Folder structure

```text
todo-localstorage/
├── index.html
├── style.css
├── script.js
└── README.md
```

## Screenshots

Add your screenshots here before submitting:

- `screenshots/desktop.png` — desktop layout
- `screenshots/mobile.png` — mobile layout

## Publish on GitHub Pages

These commands create a GitHub repository locally and push the project. Replace `YOUR-USERNAME` and `YOUR-REPOSITORY` with your own GitHub details. The commands below are instructions only; they do not run automatically.

1. Create an empty repository on GitHub, then open a terminal in the `todo-localstorage` folder.
2. Initialize Git and make the first commit:

   ```bash
   git init
   git add index.html style.css script.js README.md
   git commit -m "Build interactive to-do list"
   ```

3. Connect the repository and push the `main` branch:

   ```bash
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
   git push -u origin main
   ```

4. On GitHub, open the repository's **Settings → Pages**.
5. Under **Build and deployment**, choose **Deploy from a branch**.
6. Select the `main` branch and `/ (root)` folder, then click **Save**.
7. Wait a minute for GitHub Pages to publish. The live link will look like:
   `https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/`

For a GitHub account repository named `YOUR-USERNAME.github.io`, the live link is:
`https://YOUR-USERNAME.github.io/`
