// Add `result` to the node's Output Fields List so later nodes can read it.
const start = () => {
  const data = {
    language: navigator.language,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
  };
  document.getElementById('result').value = JSON.stringify(data);
  document.getElementById('dvSubmit').click();
};

document.readyState === 'loading'
  ? document.addEventListener('DOMContentLoaded', start)
  : start();
