// content.js

// 1. Create UI Elements
const solveBtn = document.createElement('button');
solveBtn.innerText = "Solve";
solveBtn.id = "gemini-solve-btn";
document.body.appendChild(solveBtn);

const resultDiv = document.createElement('div');
resultDiv.id = "gemini-result-div";
resultDiv.style.display = "none";
resultDiv.innerHTML = '<div id="gemini-content"><span id="gemini-status">Ready</span></div><button id="gemini-close">x</button>';
document.body.appendChild(resultDiv);

const statusText = document.getElementById("gemini-status");

// 2. Click Handler
solveBtn.addEventListener('click', () => {
    resultDiv.style.display = "flex";
    statusText.innerText = "Processing...";
    statusText.style.color = "#3333330f";
    
    // Trigger the process in background
    chrome.runtime.sendMessage({ action: "capture" });
});

// 3. Close Handler
document.getElementById("gemini-close").addEventListener('click', () => {
    resultDiv.style.display = "none";
});

// 4. Message Listener
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "need_auth") {
        // The background script needs the last 3 chars
        const suffix = prompt("Security Check: Please enter the last 3 characters of your API Key:");
        if (suffix) {
            statusText.innerText = "Key saved. Retrying...";
            chrome.runtime.sendMessage({ action: "saveKeySuffix", suffix: suffix });
        } else {
            statusText.innerText = "Cancelled.";
            setTimeout(() => { resultDiv.style.display = "none"; }, 2000);
        }
    } 
    else if (request.action === "result") {
        statusText.innerText = request.answer;
        // statusText.style.color = "green";
        // statusText.style.fontWeight = "bold";
    } 
    else if (request.action === "error") {
        statusText.innerText = "Error: " + request.message;
        // statusText.style.color = "red";
    }
});