// --- TILT EFFECT (For the Landing Page) ---
document.addEventListener('mousemove', (e) => {
    const preview = document.querySelector('.dashboard-preview');
    if (preview && window.innerWidth > 768) {
        const x = (window.innerWidth / 2 - e.pageX) / 50;
        const y = (window.innerHeight / 2 - e.pageY) / 50;
        preview.style.transform = `perspective(1000px) rotateY(${x}deg) rotateX(${10 + y}deg)`;
    }
});

// --- FILE UPLOAD LOGIC (For the Dashboard) ---
async function handleFileUpload(input) {
    console.log("File upload started..."); // Debugging log
    const file = input.files[0];
    if (!file) return;

    // Visual Feedback: Show spinner
    const card = document.querySelector('.create-new');
    const originalText = card.innerHTML;
    card.innerHTML = `<div class="icon-plus"><i class="ph ph-spinner ph-spin"></i></div><h3>Analyzing...</h3>`;

    const formData = new FormData();
    formData.append("file", file);

    try {
        console.log("Sending to backend..."); // Debugging log
        // Send file to Python Backend
        const response = await fetch("http://127.0.0.1:8000/generate-quiz", {
            method: "POST",
            body: formData
        });

        if (!response.ok) {
            throw new Error(`Server Error: ${response.status}`);
        }

        const data = await response.json();
        console.log("Data received:", data); // Debugging log

        // Save data to LocalStorage
        localStorage.setItem("currentQuizData", JSON.stringify(data));
        localStorage.setItem("currentFileName", file.name);

        // Redirect to the Studio
        window.location.href = "quiz-interface.html";

    } catch (error) {
        console.error("Upload failed:", error);
        alert("Error: " + error.message + "\nCheck the Console (F12) for details.");
        card.innerHTML = originalText;
    }
}

// --- LOAD QUIZ DATA (For the Interface) ---
if (window.location.pathname.includes("quiz-interface.html")) {
    document.addEventListener("DOMContentLoaded", () => {
        const rawData = localStorage.getItem("currentQuizData");
        const fileName = localStorage.getItem("currentFileName");

        if (rawData) {
            const data = JSON.parse(rawData);
            
            // 1. Update Title
            const titleEl = document.querySelector('.notebook-meta h1');
            if(titleEl) titleEl.textContent = fileName || "Generated Quiz";
            
            // 2. Insert Summary
            const contentDiv = document.querySelector('.page-content');
            if (contentDiv) {
                const summaryHTML = `
                    <div style="margin-bottom: 30px; border-bottom: 1px solid #ccc; padding-bottom: 20px;">
                        <h2 style="color: #22c55e;">AI Summary</h2>
                        <div class="highlighted-text">
                            ${data.summary}
                            <span class="highlight-tag">AI Generated</span>
                        </div>
                    </div>
                    <h3>Original Source</h3>
                `;
                contentDiv.innerHTML = summaryHTML + contentDiv.innerHTML;
            }

            // 3. Insert Quiz Question
            if (data.questions && data.questions.length > 0) {
                const q1 = data.questions[0];
                const qText = document.querySelector('.question-text');
                if(qText) qText.textContent = q1.question;
                
                const optionsContainer = document.querySelector('.options-grid');
                if (optionsContainer) {
                    optionsContainer.innerHTML = ''; 
                    const letters = ['A', 'B', 'C', 'D'];
                    q1.options.forEach((opt, index) => {
                        optionsContainer.innerHTML += `
                            <label class="option">
                                <input type="radio" name="q1" value="${opt}">
                                <span class="opt-content">
                                    <span class="key">${letters[index]}</span>
                                    <span>${opt}</span>
                                </span>
                            </label>
                        `;
                    });
                }
            }
        }
    });
}