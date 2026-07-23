// prediction.js – handles AI valuation form submission, model telemetry & dynamic market insights
document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('prediction-form');
    const predictBtn = document.getElementById('predict-btn');
    const resultDiv = document.getElementById('prediction-result');
    const telemetryBadge = document.getElementById('telemetry-badge');
    const localitySelect = document.getElementById('pred-locality');

    // 1. Fetch live AI Model Telemetry and populate Gurgaon sectors
    const loadModelInfo = async () => {
        try {
            const resp = await fetch('/api/model-info');
            if (!resp.ok) return;
            const data = await resp.json();

            if (telemetryBadge && data.r2_percentage) {
                telemetryBadge.innerHTML = `Model Accuracy R²: <strong>${data.r2_percentage}</strong> | <strong>${data.training_samples.toLocaleString()}</strong> Gurgaon Listings`;
            }

            if (localitySelect && data.available_localities && data.available_localities.length > 0) {
                const currentVal = localitySelect.value;
                const existingLocs = new Set(Array.from(localitySelect.options).map(o => o.value));

                data.available_localities.forEach(loc => {
                    const cleanLoc = loc.toLowerCase().trim();
                    if (!existingLocs.has(cleanLoc) && cleanLoc.length > 2) {
                        const opt = document.createElement('option');
                        opt.value = cleanLoc;
                        opt.textContent = cleanLoc.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
                        localitySelect.appendChild(opt);
                        existingLocs.add(cleanLoc);
                    }
                });

                if (currentVal) localitySelect.value = currentVal;
            }
        } catch (err) {
            console.log('Model info fetch notice:', err);
        }
    };

    loadModelInfo();

    // 2. Submit AI Valuation Request
    const submitPrediction = async () => {
        const bhk = document.getElementById('pred-bhk') ? parseFloat(document.getElementById('pred-bhk').value) : 3;
        const area = document.getElementById('pred-area') ? parseFloat(document.getElementById('pred-area').value) : 2200;
        const locality = document.getElementById('pred-locality') ? document.getElementById('pred-locality').value : 'sector 42';
        const type = document.getElementById('pred-type') ? document.getElementById('pred-type').value : 'apartment';
        const status = document.getElementById('pred-status') ? document.getElementById('pred-status').value : 'ready to move';
        const builder = document.getElementById('pred-builder') ? document.getElementById('pred-builder').value : 'dlf';

        if (predictBtn) {
            predictBtn.disabled = true;
            predictBtn.innerHTML = `<span>⏳ Evaluating Property with AI Ensemble...</span>`;
        }

        const data = { bhk, area, locality, property_type: type, status, builder };

        try {
            const resp = await fetch('/api/predict', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            const json = await resp.json();

            resultDiv.style.display = 'block';
            resultDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

            const priceFormatted = json.formatted_price || '₹' + (json.predicted_price / 10000000).toFixed(2) + ' Cr';
            const priceMinFormatted = json.formatted_price_min || '';
            const priceMaxFormatted = json.formatted_price_max || '';
            const rateFormatted = json.formatted_rate_sqft || (`₹${Math.round(json.estimated_rate_sqft || 0).toLocaleString('en-IN')} / Sq Ft`);
            const confidencePct = json.confidence_percentage || `${Math.round((json.confidence || 0.88) * 100)}%`;
            
            const benchmark = json.sector_benchmark || {};
            const forecast = json.investment_forecast || {};
            const drivers = json.price_drivers || { location_premium: 38, area_and_bhk: 28, locality_tier: 16, builder_tier: 10, construction_status: 8 };
            const comparables = json.comparable_properties || [];

            let comparablesHTML = '';
            if (comparables.length > 0) {
                comparablesHTML = `
                    <div class="comparables-section">
                        <div class="section-subheading">🏢 Similar Property Sales in Gurgaon Dataset</div>
                        <div class="comp-grid">
                            ${comparables.map(c => `
                                <div class="comp-card glass">
                                    <div class="comp-loc">${c.locality ? c.locality.toUpperCase() : 'GURGAON'}</div>
                                    <div class="comp-price">${c.formatted_price}</div>
                                    <div class="comp-details">${c.bhk} BHK &bull; ${c.area ? c.area.toLocaleString() : 0} Sq Ft &bull; ₹${c.rate_per_sqft ? c.rate_per_sqft.toLocaleString() : 0}/sqft</div>
                                    <div class="comp-builder">${c.builder ? c.builder : 'Independent'} (${c.status ? c.status : 'Ready'})</div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `;
            }

            resultDiv.innerHTML = `
                <div class="ai-report-header">
                    <div class="report-top">
                        <span class="report-tag">✨ AI Valuation Certificate & Strategic Analysis</span>
                        <span class="confidence-chip">Confidence: ${confidencePct}</span>
                    </div>

                    <div class="main-valuation-box">
                        <div class="val-label">ESTIMATED FAIR MARKET VALUE</div>
                        <div class="val-number">${priceFormatted}</div>
                        <div class="val-range">
                            <span>Estimated Range (95% CI): <strong>${priceMinFormatted} &ndash; ${priceMaxFormatted}</strong></span>
                        </div>
                    </div>

                    <div class="metrics-pill-grid">
                        <div class="metric-pill">
                            <span class="m-title">Estimated Rate</span>
                            <span class="m-val">${rateFormatted}</span>
                        </div>
                        <div class="metric-pill">
                            <span class="m-title">Sector Median Rate</span>
                            <span class="m-val">${benchmark.formatted_sector_median || 'N/A'}</span>
                        </div>
                        <div class="metric-pill">
                            <span class="m-title">Market Alignment</span>
                            <span class="m-val highlight-val">${benchmark.badge_text || 'Fair Market Value'}</span>
                        </div>
                    </div>
                </div>

                <!-- Price Driver Breakdown -->
                <div class="drivers-section">
                    <div class="section-subheading">📊 Valuation Factor Weight Breakdown</div>
                    <div class="driver-bar-group">
                        <div class="driver-item">
                            <div class="driver-info"><span>Location & Sector Premium</span><strong>${drivers.location_premium}%</strong></div>
                            <div class="progress-track"><div class="progress-fill fill-purple" style="width: ${drivers.location_premium}%;"></div></div>
                        </div>
                        <div class="driver-item">
                            <div class="driver-info"><span>Area & BHK Configuration</span><strong>${drivers.area_and_bhk}%</strong></div>
                            <div class="progress-track"><div class="progress-fill fill-blue" style="width: ${drivers.area_and_bhk}%;"></div></div>
                        </div>
                        <div class="driver-item">
                            <div class="driver-info"><span>Sector Growth Corridor Tier</span><strong>${drivers.locality_tier}%</strong></div>
                            <div class="progress-track"><div class="progress-fill fill-green" style="width: ${drivers.locality_tier}%;"></div></div>
                        </div>
                        <div class="driver-item">
                            <div class="driver-info"><span>Developer Brand Premium</span><strong>${drivers.builder_tier}%</strong></div>
                            <div class="progress-track"><div class="progress-fill fill-orange" style="width: ${drivers.builder_tier}%;"></div></div>
                        </div>
                    </div>
                </div>

                <!-- Investment Forecast Section -->
                <div class="forecast-section">
                    <div class="section-subheading">📈 AI 5-Year Investment & Appreciation Projection</div>
                    <div class="forecast-grid">
                        <div class="forecast-card">
                            <span class="fc-label">Corridor Projected CAGR</span>
                            <span class="fc-val">${forecast.cagr_percent || 10.5}% / Year</span>
                            <span class="fc-sub">${benchmark.corridor || 'Gurgaon Prime Corridor'}</span>
                        </div>
                        <div class="forecast-card">
                            <span class="fc-label">3-Year Projected Value</span>
                            <span class="fc-val">${forecast.formatted_yr3_price || 'N/A'}</span>
                            <span class="fc-sub">Estimated Horizon 2029</span>
                        </div>
                        <div class="forecast-card">
                            <span class="fc-label">5-Year Projected Value</span>
                            <span class="fc-val font-gold">${forecast.formatted_yr5_price || 'N/A'}</span>
                            <span class="fc-sub">Estimated Horizon 2031</span>
                        </div>
                    </div>
                </div>

                ${comparablesHTML}
            `;
        } catch (err) {
            console.error('Prediction error:', err);
            resultDiv.style.display = 'block';
            resultDiv.innerHTML = `<div style="color: #ef4444; font-size: 13px; padding: 16px;">❌ Error communicating with AI valuation server. Make sure Python server is running.</div>`;
        } finally {
            if (predictBtn) {
                predictBtn.disabled = false;
                predictBtn.innerHTML = `<span>🚀 Run AI Property Valuation & Analysis</span>`;
            }
        }
    };

    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            submitPrediction();
        });
    } else if (predictBtn) {
        predictBtn.addEventListener('click', (e) => {
            e.preventDefault();
            submitPrediction();
        });
    }

    // Load AI Insights dynamically
    fetch('/api/insights')
        .then(res => res.json())
        .then(data => {
            const list = document.getElementById('insights-list');
            if (list && data.insights) {
                list.innerHTML = data.insights.map(item => `<li>${item}</li>`).join('');
            }
        })
        .catch(err => console.log('Insights load error:', err));
});
