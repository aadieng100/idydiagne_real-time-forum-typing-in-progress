// Sélectionne l'élément avec la classe 'alert'
let alertElement = document.querySelector('.alert');

// Ajoute les classes nécessaires pour afficher l'alerte
// alertElement.classList.add("show");
// alertElement.classList.remove("hide");
// alertElement.classList.add("showAlert");

// Ferme l'alerte après 5 secondes
setTimeout(function() {
    alertElement.classList.remove("show");
    alertElement.classList.add("hide");
}, 10000);


const closeBtn = document.getElementById("close-btn");

closeBtn.addEventListener('click', function() {
    // Sélectionne l'élément avec la classe 'alert'
    let alertElement = document.querySelector('.alert');
    console.log("first")

    // Retire les classes nécessaires pour masquer l'alerte
    alertElement.classList.remove("show");
    alertElement.classList.add("hide");
});