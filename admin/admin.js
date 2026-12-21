// admin.js - client-side checks for the admin forms
// (the PHP pages check everything again, because JavaScript can be switched off)

// 1) Bootstrap validation style: forms with class "needs-validation"
document.querySelectorAll('form.needs-validation').forEach((form) => {
    form.addEventListener('submit', (event) => {
        if (!form.checkValidity()) {
            event.preventDefault();
            event.stopPropagation();
        }
        form.classList.add('was-validated');   // shows the red/green messages
    });
});

// 2) Ask before deleting: forms with a data-confirm attribute
document.querySelectorAll('form[data-confirm]').forEach((form) => {
    form.addEventListener('submit', (event) => {
        if (!confirm(form.dataset.confirm)) {
            event.preventDefault();
        }
    });
});

// 3) Question form: "the right clue" is needed only when the suspect is lying.
// When the switch is off (he tells the truth) the list is switched off too.
const questionForm = document.querySelector('#question-form');
if (questionForm) {
    const isLie = questionForm.querySelector('#is_lie');
    const correctClue = questionForm.querySelector('#correct_clue_id');

    const update = () => {
        correctClue.disabled = !isLie.checked;
        correctClue.required = isLie.checked;
    };

    isLie.addEventListener('change', update);
    update();
}
