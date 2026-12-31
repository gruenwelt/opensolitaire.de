const choices = document.querySelector('.choices');
const buttons = [...choices.querySelectorAll('button')];
function showView(selected) {
  for (const button of buttons) {
    const active = selected === button;
    button.setAttribute('aria-pressed', String(active));
    document.getElementById(button.getAttribute('aria-controls')).hidden = !active;
  }
}
buttons.forEach(button => button.addEventListener('click', () => showView(button)));
showView(buttons[0]);
choices.hidden = false;
