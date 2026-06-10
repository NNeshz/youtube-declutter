// Botón "Mostrar YouTube de todos modos": pide a background apagar el bloqueo y,
// solo cuando confirma que la regla ya no está, vuelve a YouTube (evita el bucle).
document.getElementById("show").addEventListener("click", () => {
  chrome.runtime.sendMessage("unblock", () => {
    location.replace("https://www.youtube.com/");
  });
});
