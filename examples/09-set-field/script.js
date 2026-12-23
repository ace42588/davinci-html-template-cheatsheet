// Setting `el.value` alone leaves React unaware of the change.
function setField(el, value) {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, value);
  const type = el.tagName === 'SELECT' ? 'change' : 'input';
  el.dispatchEvent(new Event(type, { bubbles: true }));
}

document.querySelectorAll('.pick').forEach((button) => {
  button.addEventListener('click', () => {
    setField(document.getElementById('plan'), button.dataset.plan);
  });
});
