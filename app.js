// Gurgaon Real Estate Dashboard Logic

// Global state
let dbData = null;
let filteredProperties = [];
let currentPage = 1;
const itemsPerPage = 12;

// DOM elements
const kpiTotalProperties = document.getElementById('kpi-total-properties');
const kpiAvgPrice = document.getElementById('kpi-avg-price');
const kpiAvgPriceSub = document.getElementById('kpi-avg-price-sub');
const kpiAvgRate = document.getElementById('kpi-avg-rate');
const kpiAvgArea = document.getElementById('kpi-avg-area');
const pillCount = document.getElementById('pill-count');

// Spotlight elements
const spotlightTitle = document.getElementById('spotlight-title');
const spotlightLocality = document.getElementById('spotlight-locality');
const spotlightArea = document.getElementById('spotlight-area');
const spotlightRate = document.getElementById('spotlight-rate');
const spotlightRera = document.getElementById('spotlight-rera');
const spotlightPrice = document.getElementById('spotlight-price');

// Filter inputs
const searchInput = document.getElementById('search-input');
const flatTypeFilter = document.getElementById('flat-type-filter');
const statusFilter = document.getElementById('status-filter');
const bhkOptionsContainer = document.getElementById('bhk-options-container');
const priceSlider = document.getElementById('price-slider');
const priceVal = document.getElementById('price-val');
const areaSlider = document.getElementById('area-slider');
const areaVal = document.getElementById('area-val');
const resetFiltersBtn = document.getElementById('reset-filters');
const sortSelect = document.getElementById('sort-select');

// Explorer grid & pagination
const propertiesGridContainer = document.getElementById('properties-grid-container');
const explorerCount = document.getElementById('explorer-count');
const prevPageBtn = document.getElementById('prev-page-btn');
const nextPageBtn = document.getElementById('next-page-btn');
const pageIndicator = document.getElementById('page-indicator');

// Chart instances
let localityPriceChart = null;
let flatTypeDistChart = null;
let builderPriceChart = null;
let areaPriceScatterChart = null;

// Helper: Format price in Indian numbering system (Crores/Lakhs)
function formatCurrency(value) {
    if (value >= 10000000) {
        return '₹' + (value / 10000000).toFixed(2) + ' Cr';
    } else if (value >= 100000) {
        return '₹' + (value / 100000).toFixed(2) + ' Lk';
    }
    return '₹' + Math.round(value).toLocaleString('en-IN');
}

// Helper: Format area in Sq Ft
function formatArea(val) {
    return Math.round(val).toLocaleString('en-IN') + ' Sq Ft';
}

// Fetch and initialize data
document.addEventListener('DOMContentLoaded', () => {
    fetch('dashboard_data.json')
        .then(response => {
            if (!response.ok) {
                throw new Error('Failed to load JSON data');
            }
            return response.json();
        })
        .then(data => {
            dbData = data;
            filteredProperties = [...data.properties];
            
            initKPIs(data.stats);
            initFilters(data.properties);
            initCharts(data.charts);
            
            updateExplorer();
            
            // Set up event listeners
            setupEventListeners();
        })
        .catch(err => {
            console.error('Error loading Gurgaon Real Estate dashboard data:', err);
            propertiesGridContainer.innerHTML = `
                <div class="glass" style="grid-column: 1/-1; padding: 40px; text-align: center; border-color: rgba(239, 68, 68, 0.3);">
                    <h3 style="color: #ef4444; margin-bottom: 10px;">Error Loading Data</h3>
                    <p style="color: var(--text-secondary);">Ensure you have generated the dashboard_data.json file by running main.py, and start server.py locally.</p>
                </div>
            `;
        });
});

