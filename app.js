const STORAGE_KEY = "saber-platform-data";
const RESULT_KEY = "saber-platform-results";

const defaultState = {
  questions: [],
  students: [],
  teachers: [],
};

const state = loadState();
const results = loadResults();

const summaryQuestions = document.getElementById("summary-questions");
const summaryStudents = document.getElementById("summary-students");
const summaryTeachers = document.getElementById("summary-teachers");

const questionList = document.getElementById("question-list");
const studentList = document.getElementById("student-list");
const teacherList = document.getElementById("teacher-list");
const resultList = document.getElementById("result-list");

const assessmentStudent = document.getElementById("assessment-student");
const assessmentContainer = document.getElementById("assessment-container");

const tabs = document.querySelectorAll(".tab");
const panels = document.querySelectorAll(".tab-panel");

document.getElementById("question-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(event.target);
  const options = [
    formData.get("optionA"),
    formData.get("optionB"),
    formData.get("optionC"),
    formData.get("optionD"),
  ];
  state.questions.push({
    id: crypto.randomUUID(),
    statement: formData.get("statement"),
    options,
    correct: formData.get("correct"),
    area: formData.get("area") || "General",
  });
  event.target.reset();
  persist();
  render();
});

document.getElementById("student-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(event.target);
  state.students.push({
    id: crypto.randomUUID(),
    name: formData.get("name"),
    group: formData.get("group") || "Sin grupo",
    email: formData.get("email") || "Sin correo",
  });
  event.target.reset();
  persist();
  render();
});

document.getElementById("teacher-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(event.target);
  state.teachers.push({
    id: crypto.randomUUID(),
    name: formData.get("name"),
    area: formData.get("area") || "Sin área",
    email: formData.get("email") || "Sin correo",
  });
  event.target.reset();
  persist();
  render();
});

document.getElementById("import-questions").addEventListener("click", () => {
  const payload = document.getElementById("question-import").value;
  const imported = parseImport(payload);
  if (!imported) return;
  imported.forEach((item) => {
    if (!item.statement || !Array.isArray(item.options)) return;
    state.questions.push({
      id: crypto.randomUUID(),
      statement: item.statement,
      options: item.options,
      correct: item.correct || "A",
      area: item.area || "General",
    });
  });
  document.getElementById("question-import").value = "";
  persist();
  render();
});

document.getElementById("import-students").addEventListener("click", () => {
  const payload = document.getElementById("student-import").value;
  const imported = parseImport(payload);
  if (!imported) return;
  imported.forEach((item) => {
    if (!item.name) return;
    state.students.push({
      id: crypto.randomUUID(),
      name: item.name,
      group: item.group || "Sin grupo",
      email: item.email || "Sin correo",
    });
  });
  document.getElementById("student-import").value = "";
  persist();
  render();
});

document.getElementById("import-teachers").addEventListener("click", () => {
  const payload = document.getElementById("teacher-import").value;
  const imported = parseImport(payload);
  if (!imported) return;
  imported.forEach((item) => {
    if (!item.name) return;
    state.teachers.push({
      id: crypto.randomUUID(),
      name: item.name,
      area: item.area || "Sin área",
      email: item.email || "Sin correo",
    });
  });
  document.getElementById("teacher-import").value = "";
  persist();
  render();
});

document.getElementById("start-assessment").addEventListener("click", () => {
  assessmentContainer.innerHTML = "";
  if (!state.questions.length) {
    assessmentContainer.textContent = "Agrega preguntas para iniciar la evaluación.";
    return;
  }

  const selectedStudent = assessmentStudent.value;
  if (!selectedStudent) {
    assessmentContainer.textContent = "Selecciona un estudiante.";
    return;
  }

  const form = document.createElement("form");
  form.className = "assessment-form";

  state.questions.forEach((question, index) => {
    const card = document.createElement("div");
    card.className = "question-card";

    const title = document.createElement("h3");
    title.textContent = `${index + 1}. ${question.statement}`;
    card.appendChild(title);

    question.options.forEach((option, optIndex) => {
      const optionWrapper = document.createElement("label");
      optionWrapper.className = "answer-option";

      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = `question-${question.id}`;
      radio.value = String.fromCharCode(65 + optIndex);

      const text = document.createElement("span");
      text.textContent = `${String.fromCharCode(65 + optIndex)}. ${option}`;

      optionWrapper.appendChild(radio);
      optionWrapper.appendChild(text);
      card.appendChild(optionWrapper);
    });

    form.appendChild(card);
  });

  const submitButton = document.createElement("button");
  submitButton.type = "submit";
  submitButton.textContent = "Finalizar evaluación";
  form.appendChild(submitButton);

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const answers = new FormData(form);
    let score = 0;

    state.questions.forEach((question) => {
      const answer = answers.get(`question-${question.id}`);
      if (answer === question.correct) score += 1;
    });

    const student = state.students.find((item) => item.id === selectedStudent);
    results.unshift({
      id: crypto.randomUUID(),
      student: student ? student.name : "Sin estudiante",
      date: new Date().toLocaleString("es-CO"),
      score,
      total: state.questions.length,
    });
    persistResults();
    render();

    assessmentContainer.innerHTML =
      "La evaluación fue registrada en el historial local.";
  });

  assessmentContainer.appendChild(form);
});

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    tabs.forEach((button) => button.classList.remove("active"));
    panels.forEach((panel) => panel.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(tab.dataset.tab).classList.add("active");
  });
});

