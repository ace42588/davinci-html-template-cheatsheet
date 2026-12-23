// Triple braces, no quotes: skjson output is already a JavaScript literal.
const people = {{{skjson people}}};

const list = document.getElementById('list');
people.forEach(({ name }) => {
  const li = document.createElement('li');
  li.textContent = name;            // textContent, not innerHTML
  list.appendChild(li);
});

// Per-row data comes from the escaped data attribute.
document.querySelectorAll('.person').forEach((button) => {
  button.addEventListener('click', () => {
    const person = JSON.parse(button.dataset.person);
    document.getElementById('details').textContent = person.name + ': ' + person.note;
  });
});