// Populate KPIs and spotlight
function initKPIs(stats) {
    kpiTotalProperties.textContent = stats.total_properties.toLocaleString('en-IN');
    kpiAvgPrice.textContent = formatCurrency(stats.avg_price);
    kpiAvgPriceSub.textContent = `Average across all types`;
    kpiAvgRate.textContent = '₹' + Math.round(stats.avg_rate).toLocaleString('en-IN') + ' / Sq Ft';
    kpiAvgArea.textContent = formatArea(stats.avg_area);
    pillCount.textContent = stats.total_properties.toLocaleString('en-IN') + ' Properties';
    
    // Spotlight (Costliest Property)
    const costliest = stats.costliest_property;
    spotlightTitle.textContent = costliest.property_type;
    spotlightLocality.textContent = costliest.locality;
    spotlightArea.textContent = formatArea(costliest.area);
    spotlightRate.textContent = '₹' + costliest.rate_per_sqft.toLocaleString('en-IN') + ' / Sq Ft';
    spotlightPrice.textContent = formatCurrency(costliest.price);
    spotlightRera.textContent = costliest.rera_approval;
    
    if (costliest.rera_approval.toLowerCase().includes('not approved')) {
        spotlightRera.className = 'status-tag';
        spotlightRera.style.background = 'rgba(239, 68, 68, 0.15)';
        spotlightRera.style.color = '#f87171';
        spotlightRera.style.borderColor = 'rgba(239, 68, 68, 0.25)';
    } else {
        spotlightRera.className = 'status-tag';
        spotlightRera.style.background = 'rgba(16, 185, 129, 0.15)';
        spotlightRera.style.color = '#34d399';
        spotlightRera.style.borderColor = 'rgba(16, 185, 129, 0.25)';
    }
}

// Populate filters dynamically based on dataset
function initFilters(properties) {
    const flatTypes = new Set();
    const statuses = new Set();
    const bhks = new Set();
    let maxPrice = 0;
    let maxArea = 0;
    
    properties.forEach(p => {
        if (p.t) flatTypes.add(p.t);
        if (p.s) statuses.add(p.s);
        if (p.bhk !== undefined) bhks.add(p.bhk);
        if (p.p > maxPrice) maxPrice = p.p;
        if (p.a > maxArea) maxArea = p.a;
    });
    
    // Flat Type Dropdown
    Array.from(flatTypes).sort().forEach(type => {
        const option = document.createElement('option');
        option.value = type;
        option.textContent = type;
        flatTypeFilter.appendChild(option);
    });
    
    // Status Dropdown
    Array.from(statuses).sort().forEach(status => {
        if(status.trim() !== "") {
            const option = document.createElement('option');
            option.value = status;
            option.textContent = status;
            statusFilter.appendChild(option);
        }
    });
    
    // BHK Checkboxes
    const sortedBHKs = Array.from(bhks).sort((a,b) => a - b);
    sortedBHKs.forEach(bhk => {
        // filter out invalid bhk
        if (bhk > 0 && bhk <= 10) {
            const pill = document.createElement('div');
            pill.className = 'bhk-pill';
            pill.innerHTML = `
                <input type="checkbox" id="bhk-${bhk}" class="bhk-checkbox" value="${bhk}">
                <label for="bhk-${bhk}" class="bhk-label">${Math.round(bhk)} BHK</label>
            `;
            bhkOptionsContainer.appendChild(pill);
        }
    });
    
    // Configure Sliders (Set high ranges based on reasonable 98th percentiles)
    // We cap maximum sliding limits to prevent outliers (like 122Cr or 950k sq ft plots) from squeezing the slider resolution
    priceSlider.min = 100000;
    priceSlider.max = 150000000; // 15 Crore
    priceSlider.value = 150000000;
    priceVal.textContent = '₹15+ Cr';
    
    areaSlider.min = 100;
    areaSlider.max = 8000; // 8,000 Sq Ft
    areaSlider.value = 8000;
    areaVal.textContent = '8,000+ Sq Ft';
}

// Chart.js default styling overrides
Chart.defaults.color = '#94a3b8';
Chart.defaults.font.family = "'Plus Jakarta Sans', sans-serif";

