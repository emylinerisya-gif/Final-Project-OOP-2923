class CountryExplorer {
    constructor() {
        this.countryInput = document.getElementById('explore-search');
        this.searchBtn = document.getElementById('search-button');
        this.clearBtn = document.getElementById('clear-button');
        this.suggestions = document.getElementById('suggestions');
        this.results = document.getElementById('results');
        this.destinationsGrid = document.getElementById('destinations-grid');
        this.pills = document.querySelectorAll('.pill');
        this.sortSelect = document.getElementById('sort-select');
        
        this.popularCountries = [
            'France', 'Japan', 'Italy', 'United States', 'Spain', 
            'Thailand', 'Australia', 'Brazil', 'Greece', 'Canada',
            'Germany', 'United Kingdom'
        ];
        
        this.allCountries = []; // Store all loaded countries
        this.currentFilter = 'All';
        this.currentSort = 'name';
        
        this.initEventListeners();
        this.setupTypeAhead();
        this.loadPopularCountries();
    }

    initEventListeners() {
        this.searchBtn.addEventListener('click', () => this.searchCountry());
        this.clearBtn.addEventListener('click', () => this.clearSearch());
        
        this.countryInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.searchCountry();
        });

        // Filter pills implementation
        this.pills.forEach(pill => {
            pill.addEventListener('click', () => {
                this.pills.forEach(p => p.classList.remove('is-active'));
                pill.classList.add('is-active');
                this.currentFilter = pill.dataset.cat;
                this.filterAndSortCountries();
            });
        });

        // Sort functionality implementation
        this.sortSelect.addEventListener('change', () => {
            this.currentSort = this.sortSelect.value;
            this.filterAndSortCountries();
        });
    }

    // Add this method to filter and sort countries
    filterAndSortCountries() {
        if (this.allCountries.length === 0) return;

        let filteredCountries = [...this.allCountries];

        // Apply region filter
        if (this.currentFilter !== 'All') {
            filteredCountries = filteredCountries.filter(country => 
                country.region === this.currentFilter
            );
        }

        // Apply sorting
        filteredCountries.sort((a, b) => {
            switch (this.currentSort) {
                case 'name':
                    return a.name.common.localeCompare(b.name.common);
                case 'pop':
                    return b.population - a.population;
                case 'area':
                    return (b.area || 0) - (a.area || 0);
                default:
                    return 0;
            }
        });

        this.displayFilteredCountries(filteredCountries);
    }

    // Add this method to display filtered countries
    displayFilteredCountries(countries) {
        const countriesHTML = countries.map(country => this.createCountryCard(country)).join('');
        this.destinationsGrid.innerHTML = countriesHTML;
    }

    // Update loadPopularCountries to store all countries and enable filtering
    // THIS API CALLS FETCH POPULAR COUNTRIES
    async loadPopularCountries() {
        try {
            const countriesData = await Promise.all(
                this.popularCountries.map(async (countryName) => {
                    try {
                        const response = await fetch(`https://restcountries.com/v3.1/name/${countryName}?fullText=true`);
                        const countries = await response.json();
                        return countries[0];
                    } catch (error) {
                        return null;
                    }
                })
            );

            // Filter out any failed requests and store all countries
            this.allCountries = countriesData.filter(country => country !== null);
            
            // Display initial countries
            this.filterAndSortCountries();
            
        } catch (error) {
            this.destinationsGrid.innerHTML = '<p>Error loading destinations.</p>';
        }
    }

    // Update createCountryCard to include data attributes for filtering
    createCountryCard(country) {
        const { name, flags, population, region, capital, area } = country;
        const populationInMillions = (population / 1000000).toFixed(1);
        const areaInThousandKm = area ? (area / 1000).toFixed(0) : 'N/A';

        return `
            <div class="dest-card" data-region="${region}">
                <div class="dest-image">
                    <img src="${flags.png}" alt="${name.common} flag">
                </div>
                <div class="dest-content">
                    <h3>${name.common}</h3>
                    <p class="dest-region">${region}</p>
                    <div class="dest-details">
                        <span class="dest-population">👥 ${populationInMillions}M</span>
                        <span class="dest-area">📏 ${areaInThousandKm}K km²</span>
                    </div>
                    <p class="dest-capital">🏛️ ${capital ? capital[0] : 'N/A'}</p>
                    <button class="dest-button" onclick="countryExplorer.searchCountryByName('${name.common}')">
                        Explore Details
                    </button>
                </div>
            </div>
        `;
    }

    // Rest of your existing methods remain the same...
    setupTypeAhead() {
        let timeout;
        this.countryInput.addEventListener('input', (e) => {
            clearTimeout(timeout);
            const query = e.target.value.trim();
            if (query.length < 2) {
                this.hideSuggestions();
                return;
            }
            timeout = setTimeout(() => this.fetchSuggestions(query), 300);
        });

        document.addEventListener('click', (e) => {
            if (!e.target.closest('.search-wrap')) {
                this.hideSuggestions();
            }
        });
    }

    // API CALLS FETCH COUNTRY SUGGESTION (SEARCH BAR)
    async fetchSuggestions(query) {
        try {
            const response = await fetch(`https://restcountries.com/v3.1/name/${query}`);
            const countries = await response.json();
            if (Array.isArray(countries)) {
                this.showSuggestions(countries.slice(0, 5));
            }
        } catch (error) {
            this.hideSuggestions();
        }
    }

    showSuggestions(countries) {
        this.suggestions.innerHTML = '';
        this.suggestions.style.display = 'block';
        
        countries.forEach(country => {
            const item = document.createElement('div');
            item.className = 'suggestion-item';
            item.textContent = country.name.common;
            item.addEventListener('click', () => {
                this.countryInput.value = country.name.common;
                this.hideSuggestions();
                this.searchCountry();
            });
            this.suggestions.appendChild(item);
        });
    }

    hideSuggestions() {
        this.suggestions.style.display = 'none';
    }

    // API CALLS SEARCH SPECIFIC COUNTRY
    async searchCountry() {
        const countryName = this.countryInput.value.trim();
        
        if (!countryName) {
            this.showError('Please enter a country name');
            return;
        }

        this.hideResults();

        try {
            const response = await fetch(`https://restcountries.com/v3.1/name/${countryName}?fullText=true`);
            
            if (!response.ok) throw new Error('Country not found');

            const countries = await response.json();
            
            if (!countries || countries.status === 404) {
                throw new Error('Country not found');
            }

            this.displayCountryInfo(countries[0]);
            
        } catch (error) {
            this.showError('Country not found. Please check spelling.');
        }
    }

    showError(message) {
        const existingError = document.querySelector('.error-message');
        if (existingError) existingError.remove();

        const errorEl = document.createElement('div');
        errorEl.className = 'error-message';
        errorEl.textContent = message;
        
        const searchControls = document.getElementById('explore-controls');
        searchControls.parentNode.insertBefore(errorEl, searchControls.nextSibling);

        setTimeout(() => {
            if (errorEl.parentNode) errorEl.remove();
        }, 3000);
    }

    displayCountryInfo(country) {
        const { name, capital, region, subregion, population, area, languages, timezones, flags, coatOfArms, maps, continents } = country;

        const resultsHTML = `
            <section class="content-section country-results">
                <div class="country-header">
                    <h1>${name.common}</h1>
                    ${name.official ? `<p>${name.official}</p>` : ''}
                </div>

                <div class="info-grid">
                    <div class="info-card">
                        <h3>📍 Basic Information</h3>
                        <p><strong>Continent:</strong> ${continents?.[0] || 'No data'}</p>
                        <p><strong>Region:</strong> ${region}</p>
                        <p><strong>Subregion:</strong> ${subregion || 'No data'}</p>
                        <p><strong>Capital:</strong> ${capital?.[0] || 'No data'}</p>
                    </div>

                    <div class="info-card">
                        <h3>📊 Statistics</h3>
                        <p><strong>Population:</strong> ${population ? population.toLocaleString() : 'No data'}</p>
                        <p><strong>Area:</strong> ${area ? `${area.toLocaleString()} km²` : 'No data'}</p>
                        <p><strong>Time Zones:</strong> ${timezones ? timezones.join(', ') : 'No data'}</p>
                    </div>

                    <div class="info-card">
                        <h3>🗣️ Languages</h3>
                        <div class="languages">
                            ${languages ? Object.values(languages).map(lang => 
                                `<span>${lang}</span>`
                            ).join('') : '<span>No data</span>'}
                        </div>
                    </div>
                </div>

                <div class="images-section">
                    <div class="image-card">
                        <h4>National Flag</h4>
                        ${flags.png ? `<img src="${flags.png}" alt="Flag" class="flag">` : 'No flag'}
                    </div>
                    
                    <div class="image-card">
                        <h4>Coat of Arms</h4>
                        ${coatOfArms?.png ? `<img src="${coatOfArms.png}" alt="Coat of Arms">` : 'No coat of arms'}
                    </div>
                </div>

                ${maps?.googleMaps ? `
                    <div class="map-link">
                        <a href="${maps.googleMaps}" target="_blank">📍 View on Google Maps</a>
                    </div>
                ` : ''}
            </section>
        `;

        this.results.innerHTML = resultsHTML;
        this.showResults();
        this.results.scrollIntoView({ behavior: 'smooth' });
    }

    searchCountryByName(countryName) {
        this.countryInput.value = countryName;
        this.searchCountry();
    }

    clearSearch() {
        this.countryInput.value = '';
        this.hideSuggestions();
        this.hideResults();
    }

    showResults() {
        this.results.classList.remove('hidden');
    }

    hideResults() {
        this.results.classList.add('hidden');
    }
}

let countryExplorer;
document.addEventListener('DOMContentLoaded', () => {
    countryExplorer = new CountryExplorer();
});