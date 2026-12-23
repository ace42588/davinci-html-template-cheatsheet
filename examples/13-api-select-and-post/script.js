const start = () => {
  const confirm = document.getElementById('confirm');
  if (!confirm) return; // no items to choose from

  confirm.addEventListener('click', () => {
    const ids = [...document.querySelectorAll('.choice:checked')].map((box) => box.dataset.id);

    document.getElementById('noneSelected').hidden = ids.length > 0;
    if (!ids.length) return;

    document.getElementById('selection').value = JSON.stringify(ids);
    document.getElementById('dvSubmit').click();
  });
};

document.readyState === 'loading'
  ? document.addEventListener('DOMContentLoaded', start)
  : start();
