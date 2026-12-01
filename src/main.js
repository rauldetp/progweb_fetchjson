import { getNode, getNodes, cloneTemplate, forEach, on } from './utils/dom.js';
import { loadJson, loadJsonUrls } from './utils/fetch.js';

// URL de la liste des films.
// Si swapi.dev est lent ou indisponible, utiliser le miroir : 'https://chabloz.eu/sw/films'
const FILMS_URL = 'https://swapi.dev/api/films/';

// Pour chaque film, on garde les URLs de ses planètes.
// La clé est l'identifiant du film (son numéro d'épisode), par exemple : { 4: ['https://...', ...] }
const planetsByMovie = {};


// ---------------------------------------------------------------------------
// Loader (retour visuel pendant les chargements)
// ---------------------------------------------------------------------------

// Nombre de chargements en cours. Le loader n'est masqué que quand il retombe à 0,
// car plusieurs chargements peuvent avoir lieu en même temps.
let loadingCount = 0;

function startLoading() {
  loadingCount = loadingCount + 1;
  getNode('#fetch-loader').hidden = false;
}

function endLoading() {
  loadingCount = loadingCount - 1;
  if (loadingCount === 0) getNode('#fetch-loader').hidden = true;
}


// ---------------------------------------------------------------------------
// SW movies
// ---------------------------------------------------------------------------

// Trie les films dans l'ordre des épisodes (1, 2, 3...).
function compareEpisodes(film1, film2) {
  return film1.episode_id - film2.episode_id;
}

// Fabrique le DOM d'un film à partir du template #movie-template.
function makeMovieDom(film) {
  const movie = cloneTemplate('#movie-template');
  movie.dataset.movieId = film.episode_id;                       // attribut data-movie-id
  getNode('.movie-episode', movie).textContent = film.episode_id;
  getNode('.movie-name', movie).textContent = film.title;
  return movie;
}

async function loadMovies() {
  startLoading();
  const data = await loadJson(FILMS_URL);              // 1. charger la liste des films
  const films = data.results;                          // 2. ne garder que results
  const filmsSorted = films.toSorted(compareEpisodes); // 3. trier par épisode

  const nodes = [];
  for (const film of filmsSorted) {
    planetsByMovie[film.episode_id] = film.planets;    // 4. garder les URLs des planètes
    nodes.push(makeMovieDom(film));                    //    et fabriquer le DOM du film
  }
  getNode('#movies').replaceChildren(...nodes);        // 5. injecter dans #movies
  endLoading();

  // Les boutons .btn-planets n'existent qu'à partir de maintenant :
  // on leur ajoute donc l'écouteur après l'injection.
  on('.btn-planets', 'click', showPlanets);
}


// ---------------------------------------------------------------------------
// SW planets
// ---------------------------------------------------------------------------

// Trie les planètes par ordre alphabétique des noms.
function compareNames(planet1, planet2) {
  return planet1.name.localeCompare(planet2.name);
}

// Fabrique le DOM d'une planète à partir du template #planet-template.
function makePlanetDom(planet) {
  const item = cloneTemplate('#planet-template');
  getNode('.planet-name', item).textContent = planet.name;
  getNode('.planet-climate', item).textContent = planet.climate;
  getNode('.planet-diameter', item).textContent = planet.diameter;
  return item;
}

async function showPlanets(button) {
  // On retrouve l'identifiant du film, puis sa liste .planets grâce à cet identifiant.
  const movieId = button.closest('.movie').dataset.movieId;
  const list = getNode(`[data-movie-id="${movieId}"] .planets`);

  // Planètes déjà chargées : on les affiche ou on les cache (toggle), sans recharger.
  if (list.children.length > 0) {
    list.hidden = !list.hidden;
    return;
  }

  button.disabled = true;                                     // 1. désactiver le bouton
  startLoading();
  const planets = await loadJsonUrls(planetsByMovie[movieId]); // 2. charger toutes les planètes
  const planetsSorted = planets.toSorted(compareNames);       // 3. trier par nom

  const nodes = [];
  for (const planet of planetsSorted) {
    nodes.push(makePlanetDom(planet));                        // 4. fabriquer le DOM
  }
  list.replaceChildren(...nodes);                             // 5. injecter dans .planets du film
  endLoading();
  button.disabled = false;                                    // 6. réactiver le bouton
}


// ---------------------------------------------------------------------------
// Thème (repris du TP précédent, avec le localStorage)
// ---------------------------------------------------------------------------

function switchTheme() {
  const theme = getNode('body').dataset.theme;
  const themeNew = theme === 'light' ? 'dark' : 'light';
  getNode('body').dataset.theme = themeNew;
  localStorage.setItem('theme', themeNew);
}

function loadDefaultTheme() {
  if (localStorage.getItem('theme')) {
    getNode('body').dataset.theme = localStorage.getItem('theme');
    return;
  }
  const themeOs = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  localStorage.setItem('theme', themeOs);
  getNode('body').dataset.theme = themeOs;
}


// ---------------------------------------------------------------------------
// Démarrage
// ---------------------------------------------------------------------------

on('#theme-toggle', 'click', switchTheme);
loadDefaultTheme();
loadMovies();
