// Gedeeld menu + voettekst voor alle pagina's (zoals menu.js op de Griekenland-site).
// Pas hier je naam of de links aan en het staat meteen overal juist.
// Elke pagina zet op <body>:
//   data-root="" of "../"   -> hoe ver de hoofdmap is
//   data-page="projecten" of "over-mij"  -> welke menuknop actief is

(function () {
  const NAAM = "Médaar Holvoet";     // <- je naam, wordt overal gebruikt
  const body = document.body;
  const root = body.dataset.root || "";
  const page = body.dataset.page || "";

  const header = `
    <header class="site-header">
      <div class="wrap">
        <a class="brand" href="${root}index.html">${NAAM} <span>/ portfolio</span></a>
        <nav class="site-nav">
          <a href="${root}index.html" class="${page === "projecten" ? "active" : ""}">Projecten</a>
          <a href="${root}over-mij.html" class="${page === "over-mij" ? "active" : ""}">Over mij</a>
        </nav>
      </div>
    </header>`;

  const footer = `
    <footer class="site-footer">
      <div class="wrap">
        <span>Portfolio LLL&amp;O &middot; Landmeten</span>
        <span>&copy; ${new Date().getFullYear()} ${NAAM}</span>
      </div>
    </footer>`;

  body.insertAdjacentHTML("afterbegin", header);
  body.insertAdjacentHTML("beforeend", footer);
})();