// Initialize Chart visualizations
function initCharts(chartData) {
    // 1. Locality Average Price Chart
    const ctxLocality = document.getElementById('localityPriceChart').getContext('2d');
    const labelsLocality = chartData.locality_price.map(item => item.locality);
    const pricesLocality = chartData.locality_price.map(item => item.price / 10000000); // convert to Crores
    
    localityPriceChart = new Chart(ctxLocality, {
        type: 'bar',
        data: {
            labels: labelsLocality,
            datasets: [{
                label: 'Average Price (Cr)',
                data: pricesLocality,
                backgroundColor: 'rgba(59, 130, 246, 0.45)',
                borderColor: '#3b82f6',
                borderWidth: 1.5,
                borderRadius: 6,
                hoverBackgroundColor: 'rgba(59, 130, 246, 0.7)'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(15, 23, 42, 0.85)',
                    titleColor: '#fff',
                    bodyColor: '#e2e8f0',
                    borderColor: 'rgba(255, 255, 255, 0.1)',
                    borderWidth: 1,
                    padding: 10,
                    callbacks: {
                        label: function(context) {
                            return ` Avg Price: ₹${context.raw.toFixed(2)} Cr`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { maxRotation: 45, minRotation: 45 }
                },
                y: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: {
                        callback: function(value) {
                            return '₹' + value + ' Cr';
                        }
                    }
                }
            }
        }
    });

    // 2. Flat Type Distribution Chart
    const ctxFlat = document.getElementById('flatTypeDistChart').getContext('2d');
    const labelsFlat = chartData.flat_type_dist.map(item => item.flat_type);
    const countsFlat = chartData.flat_type_dist.map(item => item.count);
    
    flatTypeDistChart = new Chart(ctxFlat, {
        type: 'doughnut',
        data: {
            labels: labelsFlat,
            datasets: [{
                data: countsFlat,
                backgroundColor: [
                    'rgba(59, 130, 246, 0.6)',
                    'rgba(16, 185, 129, 0.6)',
                    'rgba(139, 92, 246, 0.6)',
                    'rgba(245, 158, 11, 0.6)',
                    'rgba(236, 72, 153, 0.6)',
                    'rgba(20, 184, 166, 0.6)'
                ],
                borderColor: 'rgba(15, 23, 42, 0.8)',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right',
                    labels: { boxWidth: 12, padding: 12 }
                },
                tooltip: {
                    backgroundColor: 'rgba(15, 23, 42, 0.85)',
                    titleColor: '#fff',
                    bodyColor: '#e2e8f0',
                    borderColor: 'rgba(255, 255, 255, 0.1)',
                    borderWidth: 1,
                    padding: 10,
                    callbacks: {
                        label: function(context) {
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percent = ((context.raw / total) * 100).toFixed(1);
                            return ` ${context.label}: ${context.raw.toLocaleString('en-IN')} (${percent}%)`;
                        }
                    }
                }
            },
            cutout: '65%'
        }
    });

    // 3. Top Expensive Builders Chart
    const ctxBuilder = document.getElementById('builderPriceChart').getContext('2d');
    // limit to top 10
    const topBuilders = chartData.builder_price.slice(0, 10);
    const labelsBuilder = topBuilders.map(item => item.builder);
    const pricesBuilder = topBuilders.map(item => item.price / 10000000);
    
    builderPriceChart = new Chart(ctxBuilder, {
        type: 'bar',
        data: {
            labels: labelsBuilder,
            datasets: [{
                label: 'Average Price (Cr)',
                data: pricesBuilder,
                backgroundColor: 'rgba(139, 92, 246, 0.45)',
                borderColor: '#8b5cf6',
                borderWidth: 1.5,
                borderRadius: 6,
                hoverBackgroundColor: 'rgba(139, 92, 246, 0.7)'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(15, 23, 42, 0.85)',
                    titleColor: '#fff',
                    bodyColor: '#e2e8f0',
                    borderColor: 'rgba(255, 255, 255, 0.1)',
                    borderWidth: 1,
                    padding: 10,
                    callbacks: {
                        label: function(context) {
                            return ` Avg Project Price: ₹${context.raw.toFixed(2)} Cr`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { maxRotation: 45, minRotation: 45 }
                },
                y: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: {
                        callback: function(value) {
                            return '₹' + value + ' Cr';
                        }
                    }
                }
            }
        }
    });

    // 4. Area vs Price Scatter Chart
    const ctxScatter = document.getElementById('areaPriceScatterChart').getContext('2d');
    const scatterPoints = chartData.scatter.map(item => ({
        x: item.area,
        y: item.price / 10000000 // Crores
    }));
    
    areaPriceScatterChart = new Chart(ctxScatter, {
        type: 'scatter',
        data: {
            datasets: [{
                label: 'Property',
                data: scatterPoints,
                backgroundColor: 'rgba(16, 185, 129, 0.4)',
                borderColor: 'rgba(16, 185, 129, 0.8)',
                borderWidth: 1,
                pointRadius: 4,
                pointHoverRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(15, 23, 42, 0.85)',
                    titleColor: '#fff',
                    bodyColor: '#e2e8f0',
                    borderColor: 'rgba(255, 255, 255, 0.1)',
                    borderWidth: 1,
                    padding: 10,
                    callbacks: {
                        label: function(context) {
                            return `Area: ${context.parsed.x.toLocaleString()} SqFt, Price: ₹${context.parsed.y.toFixed(2)} Cr`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    type: 'linear',
                    position: 'bottom',
                    title: { display: true, text: 'Area (Sq Ft)', color: '#94a3b8' },
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    max: 12000 // cap limit visually to filter outliers
                },
                y: {
                    title: { display: true, text: 'Price (₹ Crores)', color: '#94a3b8' },
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    max: 45 // limit to 45 crores visually for better zoom
                }
            }
        }
    });
}

// Event Listeners Registration
function setupEventListeners() {
    // Inputs filter execution
    searchInput.addEventListener('input', () => { currentPage = 1; filterProperties(); });
    flatTypeFilter.addEventListener('change', () => { currentPage = 1; filterProperties(); });
    statusFilter.addEventListener('change', () => { currentPage = 1; filterProperties(); });
    sortSelect.addEventListener('change', () => { sortProperties(); renderProperties(); });
    
    // Sliders event mapping
    priceSlider.addEventListener('input', (e) => {
        const val = parseInt(e.target.value);
        if (val === parseInt(e.target.max)) {
            priceVal.textContent = '₹15+ Cr';
        } else {
            priceVal.textContent = formatCurrency(val);
        }
        currentPage = 1;
        filterProperties();
    });
    
    areaSlider.addEventListener('input', (e) => {
        const val = parseInt(e.target.value);
        if (val === parseInt(e.target.max)) {
            areaVal.textContent = '8,000+ Sq Ft';
        } else {
            areaVal.textContent = val.toLocaleString('en-IN') + ' Sq Ft';
        }
        currentPage = 1;
        filterProperties();
    });
    
    // Reset filters
    resetFiltersBtn.addEventListener('click', resetFilters);
    
    // Dynamic checkboxes listeners mapping
    bhkOptionsContainer.addEventListener('change', (e) => {
        if (e.target.classList.contains('bhk-checkbox')) {
            currentPage = 1;
            filterProperties();
        }
    });
    
    // Pagination buttons
    prevPageBtn.addEventListener('click', () => {
        if (currentPage > 1) {
            currentPage--;
            renderProperties();
        }
    });
    
    nextPageBtn.addEventListener('click', () => {
        const totalPages = Math.ceil(filteredProperties.length / itemsPerPage);
        if (currentPage < totalPages) {
            currentPage++;
            renderProperties();
        }
    });
}

// Reset filters state
function resetFilters() {
    searchInput.value = '';
    flatTypeFilter.value = 'all';
    statusFilter.value = 'all';
    
    // Uncheck BHKs
    document.querySelectorAll('.bhk-checkbox').forEach(cb => cb.checked = false);
    
    // Reset sliders
    priceSlider.value = priceSlider.max;
    priceVal.textContent = '₹15+ Cr';
    areaSlider.value = areaSlider.max;
    areaVal.textContent = '8,000+ Sq Ft';
    
    sortSelect.value = 'price_desc';
    
    currentPage = 1;
    filterProperties();
}

// Filter dataset
function filterProperties() {
    if (!dbData) return;
    
    const query = searchInput.value.toLowerCase().trim();
    const selectedType = flatTypeFilter.value;
    const selectedStatus = statusFilter.value;
    const maxPriceVal = parseInt(priceSlider.value);
    const maxAreaVal = parseInt(areaSlider.value);
    
    // Get checked BHKs
    const checkedBHKs = Array.from(document.querySelectorAll('.bhk-checkbox:checked')).map(cb => parseFloat(cb.value));
    
    filteredProperties = dbData.properties.filter(p => {
        // Search query filter (matches society, locality, builder)
        if (query !== "") {
            const socMatch = p.soc && p.soc.toLowerCase().includes(query);
            const locMatch = p.l && p.l.toLowerCase().includes(query);
            const builderMatch = p.b && p.b.toLowerCase().includes(query);
            if (!socMatch && !locMatch && !builderMatch) return false;
        }
        
        // Flat Type filter
        if (selectedType !== 'all' && p.t !== selectedType) return false;
        
        // Status filter
        if (selectedStatus !== 'all' && p.s !== selectedStatus) return false;
        
        // BHK filter
        if (checkedBHKs.length > 0 && !checkedBHKs.includes(p.bhk)) return false;
        
        // Price slider filter (if slider is at max limit, treat as disabled)
        if (maxPriceSliderActive() && p.p > maxPriceVal) return false;
        
        // Area slider filter
        if (maxAreaSliderActive() && p.a > maxAreaVal) return false;
        
        return true;
    });
    
    sortProperties();
    renderProperties();
}

function maxPriceSliderActive() {
    return parseInt(priceSlider.value) !== parseInt(priceSlider.max);
}

function maxAreaSliderActive() {
    return parseInt(areaSlider.value) !== parseInt(areaSlider.max);
}

// Sort properties
function sortProperties() {
    const sortBy = sortSelect.value;
    
    filteredProperties.sort((a, b) => {
        if (sortBy === 'price_desc') return b.p - a.p;
        if (sortBy === 'price_asc') return a.p - b.p;
        if (sortBy === 'area_desc') return b.a - a.a;
        if (sortBy === 'rate_desc') return b.r - a.r;
        return 0;
    });
}

// Render dynamic properties grid with pagination
function renderProperties() {
    propertiesGridContainer.innerHTML = '';
    
    explorerCount.textContent = `Showing ${filteredProperties.length.toLocaleString('en-IN')} of ${dbData.properties.length.toLocaleString('en-IN')} properties matching filters`;
    
    if (filteredProperties.length === 0) {
        propertiesGridContainer.innerHTML = `
            <div class="glass" style="grid-column: 1/-1; padding: 50px; text-align: center;">
                <p style="color: var(--text-secondary); font-size: 15px;">No properties match the selected criteria.</p>
                <button class="btn btn-secondary" style="margin-top:15px;" onclick="document.getElementById('reset-filters').click()">Clear All Filters</button>
            </div>
        `;
        pageIndicator.textContent = 'Page 0 of 0';
        prevPageBtn.disabled = true;
        nextPageBtn.disabled = true;
        return;
    }
    
    const totalPages = Math.ceil(filteredProperties.length / itemsPerPage);
    if (currentPage > totalPages) currentPage = totalPages || 1;
    
    pageIndicator.textContent = `Page ${currentPage} of ${totalPages}`;
    prevPageBtn.disabled = (currentPage === 1);
    nextPageBtn.disabled = (currentPage === totalPages);
    
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = Math.min(startIndex + itemsPerPage, filteredProperties.length);
    const pageItems = filteredProperties.slice(startIndex, endIndex);
    
    pageItems.forEach(p => {
        const card = document.createElement('div');
        card.className = 'property-card glass hover-card';
        
        // Status class
        let statusClass = 'status-ready';
        if (p.s.toLowerCase().includes('construction')) statusClass = 'status-uc';
        else if (p.s.toLowerCase() === 'new') statusClass = 'status-new';
        else if (p.s.toLowerCase() === 'resale') statusClass = 'status-resale';
        
        const cardTitle = p.soc ? `${p.bhk ? Math.round(p.bhk) + ' BHK ' : ''}${p.t} in ${p.soc}` : `${p.bhk ? Math.round(p.bhk) + ' BHK ' : ''}${p.t}`;
        
        card.innerHTML = `
            <div>
                <div class="card-top">
                    <span class="property-type-tag">${p.t}</span>
                    <span class="card-status-pill ${statusClass}">${p.s}</span>
                </div>
                <h3 class="property-title" title="${cardTitle}">${cardTitle}</h3>
                <div class="property-locality" title="${p.l}">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                        <circle cx="12" cy="10" r="3"></circle>
                    </svg>
                    <span>${p.l}</span>
                </div>
            </div>
            
            <div>
                <div class="property-details-row">
                    <div class="detail-item">
                        <span class="detail-lbl">Area</span>
                        <span class="detail-val">${p.a.toLocaleString('en-IN')} SqFt</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-lbl">BHK</span>
                        <span class="detail-val">${p.bhk ? Math.round(p.bhk) : 'N/A'}</span>
                    </div>
                    <div class="detail-item" style="text-align: right;">
                        <span class="detail-lbl">Rate</span>
                        <span class="detail-val">₹${p.r.toLocaleString('en-IN')}/sf</span>
                    </div>
                </div>
                
                <div class="card-bottom">
                    <div class="price-wrap">
                        <span class="price-lbl">Asking Price</span>
                        <span class="price-val-card">${formatCurrency(p.p)}</span>
                    </div>
                    <span class="bhk-badge" title="Builder: ${p.b || 'Unknown'}">${p.b ? p.b.substring(0, 15) : 'Builder'}</span>
                </div>
            </div>
        `;
        
        propertiesGridContainer.appendChild(card);
    });
}

function updateExplorer() {
    sortProperties();
    renderProperties();
}

// CSV Export functionality
function exportToCSV() {
    if (!filteredProperties || filteredProperties.length === 0) {
        alert('No properties available to export.');
        return;
    }

    const headers = ['Locality', 'Property Type', 'BHK', 'Area (SqFt)', 'Price (INR)', 'Rate per SqFt', 'Status', 'Builder'];
    const csvRows = [headers.join(',')];

    filteredProperties.forEach(p => {
        const row = [
            `"${(p.l || '').replace(/"/g, '""')}"`,
            `"${(p.t || '').replace(/"/g, '""')}"`,
            p.bhk || '',
            p.a || 0,
            p.p || 0,
            p.r || 0,
            `"${(p.s || '').replace(/"/g, '""')}"`,
            `"${(p.b || '').replace(/"/g, '""')}"`
        ];
        csvRows.push(row.join(','));
    });

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `gurgaon_real_estate_export_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// Smart Property Recommender Modal Handler
function setupRecommenderAndExport() {
    const exportBtn = document.getElementById('export-csv-btn');
    if (exportBtn) {
        exportBtn.addEventListener('click', exportToCSV);
    }

    const findMatchesBtn = document.getElementById('find-matches-btn');
    const modal = document.getElementById('recommendations-modal');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const container = document.getElementById('recommendations-container');

    if (findMatchesBtn && modal && container) {
        findMatchesBtn.addEventListener('click', async () => {
            const budgetCr = parseFloat(document.getElementById('rec-budget').value) || 3.5;
            const bhk = parseInt(document.getElementById('rec-bhk').value) || 3;
            const budgetInr = budgetCr * 10000000;

            findMatchesBtn.disabled = true;
            findMatchesBtn.textContent = 'Searching Matches...';

            try {
                const resp = await fetch('/api/recommend', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ budget: budgetInr, bhk: bhk, min_area: 1000 })
                });
                const data = await resp.json();
                const recs = data.recommendations || [];

                if (recs.length === 0) {
                    container.innerHTML = `<p style="color: var(--text-secondary); text-align: center; grid-column: 1/-1;">No properties found within specified budget criteria.</p>`;
                } else {
                    container.innerHTML = recs.map(p => `
                        <div class="property-card glass hover-card">
                            <div class="card-top">
                                <span class="property-type-tag">${p.property_type}</span>
                                <span class="card-status-pill status-ready">${p.status}</span>
                            </div>
                            <h3 class="property-title">${p.bhk} BHK ${p.property_type} in ${p.locality}</h3>
                            <div class="property-details-row">
                                <div class="detail-item"><span class="detail-lbl">Area</span><span class="detail-val">${p.area.toLocaleString()} SqFt</span></div>
                                <div class="detail-item"><span class="detail-lbl">Rate</span><span class="detail-val">₹${p.rate_per_sqft.toLocaleString()}/sf</span></div>
                            </div>
                            <div class="card-bottom">
                                <span class="price-val-card">${p.formatted_price}</span>
                                <span class="bhk-badge">${p.builder || 'Gurgaon'}</span>
                            </div>
                        </div>
                    `).join('');
                }
                modal.style.display = 'flex';
            } catch (err) {
                console.error('Recommender error:', err);
            } finally {
                findMatchesBtn.disabled = false;
                findMatchesBtn.textContent = 'Get Top Recommended Properties';
            }
        });

        if (closeModalBtn) {
            closeModalBtn.addEventListener('click', () => {
                modal.style.display = 'none';
            });
        }

        window.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });
    }
}

// Call extra handlers after DOM ready
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(setupRecommenderAndExport, 500);
});

