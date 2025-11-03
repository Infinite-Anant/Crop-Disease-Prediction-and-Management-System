// CROP_CLASSES is loaded from main.js, but we provide a fallback.
const CROP_CLASSES = window.CROP_CLASSES || ["Healthy", "Early_Blight", "Late_Blight", "Leaf_Spot", "Rust", "Powdery_Mildew"];

// --- Element Cache ---
const tempValue = document.getElementById('temp-value');
const humidityValue = document.getElementById('humidity-value');
const soilBar = document.getElementById('soil-bar');
const tempStatus = document.getElementById('temp-status');
const humidityStatus = document.getElementById('humidity-status');
const predictionForm = document.getElementById('predictionForm');
const resultsLog = document.getElementById('resultsLog');
const submitButton = document.getElementById('submitButton');
const submitIcon = document.getElementById('submitIcon');
const statusMessage = document.getElementById('statusMessage');
const imagePreview = document.getElementById('imagePreview');

let logInitialized = false;

// --- Sensor Simulation (This remains the same) ---
function updateSensors() {
    // Temperature
    let currentTemp = parseFloat(tempValue.textContent);
    let newTemp = currentTemp + (Math.random() - 0.5) * 0.2;
    newTemp = Math.max(15, Math.min(35, newTemp));
    tempValue.textContent = `${newTemp.toFixed(1)}°C`;
    
    if (newTemp > 30) {
        tempStatus.textContent = "HIGH";
        tempStatus.className = "text-sm font-bold text-red-400";
    } else if (newTemp < 20) {
        tempStatus.textContent = "LOW";
        tempStatus.className = "text-sm font-bold text-blue-400";
    } else {
        tempStatus.textContent = "NORMAL";
        tempStatus.className = "text-sm font-bold text-green-400";
    }

    // Humidity
    let currentHumidity = parseFloat(humidityValue.textContent);
    let newHumidity = currentHumidity + (Math.random() - 0.4) * 0.5;
    newHumidity = Math.max(50, Math.min(95, newHumidity));
    humidityValue.textContent = `${newHumidity.toFixed(1)}%`;

    if (newHumidity > 85) {
        humidityStatus.textContent = "CRITICAL";
        humidityStatus.className = "text-sm font-bold text-red-400";
        logAlert("CRITICAL: Humidity > 85%. Fungal risk extremely high.", "high");
    } else if (newHumidity > 75) {
        humidityStatus.textContent = "ELEVATED";
        humidityStatus.className = "text-sm font-bold text-yellow-400";
    } else {
        humidityStatus.textContent = "NORMAL";
        humidityStatus.className = "text-sm font-bold text-green-400";
    }

    // Soil Moisture
    let currentSoil = parseFloat(soilBar.style.width);
    let newSoil = currentSoil + (Math.random() - 0.5) * 0.5; // Slower change
    newSoil = Math.max(30, Math.min(70, newSoil));
    
    soilBar.style.width = `${newSoil.toFixed(1)}%`;
    soilBar.textContent = `${newSoil.toFixed(1)}%`;
}

function getLiveEnvData() {
    return {
        temp: parseFloat(tempValue.textContent),
        humidity: parseFloat(humidityValue.textContent),
        soilMoisture: parseFloat(soilBar.style.width)
    };
}

// --- 
// --- 🛑 CHANGE #1: The FAKE AI is replaced with the REAL API call 🛑
// --- 
async function simulatePrediction(envData) {
    // Note: Your backend (app.py) doesn't use the image or envData yet,
    // it just returns a random result. This code matches that.
    // If you update app.py to read the image, we will send it here.
    
    try {
        // Call your Python API. We use a simple POST request
        // just like your JSX file did.
        const response = await fetch('http://127.0.0.1:5000/api/predict_disease', {
            method: 'POST',
            // We don't need to send the image, because app.py doesn't read it
        });

        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error || 'Server returned an error.');
        }

        // The API returns { disease_key, confidence, info }
        const result = await response.json();

        // We must re-format this data for the logAnalysisResult function
        return {
            disease_predicted: result.info.disease_name,
            confidence_score: result.confidence,
            full_plan_info: result.info // Pass the real data along
        };

    } catch (error) {
        console.error('Fetch error:', error);
        // This is a common error, so we give a helpful message
        if (error instanceof TypeError) {
             throw new Error('Analysis failed. Is the Python server (app.py) running?');
        }
        throw error; // Re-throw any other errors
    }
}