function parseImport(payload) {
  if (!payload.trim()) return null;
  try {
    const parsed = JSON.parse(payload);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    alert("El JSON no es válido. Verifica el formato.");
    return null;
  }
}

function render() {
  summaryQuestions.textContent = state.questions.length;
  summaryStudents.textContent = state.students.length;
  summaryTeachers.textContent = state.teachers.length;

  renderQuestions();
  renderStudents();
  renderTeachers();
  renderAssessmentStudents();
  renderResults();
}

function renderQuestions() {
  questionList.innerHTML = "";
  if (!state.questions.length) {
    questionList.innerHTML = "<li class=\"help\">Aún no hay preguntas.</li>";
    return;
  }

  state.questions.forEach((question) => {
    const item = document.createElement("li");
    item.className = "card-item";

    const header = document.createElement("header");
    const title = document.createElement("h3");
    title.textContent = question.statement;
    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = question.area;
    header.appendChild(title);
    header.appendChild(badge);

    const options = document.createElement("ul");
    options.className = "help";
    options.innerHTML = question.options
      .map(
        (option, index) =>
          `${String.fromCharCode(65 + index)}. ${option}`
      )
      .join("<br>");

    const correct = document.createElement("p");
    correct.className = "help";
    correct.textContent = `Respuesta correcta: ${question.correct}`;

    const deleteButton = document.createElement("button");
    deleteButton.className = "secondary";
    deleteButton.textContent = "Eliminar";
    deleteButton.addEventListener("click", () => {
      state.questions = state.questions.filter((item) => item.id !== question.id);
      persist();
      render();
    });

    item.appendChild(header);
    item.appendChild(options);
    item.appendChild(correct);
    item.appendChild(deleteButton);
    questionList.appendChild(item);
  });
}

function renderStudents() {
  studentList.innerHTML = "";
  if (!state.students.length) {
    studentList.innerHTML = "<li class=\"help\">Aún no hay estudiantes.</li>";
    return;
  }

  state.students.forEach((student) => {
    const item = document.createElement("li");
    item.className = "card-item";

    const header = document.createElement("header");
    const title = document.createElement("h3");
    title.textContent = student.name;
    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = student.group;
    header.appendChild(title);
    header.appendChild(badge);

    const email = document.createElement("p");
    email.className = "help";
    email.textContent = student.email;

    const deleteButton = document.createElement("button");
    deleteButton.className = "secondary";
    deleteButton.textContent = "Eliminar";
    deleteButton.addEventListener("click", () => {
      state.students = state.students.filter((item) => item.id !== student.id);
      persist();
      render();
    });

    item.appendChild(header);
    item.appendChild(email);
    item.appendChild(deleteButton);
    studentList.appendChild(item);
  });
}

function renderTeachers() {
  teacherList.innerHTML = "";
  if (!state.teachers.length) {
    teacherList.innerHTML = "<li class=\"help\">Aún no hay docentes.</li>";
    return;
  }

  state.teachers.forEach((teacher) => {
    const item = document.createElement("li");
    item.className = "card-item";

    const header = document.createElement("header");
    const title = document.createElement("h3");
    title.textContent = teacher.name;
    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = teacher.area;
    header.appendChild(title);
    header.appendChild(badge);

    const email = document.createElement("p");
    email.className = "help";
    email.textContent = teacher.email;

    const deleteButton = document.createElement("button");
    deleteButton.className = "secondary";
    deleteButton.textContent = "Eliminar";
    deleteButton.addEventListener("click", () => {
      state.teachers = state.teachers.filter((item) => item.id !== teacher.id);
      persist();
      render();
    });

    item.appendChild(header);
    item.appendChild(email);
    item.appendChild(deleteButton);
    teacherList.appendChild(item);
  });
}

function renderAssessmentStudents() {
  assessmentStudent.innerHTML = "";
  const emptyOption = document.createElement("option");
  emptyOption.value = "";
  emptyOption.textContent = "Selecciona un estudiante";
  assessmentStudent.appendChild(emptyOption);

  state.students.forEach((student) => {
    const option = document.createElement("option");
    option.value = student.id;
    option.textContent = student.name;
    assessmentStudent.appendChild(option);
  });
}

function renderResults() {
  resultList.innerHTML = "";
  if (!results.length) {
    resultList.innerHTML = "<li class=\"help\">Sin resultados aún.</li>";
    return;
  }

  results.forEach((result) => {
    const item = document.createElement("li");
    item.className = "card-item";

    const header = document.createElement("header");
    const title = document.createElement("h3");
    title.textContent = result.student;
    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = `${result.score}/${result.total}`;
    header.appendChild(title);
    header.appendChild(badge);

    const date = document.createElement("p");
    date.className = "help";
    date.textContent = result.date;

    item.appendChild(header);
    item.appendChild(date);
    resultList.appendChild(item);
  });
}

function loadState() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return structuredClone(defaultState);
  try {
    return { ...structuredClone(defaultState), ...JSON.parse(stored) };
  } catch (error) {
    return structuredClone(defaultState);
  }
}

function loadResults() {
  const stored = localStorage.getItem(RESULT_KEY);
  if (!stored) return [];
  try {
    return JSON.parse(stored);
  } catch (error) {
    return [];
  }
}

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function persistResults() {
  localStorage.setItem(RESULT_KEY, JSON.stringify(results));
}

render();
