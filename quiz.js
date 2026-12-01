function bindCourseQuiz(form) {
  form.addEventListener('submit', event => {
    event.preventDefault();
    const questions = Array.from(form.querySelectorAll('fieldset'));
    const firstEmpty = questions.find(q => !q.querySelector('input:checked'));
    if (firstEmpty) {
      form.querySelector('output').textContent = 'Выбери ответ на каждый вопрос.';
      firstEmpty.querySelector('input').focus();
      return;
    }
    let correct = 0;
    for (const question of questions) {
      let matches = true;
      for (const input of question.querySelectorAll('input')) {
        const right = input.dataset.right === '1';
        if (input.checked !== right) matches = false;
        input.parentElement.classList.toggle('right', right);
        input.parentElement.classList.toggle('wrong', !right && input.checked);
        let feedback = input.parentElement.querySelector('small');
        if (!feedback) { feedback = document.createElement('small'); input.parentElement.append(feedback); }
        feedback.textContent = right ? 'Верный ответ' : input.checked ? 'Ошибка' : '';
      }
      if (matches) correct++;
    }
    form.querySelector('output').textContent = 'Правильных ответов: ' + correct + ' из ' + questions.length;
  });
  form.addEventListener('change', () => {
    form.querySelector('output').textContent = '';
    for (const feedback of form.querySelectorAll('label small')) feedback.remove();
    for (const label of form.querySelectorAll('.right,.wrong')) label.classList.remove('right','wrong');
  });
}
const courseQuiz = document.querySelector('form');
if (courseQuiz) bindCourseQuiz(courseQuiz);