// --- 🛑 This function is no longer used, but we leave it here. 🛑
// --- The REAL plan now comes from the API ---
function getManagementPlan(disease, envData) {
    // ... this function is now obsolete ...
    let recommendation = "DEPRECATED FUNCTION";
    let measures = ["DEPRECATED"];
    return { recommendation, measures };
}

// --- Logging (This remains the same) ---
function logAlert(message, level) {
    if (!logInitialized) {
        resultsLog.innerHTML = "";
        logInitialized = true;
    }
    
    let colorClass = level === 'high' ? 'text-red-400' : 'text-yellow-400';
    let timestamp = new Date().toLocaleTimeString();
    
    resultsLog.innerHTML = `<p><span class="text-gray-500">[${timestamp}]</span> <span class="${colorClass} font-bold">[AUTO-ALERT]</span> ${message}</p>` + resultsLog.innerHTML;
}

function logAnalysisResult(disease, confidence, plan) {
    if (!logInitialized) {
        resultsLog.innerHTML = "";
        logInitialized = true;
    }
    
    const currentUser = getCurrentUser(); // From main.js
    let timestamp = new Date().toLocaleTimeString();
    let riskColor = (disease === "Healthy") ? "border-green-500" : "border-red-500";
    let userName = currentUser ? currentUser.name : 'Farmer';

    resultsLog.innerHTML = `
        <div class="p-4 bg-gray-800 rounded-md mb-4 border-l-4 ${riskColor}">
            <p><span class="text-gray-500">[${timestamp}]</span> <span class="text-blue-400 font-bold">[ANALYSIS by ${userName}]</span></p>
            <p class="text-lg font-bold ${disease === 'Healthy' ? 'text-green-400' : 'text-red-400'}">Disease Detected: ${disease}</p>
            <p class="text-sm text-gray-300">Confidence: ${(confidence * 100).toFixed(1)}%</p>
            <div class="mt-2 pt-2 border-t border-gray-700">
                <p class="font-bold text-gray-400">Treatment Plan:</p>
                <p class="text-gray-300">${plan.recommendation}</p>
                <p class="font-bold text-gray-400 mt-2">Measures:</p>
                <ul class="list-disc list-inside text-gray-300 ml-4">
                    ${plan.measures.map(m => `<li>${m}</li>`).join('')}
                </ul>
            </div>
        </div>
    ` + resultsLog.innerHTML;
    
    // Save this result to be read by prediction.html and advice.html
    localStorage.setItem('lastPrediction', JSON.stringify({
        disease: disease,
        confidence: confidence,
        timestamp: new Date().toISOString(),
        plan: plan
    }));
    
    // Go to the prediction page
    window.location.href = 'prediction.html';
}

// --- Event Listeners ---
function previewImage(event) {
    if (event.target.files.length > 0) {
        const src = URL.createObjectURL(event.target.files[0]);
        imagePreview.src = src;
        imagePreview.classList.remove('hidden');
    } else {
        imagePreview.classList.add('hidden');
    }
}

predictionForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    if (!document.getElementById('cropImage').files[0]) {
        statusMessage.textContent = "Upload an image to run the AI diagnosis.";
        return;
    }

    submitButton.disabled = true;
    submitIcon.classList.remove('hidden');
    submitButton.querySelector('span').textContent = 'Analyzing...';
    statusMessage.textContent = 'Connecting to AI backend... Analyzing image...';

    const envData = getLiveEnvData();
    
    try {
        // --- 🛑 CHANGE #2: We no longer call the FAKE plan function 🛑 ---
        
        // 1. Call the new "real" AI function
        const inferenceResult = await simulatePrediction(envData);
        
        // 2. Build the 'plan' object from the API data
        //    (The API's "treatment" is our "recommendation")
        //    (The API's "symptoms" are our "measures")
        const plan = {
            recommendation: inferenceResult.full_plan_info.treatment.join(' '),
            measures: inferenceResult.full_plan_info.symptoms
        };
        
        // 3. Log the real results
        logAnalysisResult(inferenceResult.disease_predicted, inferenceResult.confidence_score, plan);
        
    } catch (error) {
        // Show the new, helpful error message
        statusMessage.textContent = `Analysis failed: ${error.message}`;
        console.error("Prediction Error:", error);
        submitButton.disabled = false;
        submitIcon.classList.add('hidden');
        submitButton.querySelector('span').textContent = '🧠 Run AI Diagnosis';
    }
});

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    // Check if main.js is loaded
    if (typeof getCurrentUser !== 'function') {
        console.error("main.js not loaded. Dashboard will fail.");
        alert("Fatal Error: main.js not loaded. Please check file paths.");
        return;
    }
    
    // Start sensor updates
    updateSensors();
    setInterval(updateSensors, 2000);
});